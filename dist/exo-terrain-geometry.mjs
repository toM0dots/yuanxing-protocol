import * as T from './assets/ev01/three.module.mjs';
import {indexExactGeometry} from './exo-render-optimization.mjs?v=20261220-frame118';
export function terrainGeometry(data,elevation,smooth=true,indexed=true,tileOnly=false){
 if(tileOnly&&smooth&&indexed)return bareTile(data,elevation);
 const count=data.length/9,p=new Float32Array(count*3),n=new Float32Array(count*3),c=new Float32Array(count*3),color=new T.Color(),normals=new Map();
 for(let i=0;i<count;i++){
  const k=i*9,j=i*3,x=data[k],y=data[k+1],z=data[k+2],len=Math.hypot(data[k+3],data[k+4],data[k+5])||1;
  p.set([x,z,y],j);n.set([data[k+3]/len,data[k+5]/len,data[k+4]/len],j);
  if(smooth){
   const key=x+','+y;let sample=normals.get(key);
   if(!sample){const floor=elevation(x,y),dx=elevation(x+3,y)-elevation(x-3,y),dy=elevation(x,y+3)-elevation(x,y-3),length=Math.hypot(dx,6,dy);sample={floor,normal:[-dx/length,6/length,-dy/length]};normals.set(key,sample);}
   if(Math.abs(z-sample.floor)<16)n.set(sample.normal,j);
  }
  color.setRGB(data[k+6],data[k+7],data[k+8],T.SRGBColorSpace);c.set([color.r,color.g,color.b],j);
 }
 const g=new T.BufferGeometry(),indices=new Uint32Array(count);for(let i=0;i<count;i+=3){indices[i]=i;indices[i+1]=i+2;indices[i+2]=i+1}g.setIndex(new T.BufferAttribute(indices,1));g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('roadCoverage',new T.BufferAttribute(data.roadCoverage||new Float32Array(count),1));return smooth&&indexed?indexExactGeometry(g):g;
}

// The tile-only generator has one exact height, tint and road weight at
// each sample. It never contains boxes or beacons. Build the indexed grid
// directly, avoiding the triangle soup's repeated normal and sRGB work.
function bareTile(data,elevation){
 const count=data.length/9,positions=new Float32Array(count*3),normals=new Float32Array(count*3);
 const colors=new Float32Array(count*3),road=new Float32Array(count),color=new T.Color();
 const indices=count<65536?new Uint16Array(count):new Uint32Array(count);
 const samples=new Map();
 for(let i=0,k=0;i<count;i++,k+=9){
  const x=data[k],y=data[k+1];
  // A tile spans 1000 units; grid/edge/center coordinates are multiples
  // of 12.5, including negative indices at the map boundary.
  const key=x*4096+y;
  let id=samples.get(key);
  if(id===undefined){
   id=samples.size;samples.set(key,id);
   const j=id*3,dx=elevation(x+3,y)-elevation(x-3,y),dy=elevation(x,y+3)-elevation(x,y-3);
   const len=Math.hypot(dx,6,dy);
   positions[j]=x;positions[j+1]=data[k+2];positions[j+2]=y;
   normals[j]=-dx/len;normals[j+1]=6/len;normals[j+2]=-dy/len;
   color.setRGB(data[k+6],data[k+7],data[k+8],T.SRGBColorSpace);
   colors[j]=color.r;colors[j+1]=color.g;colors[j+2]=color.b;
   road[id]=data.roadCoverage?.[i]||0;
  }
  indices[i+(i%3===0?0:i%3===1?1:-1)]=id;
 }
 const g=new T.BufferGeometry(),n=samples.size;
 g.setIndex(new T.BufferAttribute(indices,1));
 g.setAttribute('position',new T.BufferAttribute(positions.slice(0,n*3),3));
 g.setAttribute('normal',new T.BufferAttribute(normals.slice(0,n*3),3));
 g.setAttribute('color',new T.BufferAttribute(colors.slice(0,n*3),3));
 g.setAttribute('roadCoverage',new T.BufferAttribute(road.slice(0,n),1));
 return g;
}
