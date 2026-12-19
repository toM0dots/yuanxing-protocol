import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {createValleyActors} from '../dist/exo-valley-render.mjs';
import {createFieldStory} from '../dist/exo-field-story-render.mjs';

const require=createRequire(import.meta.url);
const h=require('./expedition-harness.cjs')();
const api=h.run('ExoValleyActors'),valley=h.run('ExoValley');
const world=h.run('ExoWorld'),sites=h.run('ExoValley.points');
const state=api.create(sites),scene=new T.Scene();
const view=createValleyActors(scene,world),linView=createFieldStory(scene,world);
const pilot={x:0,y:0,vx:0,vy:0},story={stage:'new'};
const tick=(n=1,opts={})=>{
  for(let i=0;i<n;i++)api.update(state,{unit:pilot,world,story,dt:1/60,...opts});
};
const near=(p,dx=80,dy=50)=>Object.assign(pilot,{x:p.x+dx,y:p.y+dy,vx:0,vy:0});
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const draw=(time=state.time,reduced=false,low=false)=>view.update(state,pilot,time,reduced,low);

for(const id of ['aman','fish']){
  const person=state[id],rig=view.actors[id];
  near(sites[id],430,70);
  tick(470);
  assert.equal(person.reach,1);
  assert(distance(person,sites[id])>30&&distance(person,sites[id])<70);
  assert(!world.solidStructure(person.x,person.y,world.elevation(person.x,person.y)+15,8));
  near(person);tick(40);draw();
  assert.equal(person.state,'wave');
  assert(rig.body.visible);
  assert.equal(rig.body.position.y,world.elevation(person.x,person.y));
  const facing=Math.atan2(pilot.x-person.x,person.y-pilot.y);
  assert(Math.cos(facing-person.yaw)>.98);
  const first=person.signal;
  assert(api.interact(state,id));
  tick(30);draw();
  assert.equal(person.state,'talk');assert(person.met);
  tick(1,{firing:true});assert.equal(person.state,'startled');
  tick(300);assert.equal(person.state,'watch');
  near(person,460);tick(18);near(person);tick(1);
  assert(person.signal>0&&person.signal<first,'a returning pilot gets a shorter greeting');
  tick(1,{boost:true});assert.equal(person.state,'startled');
  const crowd=valley.actors,u={...sites[id]};
  for(let i=0;i<135;i++){
    const o=crowd[id],last={x:o.x,y:o.y};
    api.update(crowd,{unit:u,world,dt:1/60});
    assert(distance(o,last)<=32/60+1e-6);
    assert(distance(o,u)<158);
    assert(!world.solidStructure(o.x,o.y,world.elevation(o.x,o.y)+18,8));
  }
  assert(distance(crowd[id],u)>48);
  assert.equal(valley.near(u)?.id,id);
}

// The young scavenger never joins combat. Approaching too fast makes it
// withdraw. Calling brings it back but only the committed story resolves it.
const animal=state.nest;
near(animal,0,84);tick(1);assert.equal(animal.state,'curious');
pilot.vy=-124;tick(110);
assert(['flee','hide'].includes(animal.state));
assert(animal.y<animal.homeY-46&&animal.reach===1);
pilot.vy=0;
assert(api.interact(state,'recorder'));tick(275);draw();
assert.equal(animal.state,'listen');assert(!animal.calm);
assert(Math.hypot(animal.x-animal.homeX,animal.y-animal.homeY)<.5);
const coil=view.actors.nest.body.getObjectByName('Carried microphone / copper coil');
assert(coil.visible);
api.interact(state,'nest');tick(2);
assert(!animal.calm,'previewing a choice keeps the microphone in the nest');
story.stage='shelter';tick(320);draw();
assert(animal.calm&&animal.state==='calm'&&!coil.visible);
tick(2,{firing:true});assert(animal.alert>0);
tick(520);assert.equal(animal.state,'calm');
const restored=api.create(sites);
api.update(restored,{unit:pilot,world,dt:.02,story:{stage:'done',signed:true,told:true}});
assert(restored.nest.calm&&restored.fish.met&&restored.lin.met&&restored.aman.met);

// Old Lin's bench is part of the workshop. It must not spin with his body.
near(state.lin);tick(80);linView.update(pilot,world,state.time,state.lin);
const bench=linView.bench.matrixWorld.clone(),body=linView.person.matrixWorld.clone();
near(state.lin,-72,-52);api.interact(state,'lin');tick(80);
linView.update(pilot,world,state.time,state.lin);
assert.equal(state.lin.state,'talk');
assert(linView.bench.matrixWorld.equals(bench));assert(!linView.person.matrixWorld.equals(body));
assert.equal(linView.worker.position.x,4195);
const before=state.time;
tick(90,{world:{cave:true}});draw();
assert(!view.root.visible&&state.time===before);
tick(1,{active:false});draw();assert(!view.root.visible);
pilot.flight={mode:'hover'};pilot.altitude=115;draw();assert(view.root.visible);
pilot.flight=null;pilot.altitude=0;
tick(1);draw();assert(view.root.visible);

const budget={};
for(const [id,rig] of Object.entries(view.actors)){
  near(state[id]);tick(5);draw();
  const focus=rig.body.getObjectByName(id==='nest'?'Listening':'Gaze');
  draw(100,true);const still=focus.matrixWorld.clone();
  draw(109,true);assert(still.equals(focus.matrixWorld));
  let draws=0,triangles=0;
  rig.body.traverseVisible(o=>{
    if(!o.isMesh||!o.layers.mask)return;
    assert(o.matrixWorld.elements.every(Number.isFinite));
    draws++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;
  });
  budget[id]={draws,triangles};
  assert(draws<=8&&triangles>4500&&triangles<11000);
  near(state[id],870,0);draw(110,true,true);assert(!rig.body.visible);
  draw(111,true,false);assert(rig.body.visible);
}
view.dispose();linView.dispose();
assert.equal(scene.children.length,0);
console.log('PASS: crew patrol, recognition, alarm, nest return, story memory, bench, terrain and culling',budget);
