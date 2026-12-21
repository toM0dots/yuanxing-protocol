/* Play the gunner's route with actual joystick, cycle and trigger input.
   Start at the firing station. No fabricated rows, enemies or results. */
const assert=require('node:assert/strict'),harness=require('./expedition-harness.cjs');
const done=['crash','route','lamps','mother','captain','refuge'];
const checkpoint={x:5830,y:8110,angle:Math.PI};
const saved=new Map([['exo-campaign-v1',JSON.stringify({version:1,started:true,beacon:'reply',
  done,routeIndex:4,scanned:['trail:k09:1'],refugeReached:true,checkpoint})]]);
const h=harness(saved),{run,qa}=h,api=run('ExoFireControl');
function trigger(pressed){
  h.nodes.get('exo-fire')[pressed?'onpointerdown':'onpointerup']({pointerId:78,clientY:0,preventDefault(){}});
}
function cycleTo(id){
  for(let i=0;i<7&&qa.fire.battle.target!==id;i++)run('Exo.courseCycle()');
  assert.equal(qa.fire.battle.target,id);
}
const dialog=()=>h.nodes.get('modal').innerHTML;
run('Exo.startCampaign();Exo.courseDeploy()');h.settle(2);
trigger(true);h.settle(25);
h.driveTo(checkpoint);cycleTo(2);h.settle(30);trigger(false);
assert(api.coverage(qa.fire).ready,'reach all training bands using the controls');
const train=qa.fire.logs.length;
run('Exo.courseWorkshop();Exo.courseTrain(5000);Exo.courseInstall()');
assert.equal(qa.campaign.objective().id,'defense','install updates the mission immediately');
h.settle(10);trigger(true);
for(let i=0;i<15&&!qa.fire.completed;i++)h.settle(15);
trigger(false);
assert.equal(qa.fire.battle.mainKills,3);
assert.equal(qa.campaign.objective().id,'defense');
assert.equal(api.validation(qa.fire).far,0);
assert.match(dialog(),/出发补测/);
assert(!qa.journey.state.earned.includes('lesson:1'));
const fired=qa.fire.logs.length;
run('closeModal();Exo.courseDeploy()');h.settle(4);
h.driveTo(checkpoint);cycleTo(2);trigger(true);h.settle(8);trigger(false);
assert.equal(qa.fire.logs.length,fired+1);
assert.equal(qa.campaign.objective().id,'stabilizer');
assert.equal(qa.fire.phase,'won');
assert.equal(qa.journey.state.earned.includes('lesson:1'),true);
assert.match(dialog(),/回维修间找老林/);
run('Exo.returnToStory()');h.settle(6);
assert.equal(run('ExoWorld.navigation(Exo.__qa.unit).target.name'),'K–09 · 稳定架');
const radio=run('ExoFieldStory');
for(const [,line] of radio.scene('defense')){
  assert.equal(radio.current.text,line,'play the rescue instead of stale workshop advice');
  run('Exo.nextLine()');h.settle(3);
}
assert.equal(radio.current.speaker,'周师傅 · 门内');
for(const [,line] of radio.scene('model'))assert(radio.transcript.some(row=>row.text===line));
console.log('PASS: '+train+' training shots, '+(fired-train)+' at the gate, one far retest, protected rescue dialogue and direct return route.');
