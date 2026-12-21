import assert from 'node:assert/strict';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {readFileSync} from 'node:fs';
import {createSurfaceDetails} from '../dist/exo-surface-details.mjs';
import {createBiomes} from '../dist/exo-biomes.mjs';
import harness from './expedition-harness.cjs';

// The weather uniform lives on the shared module. Resolve the production
// import including its cache key, and catch mismatched keys in either path.
function worldDetailsURL(filename){
 const url=new URL('../dist/'+filename,import.meta.url);
 const path=readFileSync(url,'utf8').match(/from\s*['"](\.\/exo-world-details\.mjs(?:\?[^'"]+)?)['"]/);
 assert(path,filename+' should import the shared terrain material');
 return new URL(path[1],url).href;
}
const details=worldDetailsURL('exo-surface-details.mjs');
assert.equal(details,worldDetailsURL('exo-premium.mjs'));
const {createTrailField,scannedMaterial}=await import(details);

const h=harness(),world=h.run('ExoWorld'),route=h.run('ExoStoryRoute');
const {start,paths}=route,scene=new T.Scene();
const field=createTrailField(world,paths),{data,width,height}=field.map.image;
assert.equal(field.map.format,T.RGFormat);
assert.equal(data.byteLength,5332000);
assert.equal(field.map.colorSpace,T.NoColorSpace);
assert.equal(field.map.magFilter,T.LinearFilter);
// Bilinear samples in world coordinates must recover the same road center
// and wheel spacing on regional roads, the main trail and all detours.
function sample(x,z){
  const u=x*field.scale.x*width-.5,v=z*field.scale.y*height-.5,i=Math.floor(u),j=Math.floor(v);
  let d=0;
  for(let a=0;a<=1;a++)for(let b=0;b<=1;b++){
    d+=data[2*((j+b)*width+i+a)]*(a?u-i:1-(u-i))*(b?v-j:1-(v-j));
  }
  return d*155/255;
}
let probes=0;
for(const road of [...world.roads,...paths])for(let i=1;i<road.points.length;i++){
 const a=road.points[i-1],b=road.points[i],dx=b.x-a.x,dz=b.y-a.y,len=Math.hypot(dx,dz);
 if(len<2)continue;
 for(const t of [.23,.61,.84])for(const offset of [-73,-24,0,24,73]){
  const x=a.x+t*dx-offset*dz/len,z=a.y+t*dz+offset*dx/len;
  const exact=world.roadDistance(x,z);
  assert(Math.abs(sample(x,z)-exact)<7.35,'field disagrees at '+[x,z]);probes++;
 }
}
const surfaces=createSurfaceDetails(scene,world,paths,{});
surfaces.update(start,1,false,false);
const {root,ridge,gritMesh,contacts}=surfaces;
scene.updateMatrixWorld(true);
assert(root.visible&&root.children.length===5);
assert.equal(gritMesh.count,contacts.count);
assert(gritMesh.count>50);
function submitted(){
 return root.children.reduce((count,m)=>count+(m.visible?m.count*(m.geometry.index?.count||m.geometry.attributes.position.count)/3:0),0);
}
const standard=submitted();assert(standard<40000);
const mtx=new T.Matrix4(),v=new T.Vector3(),spot=new T.Vector3();
let minD=Infinity;
const venues=[[1714,9160],[1854,8730],[2080,8390],[2436,8160],[3010,7600],[4195,6480]];
for(const m of ridge){
 const pos=m.geometry.attributes.position;
 for(let i=0;i<m.count;i++){
  m.getMatrixAt(i,mtx);
  for(let j=0;j<pos.count;j+=5){
   v.fromBufferAttribute(pos,j).applyMatrix4(mtx);
   minD=Math.min(minD,world.roadDistance(v.x,v.z));
   for(const [x,z] of venues)assert(Math.hypot(x-v.x,z-v.z)>80,'keep encounters clear');
  }
 }
}
assert(minD>105,'cliff inside road reserve');
const ray=new T.Raycaster(),origin=new T.Vector3(start.x,120,start.y),turn=paths[0].points[1];
const yaw=Math.atan2(turn.x-start.x,start.y-turn.y);
function faceHit(deg){
 const a=yaw+deg*Math.PI/180;
 ray.set(origin,new T.Vector3(Math.sin(a),.08,-Math.cos(a)).normalize());
 return ray.intersectObjects(ridge,false)[0]?.distance??Infinity;
}
assert(faceHit(-40)<800&&faceHit(40)<520,'both flanks visible from the opening');
assert(faceHit(0)>Math.hypot(turn.x-start.x,turn.y-start.y)+100,'first bend in view');
// Camera compression prevents the additional geometry from blocking the pilot.
ridge[0].getMatrixAt(0,mtx);spot.setFromMatrixPosition(mtx);
const cam={position:new T.Vector3(2*spot.x-start.x,200,2*spot.z-start.y)};
surfaces.update(start,2,false,false,cam);
for(const m of ridge)for(let i=0;i<m.count;i++){
 m.getMatrixAt(i,mtx);v.setFromMatrixPosition(mtx);
 assert(Math.hypot(v.x-spot.x,v.z-spot.z)>1);
}
surfaces.update(start,3,true,true);
const low=submitted();
assert(low<standard*.6);assert.equal(contacts.visible,false);
surfaces.update({...start,flight:true,altitude:300},4,true,true);
assert.equal(gritMesh.visible,false);
world.setCave('basalt');surfaces.update(start,5,false,false);assert(!root.visible);
world.setCave(null);surfaces.update(start,6,false,false);assert(root.visible);
surfaces.dispose();assert.equal(scene.children.length,0);

