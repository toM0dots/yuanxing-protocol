
const assert=require('node:assert/strict'),harness=require('./expedition-harness.cjs');
const saved=new Map([['exo-campaign-v1',JSON.stringify({version:1,started:true,beacon:'reply',
  done:['crash','route','lamps','mother','captain','refuge'],routeIndex:4,scanned:['trail:k09:1'],refugeReached:true,checkpoint:{x:5830,y:8040,angle:Math.PI}})]]);
const h=harness(saved),{run,qa}=h,api=run('ExoFireControl'),{lanes}=run('ExoTrainingGround.fire');
const trigger=down=>h.nodes.get('exo-fire')[down?'onpointerdown':'onpointerup']({pointerId:4,clientY:0,preventDefault(){}});
const dialog=()=>h.nodes.get('modal').innerHTML;
run("Exo.startCampaign();Exo.beginTraining('fire')");
assert.match(dialog(),/分段试射|01 号射位/);
run("closeModal();Exo.courseDeploy('drill')");h.settle(3);
const s=qa.fire;
assert(s.battle.drill);
for(let i=0;i<3;i++){
  assert.equal(s.battle.station,i);
  if(i){
    assert(Math.hypot(qa.unit.x-lanes[i].pad.x,qa.unit.y-lanes[i].pad.y)>24);
    assert.equal(api.fire(s,qa.unit,[]),false);
    run("Exo.courseMove()");h.settle(10);
  }
  trigger(true);h.settle(68);trigger(false);
  console.log('Range',i,qa.unit.x,qa.unit.y,s.phase,s.logs.length);
  assert.equal(s.logs.filter(p=>p.lane===i).length,lanes[i].quota);
}
assert.equal(s.phase,'workshop');
assert.equal(s.battle.kills,0);
assert.equal(s.logs.length,8);
assert(api.coverage(s).ready);
assert.match(dialog(),/自动校准/);
run('Exo.courseTrain(1200)');
console.log('MSE',api.loss(s));
assert(api.canInstall(s));
run('Exo.courseInstall()');
assert(!s.battle.drill);
assert.equal(qa.campaign.objective().id,'defense');
trigger(true);
for(let i=0;i<15&&!s.completed;i++)h.settle(15);
trigger(false);
console.log('Gate',s.completed,s.battle.mainKills,api.progress(s).missing,s.logs.length);
assert(s.completed);
if(!api.progress(s).cleared){
  assert.match(dialog(),/出发补测/);
  run("closeModal();Exo.courseDeploy('drill')");h.settle(2);
  for(let i=0;i<4&&!api.progress(s).cleared;i++){
    if(i)run('Exo.courseMove()');
    trigger(true);h.settle(68);trigger(false);
  }
}
assert(api.progress(s).cleared);
assert.equal(qa.campaign.objective().id,'stabilizer');
run('Exo.returnToStory()');h.settle(3);
const bay=run('ExoStoryRoute.bay'),o=run('ExoWorld.navigation(Exo.__qa.unit)').target;
assert.equal(o.x,bay.x);
assert.equal(o.y,bay.y);
assert(qa.unit.y>bay.y);
console.log('PASS: three firing positions, calibration, live gate defense, held-out retest, outbound hoist.');

// Move using the live steering and interaction handlers. The first story beat
// after the fight now happens in front of the depot, before the southern turn.
const north=run('ExoWorld.navigation(Exo.__qa.unit)').route.points;
for(const [i,p] of north.entries())if(i){assert(p.y<=north[i-1].y+1);h.driveTo(p);}
h.settle(8);run('Exo.interact()');h.settle(8);
assert.equal(qa.campaign.objective().id,'depot');
const route=run('ExoWorld.navigation(Exo.__qa.unit)').route.points;
assert(route.every(p=>p.y<=bay.y+25));
for(const p of route.slice(1))h.driveTo(p);
h.settle(12);
assert.equal(qa.campaign.objective().id,'relay');
const south=run('ExoWorld.navigation(Exo.__qa.unit)');
assert(south.ahead.length>1);
assert(!south.ahead.some(p=>p.x>5350&&p.x<6330&&p.y>7980&&p.y<8960),'south route never re-enters fire lanes');
const S=run('ExoStoryRoute'),G=run('ExoTrainingGround');
for(const [i,p] of [S.terminal,...lanes.map(l=>l.pad)].entries()){
  const pitch=i?.46:.32,eyeZ=i?68:120,range=i?420:480;
  for(let d=0;d<range;d+=6)assert(!G.solid(p.x,p.y-d*Math.cos(pitch),G.level+eyeZ+d*Math.sin(pitch),12),'clear camera at station '+i);
}
// A pilot who drove past the lamps must still inspect a physical account.
// No off-site credit and no experience awarded for lamp records they skipped.
const campaign=run('ExoCampaign'),recap=campaign.create({storage:{getItem:()=>JSON.stringify({version:1,started:true,done:['crash','route'],routeIndex:4}),setItem(){}},points:{lamps:S.lamps,mother:S.mother,manifest:S.manifest}});
recap.observe({unit:S.lamps[1]});
assert.equal(recap.objective().point.x,S.lamps[1].x);
assert.equal(recap.award('read-dispatch'),false);
recap.observe({unit:S.mother});
assert.equal(recap.objective().event,'read-dispatch');
assert.equal(recap.award('read-dispatch'),true);
assert.equal(recap.objective().id,'mother');
assert.equal(recap.state.scanned.length,0);
console.log('PASS: northbound installation, gate, south trail, clear camera booms and physical dispatch fallback.');

assert.match(api.report(s,false),/回到接驳坪，继续探索/);
assert(!api.report(s,false).includes('北口吊装台'));
// Even at opposite edges of the allowed circles, distance coverage cannot
// require backtracking. Holding the trigger at each stop works at varied cadences.
const [first,,last]=lanes;
assert(Math.hypot(last.target.x-last.travel-last.pad.x,last.target.y-last.pad.y)
  -Math.hypot(first.target.x-first.pad.x,first.target.y-first.pad.y)-48>=400);
for(let trial=0;trial<12;trial++){
  const f=api.fresh(),pilot={};api.deploy(f,pilot,'drill');
  for(let j=0;j<8;j++){
    const l=lanes[f.battle.station],a=trial+j*.77;
    Object.assign(pilot,{x:l.pad.x+23*Math.cos(a),y:l.pad.y+23*Math.sin(a)});
    for(let k=0;k<13+trial;k++)api.tick(f,pilot,.05);
    assert(api.fire(f,pilot,[]));
  }
  assert(api.coverage(f).ready,'coverage at cadence '+trial);
  assert(api.train(f,1200)&&api.canInstall(f));
  api.deploy(f,pilot,'drill');
  assert.equal(f.battle.station,0);
  assert(api.fire(f,pilot,[]),'repeat practice accepts new shots');
}
console.log('PASS: separate free exploration exit, repeatable lessons and 12 shooting cadences.');
