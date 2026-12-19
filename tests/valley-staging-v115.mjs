import assert from 'node:assert/strict';
import * as T from '../dist/assets/ev01/three.module.mjs';
import story from '../dist/exo-valley-story.js';
import {createValleyScenery} from '../dist/exo-valley-scenery.mjs';

// Use the production story choices and production Three geometry, with neither
// a browser nor a canvas. Presentation time can pause independently of now.
const points={
 aman:{x:1714,y:9160,name:'阿满'},box:{x:1854,y:8730,name:'记录器'},
 nest:{x:2080,y:8390,name:'铜线窝'},shelter:{x:2436,y:8160,name:'营灯'},
 fish:{x:3010,y:7600,name:'小鱼'}
};
function stage(save){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();
 const world={surfaceElevation:()=>18};
 const set=createValleyScenery(scene,world,points);
 const state=story.create(save),actors={presentation:0};
 const o={unit:points.aman,now:0,combat:{},valley:{story:state,actors,rainAt:()=>.58}};
 const take=(id,choice)=>assert(story.choose(state,id,choice,{}).length,id+' '+choice);
 const at=(id,t,low=false,reduced=false)=>{
  const copy=JSON.stringify(state);
  o.unit=points[id];actors.presentation=t;o.now+=170;o.reduced=reduced;
  const rain=set.update(o,camera,low);
  scene.updateMatrixWorld(true);
  assert.equal(JSON.stringify(state),copy,'scenery cannot change story progress');
  return rain;
 };
 const get=name=>{
  const obj=set.root.getObjectByName(name);
  assert(obj,name);return obj;
 };
 return {set,state,world,o,take,at,get};
}
function budget(set){
 let draws=0,triangles=0;
 set.root.traverseVisible(obj=>{
  assert(obj.matrixWorld.elements.every(Number.isFinite),obj.name);
  if(!obj.geometry)return;
  draws++;
  const g=obj.geometry;
  for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite),obj.name);
  triangles+=(g.index?.count??0)*(obj.isInstancedMesh?obj.count:1)/3;
 });
 assert(draws<=35,draws+' visible draws including rain');
 assert(triangles<23000,triangles+' triangles including the guide lights');
}
function insert(site,x,z,h,pitch,distance,yaw,live=true){
 const target=new T.Vector3(x,h-(live ? .074 : .135)*distance,z).add(site.position);
 const camera=new T.PerspectiveCamera(43,1.6,12,9000);
 camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance).add(target);
 camera.lookAt(target);camera.updateMatrixWorld(true);return camera;
}
// Ray trace the pen mark centres from the signing insert. Ink must sit in
// front of the page and the clipboard, clear of the rack and in frame.
function readable(register,signature){
 const camera=insert(register,22,19,28,.30,51,-.82);
 const observer=camera.position;
 const ray=new T.Raycaster(),p=new T.Vector3(),attr=signature.geometry.attributes.position;
 const entries=(signature.geometry.index.count-270)/36;
 for(let i=0;i<entries;i++){
  p.set(0,0,0);
  for(let j=0;j<24;j++)p.add(new T.Vector3().fromBufferAttribute(attr,i*24+j));
  p.multiplyScalar(1/24).applyMatrix4(signature.matrixWorld);
  const clip=p.clone().project(camera);
  assert(Math.abs(clip.x)<1&&Math.abs(clip.y)<1,'clipped ink stroke '+i);
  ray.set(observer,p.sub(observer).normalize());
  assert.equal(ray.intersectObject(register,true)[0]?.object===signature,true,'occluded ink stroke '+i);
 }
}
// Count real sightlines from the live relay insert, including the mast,
// shade and crates. The story explicitly invites the player to count to nine.
function relayShot(set,relay,aerial,open){
 const camera=insert(relay.obj,11,6,40,.19,146,-.32);
 function first(p){
  const clip=p.clone().project(camera);
  assert(Math.abs(clip.x)<1&&Math.abs(clip.y)<1,'object clipped in relay insert');
  const ray=new T.Raycaster(camera.position,p.clone().sub(camera.position).normalize());
  return ray.intersectObjects([relay.obj,set.lamps],true).find(h=>h.object.visible);
 }
 if(open){
  const ids=new Set();
  for(const bulb of relay.bulbs){
   const hit=first(bulb);assert(hit?.object===set.lamps,'lamp blocked by mast');
   ids.add(hit.instanceId);
  }
  assert.equal(ids.size,9);
 }else{
  const tip=new T.Vector3(0,21.27,0).applyMatrix4(aerial.matrixWorld);
  assert(first(tip)?.object.parent===aerial,'directional aerial hidden');
 }
}
for(const [method,signal] of [['knock','public'],['wait','quiet']]){
 const open=signal==='public',delay=method==='knock' ? .94 : 1.55;
 const {set,state,world,o,take,at,get}=stage();
 const [aman,box,nest,relay,fish]=set.group;
 const reel=get('Recorder · take-up spool'),needle=get('Recorder · VU needle');
 const release=get('Nest · released pickup'),copper=get('Nest · copper lining');
 const module=get('Relay · patched pickup'),cross=get('Relay · live repair circuit');
 const aerial=get('Relay · directional aerial'),name=get('Fish · 陆寻');
 assert.equal(at('aman',0),.58);
 assert(!set.lamps.visible&&!copper.visible&&nest.part.visible);
 take('aman','help');at('box',1);
 assert(box.part.rotation.x> -1);
 take('box','play');at('box',2);
 const start=reel.rotation.y;
 at('box',3.18);assert(reel.rotation.y>start);assert(needle.rotation.y>0);
 const deck=insert(box.obj,-12,-4,25,.49,105,-.19,false);
 const tip=new T.Vector3(0,0,4.6).applyMatrix4(needle.matrixWorld);
 const fromDeck=new T.Raycaster(deck.position,tip.sub(deck.position).normalize());
 assert(fromDeck.intersectObject(box.obj,true)[0]?.object.parent===needle,'meter needle behind lid');
 const held=reel.rotation.y;
 at('box',3.18);assert.equal(reel.rotation.y,held,'dialogue hold must freeze spools');
 at('box',5.4);assert(needle.rotation.y<0);
 take('box','inspect');at('box',6);assert(box.part.rotation.x< -1);
 at('nest',7);assert(nest.part.visible);
 take('nest',method);at('nest',8);
 assert(!nest.part.visible&&release.visible);
 at('nest',8+delay-.06);assert.equal(release.position.z,1.4);
 at('nest',8+delay+.37);assert(release.position.z>4);
 at('nest',11.3);assert(!release.visible);assert.equal(copper.visible,method==='wait');
 at('shelter',12);assert(!module.visible&&!set.lamps.visible);
 take('shelter',signal);at('shelter',13);
 assert.equal(set.lamps.visible,open);assert.equal(set.lamps.count,open?1:0);
 assert(module.visible);assert.equal(module.position.x<11,open);
 assert.equal(cross.visible,open);
 at('shelter',13.48);assert.equal(relay.light.visible,open);
 at('shelter',13.67);assert(relay.light.visible);
 if(open)assert(set.lamps.count>1&&set.lamps.count<9);
 at('shelter',14.6);
 assert.equal(set.lamps.count,open?9:0);assert.equal(aerial.rotation.z>1,!open);
 budget(set);relayShot(set,relay,aerial,open);
 at('fish',15);assert(!name.visible);
 take('fish','sign');at('fish',16);assert(name.visible);
 assert.equal(name.geometry.drawRange.count,0);
 at('fish',17);const half=name.geometry.drawRange.count;assert(half>0);
 at('fish',18.7);
 const expected=name.geometry.index.count-(open?0:7*30);
 assert.equal(name.geometry.drawRange.count,expected);
 assert(half<expected);readable(fish.obj,name);
 take('aman','mark');at('aman',19);assert(aman.light.scale.y>1.5);
 at('aman',19.61);assert(aman.light.scale.y>1.5);
 at('nest',21,true);assert(!fish.obj.visible&&!reel.visible,'low distance culling');
 world.cave=true;assert.equal(at('nest',22),0);assert(!set.root.visible);world.cave=false;
 o.combat.trial=true;at('nest',23);assert(!set.root.visible);o.combat.trial=false;
 o.fireCourse={active:true};at('nest',24);assert(!set.root.visible);
 set.dispose();assert(!set.root.parent);

 const loaded=stage(JSON.parse(JSON.stringify(state)));
 loaded.at('shelter',0);
 assert.equal(loaded.set.lamps.count,open?9:0,'no partial illumination on reload');
 assert.equal(loaded.get('Fish · 陆寻').geometry.drawRange.count,expected);
 assert(!loaded.get('Nest · released pickup').visible);
 budget(loaded.set);loaded.set.dispose();
}
const reduced=stage();
for(const [id,choice] of [['aman','help'],['box','inspect'],['nest','wait'],['shelter','quiet'],['fish','sign']]){
 reduced.at(id,0,true,true);reduced.take(id,choice);reduced.at(id,.1,true,true);
}
assert(!reduced.get('Nest · released pickup').visible);
assert(reduced.get('Relay · directional aerial').rotation.z>1);
const ink=reduced.get('Fish · 陆寻').geometry;
assert.equal(ink.drawRange.count,ink.index.count-210);
const steady=()=>{
 const matrices=[];
 reduced.set.root.traverseVisible(node=>matrices.push(node.name,...node.matrixWorld.elements));
 return matrices;
};
reduced.at('shelter',1,true,true);const snapshot=steady();
reduced.at('shelter',4.43,true,true);assert.deepEqual(steady(),snapshot);
reduced.set.dispose();
console.log('PASS: recorder, timed nest handoff, public / quiet relay, legible register, reload, culling and reduced motion.');