function shader(material){
 const s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
 material.onBeforeCompile(s);
 for(const src of [s.vertexShader,s.fragmentShader]){
  assert(!src.includes('undefined')&&!src.includes('NaN'));
  assert.equal(src.match(/\{/g).length,src.match(/\}/g).length);
 }
 return s;
}
const terrain=scannedMaterial({},{ground:true}),rock=scannedMaterial({}),training=scannedMaterial({},{ground:true,vegetation:false});
const earth=shader(terrain);
const weatherPass=createSurfaceDetails(scene,world,paths,{});
weatherPass.update(start,14.5,false,false,null,.7);
assert.deepEqual(earth.uniforms.valleyRain.value.toArray(),[.7,14.5,1]);
weatherPass.update(start,21,true,false,null,.75);
assert.deepEqual(earth.uniforms.valleyRain.value.toArray(),[.75,21,0]);
weatherPass.update(start,24,false,true,null,.9);
assert.deepEqual(earth.uniforms.valleyRain.value.toArray(),[.9,24,0]);
weatherPass.dispose();
assert.equal(earth.uniforms.valleyRain.value.x,0);
assert(earth.fragmentShader.includes('treadDepth')&&earth.fragmentShader.includes('rainFresnel'));
assert(earth.vertexShader.includes('roadCoverage')&&earth.uniforms.freightMap);
for(const mat of [rock,training]){
 const other=shader(mat);
 assert(!other.uniforms.freightMap&&!other.vertexShader.includes('roadCoverage'));
 assert(other.fragmentShader.includes('fissure')&&other.fragmentShader.includes('lichen'));
 mat.dispose();
}
const flora=createBiomes(scene,world);
flora.update(start,null,0,false);
assert(flora.fern.count>2);
for(const mesh of [...flora.grasses,flora.shrub,flora.fern])for(let i=0;i<mesh.count;i++){
 mesh.getMatrixAt(i,mtx);v.setFromMatrixPosition(mtx);
 assert(world.roadDistance(v.x,v.z)>69.9,'vegetation must leave room to move');
}
const crown=shader(flora.sets[0].leaf.material),trunk=shader(flora.sets[0].wood.material),grass=shader(flora.grass.material);
assert(crown.fragmentShader.includes('leafScatter')&&grass.fragmentShader.includes('leafScatter'));
assert(trunk.fragmentShader.includes('mossBed'));
assert(grass.vertexShader.includes('plantLayer')&&grass.fragmentShader.includes('plantLayer'));
for(const m of flora.root.children){m.geometry.dispose();m.material.dispose();m.dispose();}
terrain.dispose();earth.uniforms.freightMap.value.dispose();field.map.dispose();
console.log('PASS: '+probes+' ground samples, '+minD.toFixed(1)+'u minimum verge clearance, sightlines, geological and botanical material hooks, '+standard+' / '+low+' new triangles at spawn.');
