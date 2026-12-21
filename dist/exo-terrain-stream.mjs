import * as T from './assets/ev01/three.module.mjs';

export const terrainLevel=(prefix,gx,gy,x,y)=>prefix!=='surface'?1:Math.max(Math.abs(x-gx),Math.abs(y-gy))<=1?1:Math.max(Math.abs(x-gx),Math.abs(y-gy))<=2?2:4;
export function geometryFromTransfer(record){
 const geometry=new T.BufferGeometry();
 for(const [name,a] of Object.entries(record.attributes))geometry.setAttribute(name,new T.BufferAttribute(a.array,a.itemSize,a.normalized));
 geometry.setIndex(new T.BufferAttribute(record.index,1));return geometry;
}

// Each tile is a static, world-space height field. Eight consecutive
// triangles form a short strip. Only skip whole strips outside a plane,
// leaving one contiguous subrange of the original index buffer. Keep a
// small margin for GPU/CPU rounding at the clip planes.
const stride=8*3;
function stripBounds(g){
 const p=g.attributes.position.array,index=g.index.array;
 const bounds=new Float32Array(6*Math.ceil(index.length/stride));
 for(let i=0,k=0;i<index.length;i+=stride,k+=6){
  let ax=Infinity,ay=Infinity,az=Infinity,bx=-Infinity,by=-Infinity,bz=-Infinity;
  for(let j=i;j<Math.min(i+stride,index.length);j++){
   const n=index[j]*3,x=p[n],y=p[n+1],z=p[n+2];
   ax=Math.min(x,ax);ay=Math.min(y,ay);az=Math.min(z,az);
   bx=Math.max(x,bx);by=Math.max(y,by);bz=Math.max(z,bz);
  }
  bounds[k]=ax-.5;bounds[k+1]=ay-.5;bounds[k+2]=az-.5;
  bounds[k+3]=bx+.5;bounds[k+4]=by+.5;bounds[k+5]=bz+.5;
 }
 return bounds;
}

function terrainCuller(){
 const matrix=new T.Matrix4(),view=new T.Frustum(),strips=new WeakMap(),box=new T.Box3();
 function visible(a,offset){
  box.min.fromArray(a,offset);box.max.fromArray(a,offset+3);
  return view.intersectsBox(box);
 }
 return (tiles,camera)=>{
  view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const tile of tiles.values()){
   const g=tile.geometry;
   if(!g.index||tile.castShadow){tile.visible=true;g.setDrawRange(0,Infinity);continue;}
   if(!g.boundingBox){g.computeBoundingBox();g.boundingBox.expandByScalar(.5);}
   if(!g.index.count||!view.intersectsBox(g.boundingBox)){tile.visible=false;continue;}
   let bounds=strips.get(g);
   if(!bounds){bounds=stripBounds(g);strips.set(g,bounds);}
   let first=0,end=bounds.length;
   while(first<end&&!visible(bounds,first))first+=6;
   if(first===end){tile.visible=false;continue;}
   while(end>first+6&&!visible(bounds,end-6))end-=6;
   const start=first/6*stride;
   tile.visible=true;
   g.setDrawRange(start,Math.min(end/6*stride,g.index.count)-start);
  }
 };
}

// Precompute both the outer ring and the changes in detail *within* the
// active ring. A one-cell camera move changes 16 existing surface tiles.
// Prewarming only the outer edge would rebuild those 16 on the main thread.
export function createTerrainStream(enabled=true){
 const ready=new Map();let worker=null,last='',wanted=new Set(),failed=false,hits=0,misses=0;
 // The error check in Exo3D.mesh may refine a requested level 4 to
 // 2 or 1. Every level it actually tried yields exactly the same tile.
 function cache(data){
  const base=data.key.slice(0,data.key.lastIndexOf(':')+1),requested=Number(data.key.slice(base.length));
  for(let level=requested;level>=1&&level>=(data.lod||requested);level/=2){
   const key=base+level;
   if(wanted.has(key))ready.set(key,data);
  }
 }
 if(enabled&&typeof Worker!=='undefined'){
  try{worker=new Worker(new URL('./exo-terrain-worker.js?v=20261220-frame118',import.meta.url));
   worker.onmessage=({data})=>{if(data.error){failed=true;worker.terminate();worker=null;ready.clear();return;}cache(data);};
   worker.onerror=()=>{failed=true;worker?.terminate();worker=null;ready.clear();};
  }catch{failed=true;}
 }
 function prefetch(prefix,gx,gy,existing,radius=6,focus){
  if(!worker)return;
  const active=existing.size&&prefix==='surface'?radius-2:0;
  const state=prefix+':'+gx+','+gy+':'+radius+':'+active;
  if(state===last)return;last=state;
  const jobs=[];wanted=new Set();
  function schedule(x,y,lod,distance){
   const key=prefix+':'+x+','+y+':'+lod;
   if(wanted.has(key))return;
   wanted.add(key);
   if(!existing.has(key)&&!ready.has(key))jobs.push({prefix,x,y,key,lod,distance});
  }
  if(active){
   // On a crossing, next-cell neighbors on the leading edge become
   // available first. Also prepare the trailing detail changes for a turn.
   const fx=focus?focus.x/1000-gx-.5:0,fy=focus?focus.y/1000-gy-.5:0;
   const neighbors=[];
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
    if(dx||dy)neighbors.push({x:gx+dx,y:gy+dy,d:Math.hypot(fx-dx,fy-dy)});
   }
   neighbors.sort((a,b)=>a.d-b.d);
   for(const n of neighbors){
    for(let x=n.x-active;x<=n.x+active;x++)for(let y=n.y-active;y<=n.y+active;y++){
     schedule(x,y,terrainLevel(prefix,n.x,n.y,x,y),n.d);
    }
   }
  }
  for(let x=gx-radius;x<=gx+radius;x++)for(let y=gy-radius;y<=gy+radius;y++){
   schedule(x,y,terrainLevel(prefix,gx,gy,x,y),Math.hypot(x-gx,y-gy));
  }
  for(const data of new Set(ready.values()))cache(data);
  for(const key of ready.keys())if(!wanted.has(key))ready.delete(key);
  jobs.sort((a,b)=>a.distance-b.distance);
  worker.postMessage({jobs:jobs.filter(job=>!ready.has(job.key))});
 }
 return {prefetch,cull:terrainCuller(),take(key){
  const record=ready.get(key);if(!record){misses++;return null;}
  // Retain the immutable arrays until the tile leaves the prefetch window.
  // Disposing its live GPU resources no longer makes turning back expensive.
  hits++;return geometryFromTransfer(record);
 },get status(){return {enabled:!!worker,failed,ready:ready.size,hits,misses};},dispose(){worker?.terminate();worker=null;ready.clear();wanted.clear();}};
}
