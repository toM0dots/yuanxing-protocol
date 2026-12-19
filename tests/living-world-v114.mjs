import assert from 'node:assert/strict';
import harness from './expedition-harness.cjs';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {createValleyScenery} from '../dist/exo-valley-scenery.mjs';

function press(h,key){
  const event={key,repeat:false,target:null,preventDefault(){}};
  h.events.keydown(event);h.events.keyup(event);
}

for(const signal of ['public','quiet']){
  const h=harness(),{run,qa,nodes}=h;
  const paused=signal==='public';
  if(paused){
    run('Exo.resume(); Exo.openingAct()');h.settle(6);run('Exo.intro()');
  }
  const before=JSON.stringify(qa.campaign.state);
  run('Exo.valleyVisit()');h.settle(7);
  const v=run('ExoValley'),W=run('ExoWorld');
  assert(v.active);assert.match(nodes.get('v-thread').textContent,/阿满/);
  assert(!nodes.get('campaign-hud'));
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),env=createValleyScenery(scene,W,v.points);
  const paint=(reduced=false)=>env.update({unit:qa.unit,combat:qa.combat,valley:v,now:5000,reduced},camera,reduced);
  assert(paint()>.6);
  assert(!env.lamps.visible);assert(env.group[1].part.rotation.x> -1);
  env.root.traverse(obj=>{
    if(obj.geometry)assert(obj.geometry.attributes.position.array.every(Number.isFinite),obj.name);
  });
  const route={aman:'help',box:'inspect',nest:paused?'knock':'wait',shelter:signal,fish:'sign'};
  for(const [id,choice] of Object.entries(route)){
    const p=v.points[id];assert.equal(v.next,p);
    h.driveTo({x:p.x+45,y:p.y+43});
    const interaction=run('Exo.interaction()');
    assert.equal(interaction.kind,'valley');assert.equal(interaction.id,id);
    press(h,'e');
    assert(nodes.get('modal').open);assert(nodes.get('modal').innerHTML.includes('data-person="'+id+'"'));
    const previous=v.story.stage;
    run(`Exo.valleyChoice('${id}','mistake')`);assert.equal(previous,v.story.stage);
    run(`Exo.valleyChoice('${id}','${choice}')`);
    assert(!nodes.get('modal').open);
    paint();assert.equal(env.ping.position.x,p.x);
    if(id==='box')assert(env.group[1].part.rotation.x<-1);
    if(id==='nest')assert(!env.group[2].part.visible);
    if(id==='shelter'){
      assert.equal(env.lamps.visible,paused);assert.equal(v.story.signal,signal);
      const b={down:0,hp:45},pilot={...qa.unit,energy:35};
      v.tick({unit:pilot,combat:b,dt:.5,enabled:true});
      assert.equal(b.hp,paused?54:45);assert.equal(pilot.energy,paused?49:35);
    }
  }
  assert(v.story.signed);
  assert.equal(JSON.stringify(qa.campaign.state),before);
  assert.equal(harness(h.saved).run('ExoValley.story.signal'),signal);
  assert.equal(paint(true),0);
  const mast={x:2447,y:8162,vx:20,vy:-20};
  v.collide(mast,{x:mast.x-12,y:mast.y});
  assert(mast.x<=2422&&mast.vx===0);
  Object.assign(qa.unit,{x:690,y:1130,vx:0,vy:0,angle:Math.PI/4,energy:100});
  Object.assign(qa.camera,{x:690,y:1130,yaw:-Math.PI/4});
  h.settle(2);
  const energy=qa.unit.energy;
  press(h,'l');
  assert(qa.combat.lurePoint,'nearby creatures follow the sound');
  assert.equal(energy-qa.unit.energy,paused?8:4);
  paint();assert.equal(env.ping.position.x,qa.combat.lurePoint.x);
  env.dispose();assert(!env.root.parent);
  if(paused)run('Exo.campaign();Exo.trackCampaign()');
  else run('Exo.intro();Exo.resume()');
  h.frame();
  assert.equal(run('Exo.playtestSnapshot().opening'),paused?'listen':'power');
  assert(!qa.campaign.state.done.includes('crash'));
  assert.equal(qa.unit.x,run('ExoTrainingGround.campaign.start.x'));
}
console.log('PASS: both routes via live movement, E and L, field props, repairs, audio lure, saves and cockpit return.');
