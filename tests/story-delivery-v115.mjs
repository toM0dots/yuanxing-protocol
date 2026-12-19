// Exercise the field and the paused conversation through the same camera,
// actor and prop adapters used by the live renderer. No GPU or debug teleports.
import assert from 'node:assert/strict';
import harness from './expedition-harness.cjs';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {createValleyScenery} from '../dist/exo-valley-scenery.mjs';
import {createValleyActors} from '../dist/exo-valley-render.mjs';

const key=(h,k)=>{
  const e={key:k,preventDefault(){}};
  h.events.keydown(e);h.events.keyup(e);
};
const dialog=h=>h.nodes.get('modal');
const h=harness(new Map(),null,{liveScene:true});
const {run,qa}=h;
const v=run('ExoValley'),world=run('ExoWorld');
const scene=new T.Scene(),camera=new T.PerspectiveCamera();
const crew=createValleyActors(scene,world),props=createValleyScenery(scene,world,v.points);
const frames=new Set();
let last;
run('window').ExoPremium={
  ready:true,fail(error){throw error;},
  render(o,api){
    assert.equal(o.valley,v,'scene forwards the valley to the renderer');
    const {eye,target}=api.view(o.c,o.w,o.h);
    assert([...eye,...target].every(Number.isFinite));
    last=o.c.storyFrame||'field';
    if(!frames.has(last)){
      frames.add(last);
      camera.position.set(...eye);camera.lookAt(...target);
      props.update(o,camera,false);
      crew.update(o.valley.actors,o.unit,o.now/1000,!!o.reduced,false);
      scene.updateMatrixWorld(true);
      scene.traverseVisible(obj=>assert(obj.matrixWorld.elements.every(Number.isFinite)));
    }
    return true;
  }
};
run('Exo.valleyVisit()');h.settle();
assert(frames.has('field'));
const walk={key:'w',preventDefault(){}};
h.events.keydown(walk);
for(let i=0;i<43&&run('Exo.interaction()?.kind')!=='valley';i++)h.frame();
h.events.keyup(walk);h.settle(6);
for(const id of ['aman','box','nest','shelter','fish']){
  if(id!=='aman')h.driveTo({x:v.points[id].x+45,y:v.points[id].y+43});
  assert.equal(run('Exo.interaction()?.id'),id);
  key(h,'e');h.settle(3);
  assert.equal(v.dialogue,id);assert.equal(last,id);
  const frozen=[qa.unit.x,qa.unit.y,qa.unit.energy,qa.camera.yaw,qa.camera.distance];
  h.settle(7);
  assert.deepEqual([qa.unit.x,qa.unit.y,qa.unit.energy,qa.camera.yaw,qa.camera.distance],frozen);
  if(id==='aman'||id==='box'){
    key(h,'2');h.settle(3);
    assert(dialog(h).open);
    assert.match(dialog(h).innerHTML,id==='aman'?/铁皮/:/再等一声/);
  }
  if(id==='nest'){
    key(h,'1');h.frame(120);key(h,'1');
    assert.equal(v.story.stage,'nest','a double click is one knock');
    h.frame(460);
  }
  key(h,'1');h.settle(3);
  assert.equal(dialog(h).open,false);assert.equal(last,id,'show the immediate consequence');
  if(id==='nest')assert.equal(run('ExoFieldStory.current?.speaker'),'小鱼');
}
assert(v.story.signed);assert.equal(v.story.signal,'public');
assert.equal(run('ExoFieldStory.current?.scene'),'roll');
key(h,'Enter');h.settle(2);
assert.match(run('ExoFieldStory.current.text'),/下一个人/);
key(h,'n');assert.match(dialog(h).innerHTML,/story-name/);
const resumed=harness(h.saved);
resumed.run('Exo.valleyVisit()');resumed.settle();
key(resumed,'n');
assert.match(dialog(resumed).innerHTML,/给下一个人/);
resumed.run("Exo.recallLine(ExoFieldStory.transcript.findIndex(row=>row.text.includes('大陆的陆')))");
resumed.settle(3);
assert.equal(resumed.run('ExoFieldStory.current?.scene'),'roll','the register should return with its line');

// The intercom is reachable before all three lines in the photograph have
// played. The new scene must wait, and opening the pocket must stop the clock.
const save=new Map([['exo-campaign-v1',JSON.stringify({version:1,started:true,done:['crash','route','lamps'],checkpoint:{x:3680,y:5400,angle:0}})]]);
const p=harness(save),radio=p.run('ExoFieldStory');
p.run('Exo.resume()');p.settle();
assert.equal(p.qa.campaign.objective().id,'mother');
p.run("Exo.storyMemory('captain')");assert(!dialog(p).open);
key(p,'e');p.settle(2);
assert.equal(radio.current?.scene,'mother');
p.run("Exo.storyMemory('mother')");
assert.match(dialog(p).innerHTML,/日历纸/);
assert.doesNotMatch(dialog(p).innerHTML,/沈砚/);
p.frame(20000);p.run('closeModal()');p.settle(2);
p.driveTo({x:4340,y:5550});
key(p,'e');p.settle(2);
assert.equal(p.qa.campaign.objective().id,'refuge');
assert.equal(radio.current?.scene,'mother');
for(let i=0;i<6&&radio.current;i++){key(p,'Enter');p.settle(2);}
const spoken=radio.transcript.map(x=>x.text);
assert.deepEqual([...spoken].slice(-6),[...radio.scene('mother'),...radio.scene('captain')].map(x=>x[1]));
key(p,'n');assert.match(dialog(p).innerHTML,/舱门合上以前/);
console.log('PASS: live scene handoff, five conversation shots, timed replies, ledger reload and a quick photo-to-intercom approach.');
