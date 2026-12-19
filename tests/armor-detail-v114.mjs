import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {GLTFLoader} from '../dist/assets/ev01/GLTFLoader.mjs';
import {applyAegisSurface,updateAegisSurface} from '../dist/exo-aegis-surface.mjs';
import {createAegisRig,poseAegis} from '../dist/exo-aegis.mjs';
import {createWeaponRig} from '../dist/exo-player-weapons.mjs';
import {batchRigidModel} from '../dist/exo-render-optimization.mjs';
import {createCreature,poseCreature,configureFaunaSurface} from '../dist/exo-creatures.mjs';
import {faunaMaps} from '../dist/exo-fauna-surface.mjs?v=20261219-living114';

const raw=fs.readFileSync('dist/assets/echo9-hero-v8/Echo9_Hero_V8.glb');
const {scene:pilot}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
const before=pilot.clone(true),materials=new Map(),source=new Map();
pilot.traverse(o=>{if(o.isMesh){materials.set(o.material.name,o.material);source.set(o,o.material);}});
const maps={'panel-normal':new T.Texture(),'panel-color':new T.Texture()};
maps['panel-normal'].userData.normalRough=true;maps['panel-rough']=maps['panel-normal'];
for(const root of [before,pilot])root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
const rig0=createAegisRig(before),base=batchRigidModel(before),count=base.batches.length+source.size-base.links.length;
base.dispose();
assert.equal(applyAegisSurface(pilot,maps),10);
const rig=createAegisRig(pilot);
assert.equal(rig.floor,rig0.floor);
for(let i=0;i<2;i++){
 const a=rig.legs[i],b=rig0.legs[i];
 assert(a.contact.distanceTo(b.contact)<1e-7);
 assert.equal(a.heelZ,b.heelZ);assert.equal(a.toeZ,b.toeZ);
}
let extra=0,marks=0,edgeVertices=0,edgeMask=0,pieces=0;
pilot.traverse(o=>{
 if(!o.isMesh)return;
 if(source.has(o))assert.equal(o.material,source.get(o));
 else {
  assert(o.name.startsWith('Peregrine /'));
  assert.equal(o.material,materials.get(o.material.name));
  extra+=o.geometry.index.count/3;pieces++;
  if(o.material.name==='Vanguard_Marking')marks++;
 }
 const g=o.geometry,profile=g.attributes.armorEdge;
 if(profile){
  assert.equal(profile.count,g.attributes.position.count);
  assert(profile.normalized);
  for(let i=0;i<profile.count;i++){
   if(profile.getX(i)>.5)edgeMask++;
   edgeVertices++;
  }
 }
});
assert(pieces>35&&marks>0&&extra<8000&&edgeMask>500&&edgeMask<edgeVertices*.65);
assert.equal(applyAegisSurface(pilot,maps),10,'surface installation is idempotent');
const refit=batchRigidModel(pilot);assert.equal(refit.batches.length+source.size+pieces-refit.links.length,count,'no new chassis draw batches');refit.dispose();
const shaderFor=material=>{
 const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
 material.onBeforeCompile(shader);return shader;
};
const painted=materials.get('Vanguard_Armor'),sh=shaderFor(painted);
assert(sh.vertexShader.includes('armorEdge'));
assert(sh.fragmentShader.includes('edgeChips')&&sh.fragmentShader.includes('panelWet'));
assert.equal(sh.fragmentShader.match(/texture2D\(normalMap,/g).length,1,'packed normal and roughness read once');
assert.equal(sh.fragmentShader.match(/texture2D\(map,/g).length,1);
assert(sh.fragmentShader.indexOf('float roughnessFactor=')<sh.fragmentShader.indexOf('roughnessFactor=clamp'));
assert(sh.fragmentShader.indexOf('#include <metalnessmap_fragment>')<sh.fragmentShader.indexOf('metalnessFactor=mix'));
assert.deepEqual(painted.defaultAttributeValues.armorEdge,[0,0]);
const weapons=createWeaponRig(rig);
pilot.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
const batch=batchRigidModel(pilot);
const u={x:1980,y:9700,vx:5,vy:54,distance:1,altitude:0},world={elevation:()=>40,biome:()=>({woods:.2,grass:.76})};
const radiator=pilot.getObjectByName('Peregrine radiator L'),initialRoll=radiator.rotation.z;
const initialOptics=materials.get('Vanguard_Optics').emissiveIntensity;
for(let i=0;i<120;i++){
 u.distance+=1;
 updateAegisSurface(pilot,u,world,{rain:.77,ash:.26},1/60);
}
const wear=sh.uniforms.armorExposure.value;
assert(wear.x>.18&&wear.y>.37&&wear.z>0);
const wet=wear.y,soil=sh.uniforms.armorSoil.value.clone();
u.x=13000;u.y=8200;u.vx=180;world.biome=()=>({grass:0,woods:0});
for(let i=0;i<240;i++)updateAegisSurface(pilot,u,world,.86,1/60);
assert(wear.y<wet&&wear.x>.66&&!sh.uniforms.armorSoil.value.equals(soil));
u.altitude=150;
for(let i=0;i<90;i++)updateAegisSurface(pilot,u,world,.86,1/60,true);
assert.equal(wear.w,0);assert(wear.z>.98&&radiator.rotation.z<initialRoll-.23);
assert(materials.get('Vanguard_Optics').emissiveIntensity>initialOptics);
for(const pose of [{speed:0},{speed:.8,run:true},{speed:1,aimYaw:.54,aimPitch:.2},{flight:{pitch:.3},run:true}]){
 poseAegis(rig,1.7,pose);weapons.update({},true,1.7);pilot.updateMatrixWorld(true);batch.sync();
 for(const {source,batch:target,id} of batch.links){
  const matrix=new T.Matrix4();target.getMatrixAt(id,matrix);matrix.premultiply(target.matrixWorld);
  for(let n=0;n<16;n++)assert(Math.abs(matrix.elements[n]-source.matrixWorld.elements[n])<.0001);
 }
}
batch.dispose();
assert.equal(faunaMaps.roughness.image.width,512);
const skin=faunaMaps.roughness.image.data;
let wax=0,pore=0;
for(let i=0;i<skin.length;i+=4){wax=Math.max(wax,skin[i+2]);pore=Math.max(pore,skin[i]);}
assert(wax>160&&pore>160);
assert(configureFaunaSurface({}));
for(let level=1;level<=4;level++)for(const low of [false,true]){
 const a=createCreature(level,low),b=createCreature(level,low);
 assert(a.sensors.length&&a.sensors[0]!==b.sensors[0]);
 const e={id:3,x:0,y:0,hp:80,level,state:'patrol',sense:{state:'lure',x:50,y:0,alert:.7}},u={x:-17,y:61};
 const organ=a.sensors[0],other=b.sensors[0],start=other.emissive.clone();
 poseCreature(a,e,u,0,0,true);assert.equal(a.heading,-Math.PI/2);assert(organ.emissive.b>organ.emissive.r);
 assert(other.emissive.equals(start));
 const brightness=organ.emissiveIntensity;
 poseCreature(a,e,u,.5,0,true);assert.equal(brightness,organ.emissiveIntensity);
 e.sense.state='alert';poseCreature(a,e,u,.58,0);assert(organ.emissive.r>organ.emissive.b);
 const alert=organ.emissiveIntensity;e.sense.state='chase';poseCreature(a,e,u,.72,0);
 assert(organ.emissiveIntensity>alert);
 delete e.sense;poseCreature(a,e,u,.8,0);assert(organ.emissive.equals(start));assert.equal(organ.emissiveIntensity,.28);
 e.hp=0;e.death={age:1.4,duration:2};poseCreature(a,e,u,.93,0);assert.equal(organ.emissiveIntensity,0);
 a.dispose();b.dispose();
}
console.log('PASS: Peregrine '+extra+' extra triangles in '+count+' existing batches, '+edgeMask+' wear vertices, original IK, weather, four species, both LODs and independent attention cues.');
