import assert from 'node:assert/strict';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {createValleyActors} from '../dist/exo-valley-render.mjs';
import harness from './expedition-harness.cjs';

const h=harness(),api=h.run('ExoValleyActors'),delivery=h.run('ExoDelivery');
const world=h.run('ExoWorld'),points=h.run('ExoValley.points'),camera=h.run('Exo3D');
const scene=new T.Scene(),view=createValleyActors(scene,world);
const unit={x:0,y:0,vx:0,vy:0};
const rig=id=>view.actors[id];
const part=(id,name,index=0)=>rig(id).body.getObjectsByProperty('name',name)[index];
const pos=o=>o.getWorldPosition(new T.Vector3());
let state,story;
function draw(reduced=false,now=state.time){view.update(state,unit,now,reduced);}
function tick(n,modal=false,reduced=false,opts={}){
  for(let i=0;i<n;i++){
    if(modal)api.present(state,unit,1/60,reduced);
    else api.update(state,{unit,world,story,dt:1/60,reduced,...opts});
    draw(reduced);
  }
}
function start(id,save){
  state=api.create(points);story={...save};
  unit.x=state[id].x;unit.y=state[id].y+110;
  tick(65);
  assert(api.interact(state,id));tick(60,true);
}
function visible(id,o,expected){
  assert.equal(o.visible,expected,o.name);
  // The original meshes are kept solely as animation sources. Check the
  // actual geometry submitted by Three too, including invisible ancestors.
  const meshes=[];
  o.traverse(n=>{if(n.isMesh)meshes.push(n);});
  assert(meshes.length);
  for(const mesh of meshes){
    const l=rig(id).batch.links.find(link=>link.source===mesh);
    assert.equal(l.batch.getVisibleAt(l.id),expected,o.name);
  }
}
function inFrame(id,o,live){
  for(const aspect of [.5,.76,1.6,2.13]){
    const c=delivery.shot({points,actors:state},unit,id,aspect,live);
    const p=pos(o),w=aspect*1000;
    const pt=camera.project(p.x,p.z,p.y,c,w,1000);
    assert(pt.d>12&&pt.x>.05*w&&pt.x<.95*w&&pt.y>45&&pt.y<740,
      [id,o.name,aspect,live,pt.x,pt.y,pt.d].join(' '));
  }
}

// The camera and wall clock can keep running while a conversation waits.
start('aman',{stage:'new'});
const wrench=part('aman','Field wrench'),one=part('aman','Strike 1'),two=part('aman','Strike 2');
const rest=pos(wrench),frozen=[state.time,state.aman.x,state.aman.y,state.aman.travel,state.aman.exchange];
assert(api.interact(state,'aman','ask'));tick(65,true);
assert(pos(wrench).y>rest.y+5);
assert.deepEqual([state.time,state.aman.x,state.aman.y,state.aman.travel,state.aman.exchange],frozen);
visible('aman',one,false);visible('aman',two,false);
assert.deepEqual(story,{stage:'new'});
const still=wrench.matrixWorld.clone();draw(false,9000);
assert(still.equals(wrench.matrixWorld),'pause must also freeze blended rotations');

start('aman',{stage:'done'});
inFrame('aman',wrench,false);
api.interact(state,'aman','mark');story.marked=true;
tick(1);visible('aman',one,true);visible('aman',two,false);
tick(34);visible('aman',two,false);
tick(3);visible('aman',two,true);inFrame('aman',two,true);
assert(pos(one).distanceTo(pos(two))>1);
tick(2,false,false,{firing:true});assert.equal(state.aman.state,'startled');
visible('aman',two,true);

// Fish offers the pen at chest height and salutes with the same hand.
start('fish',{stage:'done',signed:false});
const pen=part('fish','Register pen'),hand=part('fish','Wrist',1),head=part('fish','Gaze');
visible('fish',pen,true);inFrame('fish',pen,false);
assert(pos(head).y-pos(hand).y>7);
api.interact(state,'fish','sign');story.signed=true;
tick(24);visible('fish',pen,true);
tick(14);visible('fish',pen,false);
tick(74);assert(pos(hand).y>pos(head).y+1);inFrame('fish',hand,true);
tick(112);assert(pos(hand).y<pos(head).y-6);
start('fish',{stage:'done',signed:true,marked:true});
visible('fish',pen,false);
assert(state.aman.marked&&state.nest.calm);
assert(!state.nest.response,'loading an old save does not replay the release');

// Manual input triggers one ear flick before any choice is committed.
start('nest',{stage:'nest'});
const coil=part('nest','Carried microphone / copper coil'),neck=part('nest','Listening');
const ear=part('nest','Signal vane'),paw=part('nest','Paw',2),restPaw=pos(paw);
const before=ear.rotation.x;
api.interact(state,'nest','tap');tick(11,true);
assert(ear.rotation.x-before>.17);
visible('nest',coil,true);assert(!state.nest.calm);
api.interact(state,'nest','knock');story.stage='shelter';
tick(24);assert(neck.rotation.z>.31);
tick(34);assert(pos(paw).y>restPaw.y+1.2);inFrame('nest',neck,true);
tick(20);visible('nest',coil,false);
assert(state.nest.calm);

// A direct command uses the recorded gap between taps.
start('nest',{stage:'nest'});
api.interact(state,'nest','knock');story.stage='shelter';tick(31);
assert(Math.abs(neck.rotation.z)<.18);visible('nest',coil,true);
tick(28);assert(neck.rotation.z>.31);
start('nest',{stage:'nest'});
api.interact(state,'nest','wait');story.stage='shelter';tick(77);
assert(neck.rotation.x<-.12);visible('nest',coil,true);
tick(41);visible('nest',coil,false);

// Reduced motion goes directly to a held pose, without discrete taps,
// wire drop or oscillation. It must also clear stale visibility in the batch.
start('nest',{stage:'nest'});
api.interact(state,'nest','wait');story.stage='shelter';tick(1,false,true);
visible('nest',coil,false);
const quiet=neck.matrixWorld.clone();tick(50,true,true);
assert(quiet.elements.every((v,i)=>Math.abs(v-neck.matrixWorld.elements[i])<.0001));
start('aman',{stage:'done',marked:true});draw(true);
visible('aman',one,true);visible('aman',two,true);
start('lin',{stage:'done'});
const up=state.lin.up;
api.interact(state,'lin','captain');tick(72,true);
assert(up-state.lin.up>.23,'Lin acknowledges the message at his bench');
start('lin',{stage:'done'});
api.interact(state,'lin','captain');tick(36,true,true);tick(36,false,true);
assert(Math.abs(up-state.lin.up)<.0001);

for(const id of Object.keys(view.actors)){
  const r=rig(id);
  assert(r.batch.batches.length<=6);
  assert(r.batch.batches.reduce((n,b)=>n+b.geometry.index.count/3,0)<11000);
}
view.dispose();assert.equal(scene.children.length,0);
console.log('PASS: presentation clock, response timing, live shot projection, batched props, reduced motion and restored memories');
