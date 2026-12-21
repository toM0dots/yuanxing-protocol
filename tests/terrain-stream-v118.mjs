import * as T from '../dist/assets/ev01/three.module.mjs';
import {terrainGeometry} from '../dist/exo-terrain-geometry.mjs';
import {createTerrainStream,terrainLevel} from '../dist/exo-terrain-stream.mjs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
for(const [name,file] of Object.entries({ExoDepotData:'exo-depot-data.js',ExoStoryRoute:'exo-story-route.js',ExoCanyonData:'assets/canyon-v2/canyon-nav.js',ExoCanyonFlightData:'assets/canyon-v2/canyon-flight.js',ExoCanyonV2:'exo-canyon-v2.js',ExoRoomStoryData:'exo-room-story-data.js',ExoFacilities:'exo-facilities.js',ExoWreckWorld:'exo-wreck-world.js',ExoRegionLandmarkData:'exo-region-landmark-data.js',ExoWorldLayout:'exo-world-layout.js',ExoTerrainWilds:'exo-terrain-wilds.js',ExoTrainingGround:'exo-training-ground.js',ExoWorld:'exo-world.js',Exo3D:'exo-3d.js'}))global[name]=require('../dist/'+file);
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('../dist/exo-world.js',import.meta.url),'utf8');
const all=source.replace(/const nearby=structuresReady&&gradeCells\.get\(.*?;\n/,'const nearby=structuresReady&&{structures,landmarks:landmarkData.placements};\n');
assert.notEqual(all,source,'reference path must exercise full searches');
const reference=new Function('module',all+'\nreturn ExoWorld;')({exports:{}});
const coordinates=[];
for(let i=0;i<4000;i++)coordinates.push([(i*2789)%22013-500,(i*7559)%15901-500]);
for(let x=-512;x<=21504;x+=512)for(let y=-512;y<=15360;y+=512)coordinates.push([x,y]);
for(const p of [...ExoWorld.structures,...ExoWorld.landmarks]){
 const rx=p.w?p.w/2+45+420:p.radius+Math.max(p.fade,680);
 const ry=p.d?p.d/2+45+420:rx;
 for(const sign of [-1,1])for(const epsilon of [-.01,0,.01]){
  coordinates.push([p.x+sign*rx+epsilon,p.y],[p.x,p.y+sign*ry+epsilon],[p.x+epsilon,p.y]);
 }
}
for(const [x,y] of coordinates)assert.equal(ExoWorld.surfaceElevation(x,y),reference.surfaceElevation(x,y),'grading height at '+x+','+y);
console.log('exact elevations',coordinates.length);
// Direct indexing must preserve winding and every generated shader input.
function sameBuffer(a,b,label){
 assert.equal(a.constructor,b.constructor,label+' type');
 const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
 assert(bytes(a).equals(bytes(b)),label+' bytes');
}
const tiles=new Map();
function compareTile(x,y,lod){
 const raw=Exo3D.mesh(x,y,lod,false);
 const expected=terrainGeometry(raw,ExoWorld.elevation);
 const actual=terrainGeometry(raw,ExoWorld.elevation,true,true,true);
 sameBuffer(expected.index.array,actual.index.array,'indices');
 for(const [name,a] of Object.entries(expected.attributes)){
  assert.equal(actual.attributes[name].normalized,a.normalized);
  sameBuffer(a.array,actual.attributes[name].array,name);
 }
 for(let level=lod/2;level>=raw.terrainLOD;level/=2){
  const lower=Exo3D.mesh(x,y,level,false);
  sameBuffer(raw,lower,'refined tile');
  sameBuffer(raw.roadCoverage,lower.roadCoverage,'refined road');
 }
 expected.dispose();
 tiles.set(x+','+y,new T.Mesh(actual));
}
for(const args of [[1,9,1],[2,9,2],[1,8,4],[4,9,4],[-2,10,4]])compareTile(...args);
ExoWorld.setCave(ExoWorld.caves[0].id);
const room=ExoWorld.rooms[0];
compareTile(Math.floor(room.x/1000),Math.floor(room.y/1000),1);
ExoWorld.setCave(null);
console.log('exact surface and cave geometry',tiles.size);

// Every triangle trimmed from an original draw must lie entirely outside
// at least one frustum plane. Turning around must restore it immediately.
const camera=new T.PerspectiveCamera(54,16/9,12,8700);
camera.position.set(1740,136,9350);
const frustum=new T.Frustum(),matrix=new T.Matrix4(),stream=createTerrainStream(false);
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
let original=0,submitted=0;
for(let i=0;i<=16;i++){
 const angle=i*Math.PI/8;
 camera.lookAt(1740+100*Math.cos(angle),136-25*Math.cos(angle*2),9350+100*Math.sin(angle));
 camera.updateMatrixWorld();stream.cull(tiles,camera);
 frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 for(const mesh of tiles.values()){
  const g=mesh.geometry,index=g.index.array,p=g.attributes.position;
  const {start,count}=g.drawRange;
  if(frustum.intersectsObject(mesh)){
   original+=index.length/3;
   if(mesh.visible)submitted+=count/3;
  }
  for(let j=0;j<index.length;j+=3){
   if(mesh.visible&&j>=start&&j<start+count)continue;
   a.fromBufferAttribute(p,index[j]);b.fromBufferAttribute(p,index[j+1]);c.fromBufferAttribute(p,index[j+2]);
   assert(frustum.planes.some(plane=>plane.distanceToPoint(a)<0&&plane.distanceToPoint(b)<0&&plane.distanceToPoint(c)<0),'culled potentially visible triangle');
  }
 }
}
assert(submitted<original);
console.log({original,submitted});
for(const mesh of tiles.values())mesh.castShadow=true;
stream.cull(tiles,camera);
for(const mesh of tiles.values()){
 assert(mesh.visible);assert.equal(mesh.geometry.drawRange.count,Infinity);mesh.geometry.dispose();
}
stream.dispose();

// A single camera step can change detail on tiles already inside the
// window. Ensure all eight crossings have their exact replacements ready.
let worker;
globalThis.Worker=class{
 constructor(){worker=this;}
 postMessage(message){this.jobs=message.jobs;}
 terminate(){}
};
const live=createTerrainStream();
live.prefetch('surface',1,9,new Set(),4);
const active=new Set(worker.jobs.map(({key})=>key));
assert.equal(active.size,81);
const index=new Uint16Array([0,1,2]);
worker.onmessage({data:{key:'surface:3,9:2',lod:1,attributes:{},index}});
live.prefetch('surface',1,9,active,6,{x:1786,y:9350});
const pending=new Set(worker.jobs.map(({key})=>key));
assert.equal(pending.size,worker.jobs.length);
assert(!pending.has('surface:3,9:1'));
assert.equal(live.take('surface:3,9:1').index.array,index);
assert.equal(live.take('surface:3,9:2').index.array,index);
assert.equal(live.take('surface:3,9:4'),null);
for(let gx=0;gx<=2;gx++)for(let gy=8;gy<=10;gy++){
 for(let x=gx-4;x<=gx+4;x++)for(let y=gy-4;y<=gy+4;y++){
  const key='surface:'+x+','+y+':'+terrainLevel('surface',gx,gy,x,y);
  assert(active.has(key)||pending.has(key)||live.take(key),'unprepared transition '+key);
 }
}
live.prefetch('deep',0,0,new Set(),2);
assert.equal(live.status.ready,0);
assert.equal(worker.jobs.length,25);
assert(worker.jobs.every(job=>job.prefix==='deep'&&job.lod===1));
live.dispose();
delete globalThis.Worker;
console.log('covered all eight camera cell transitions');
