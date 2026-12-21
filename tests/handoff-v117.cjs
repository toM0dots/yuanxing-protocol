const assert=require('node:assert/strict'),harness=require('./expedition-harness.cjs');
const done=['crash','route','lamps','mother','captain','refuge','model','defense'];
function cleared(beacon){
  const c={version:1,started:true,done,beacon,routeIndex:4,scanned:['trail:k09:1'],refugeReached:true,checkpoint:{x:4284,y:6406,angle:0}};
  const saves=new Map([['exo-campaign-v1',JSON.stringify(c)]]);
  const h=harness(saves);
  // Simulate refreshing on the report before movement resumes.
  h.run('ExoFieldStory.say("defense")');return saves;
}
function boot(saved){
  const h=harness(saved);h.run('Exo.resume()');h.settle(8);return h;
}
for(const choice of ['reply','single']){
  const saved=cleared(choice),h=boot(saved);
  const label=choice==='reply'?'周师傅 · 门内':'接驳口 · 门内';
  assert.equal(h.run('ExoFieldStory.current?.speaker'),label);
  assert.equal(h.qa.campaign.objective().id,'stabilizer');
  const re=boot(saved);
  assert.equal(re.run('ExoFieldStory.current'),null);
  assert.equal(re.run('ExoFieldStory.transcript').filter(line=>line.speaker===label).length,1);
  assert.match(re.qa.campaign.panel(),choice==='reply'?/周师傅进来了/:/第二声敲门/);
}
const h=boot(cleared(''));
assert.equal(h.run('ExoFieldStory.current'),null,'no invented answer for a pre-choice save');
h.run('Exo.interact()');
assert.equal(h.qa.campaign.objective().id,'depot','the depot is the immediate objective');
h.settle(8);
assert.equal(h.run('ExoWorld.navigation(Exo.__qa.unit).target.name'),'K–09 东侧备件库');
for(let i=0;i<5;i++){h.run('Exo.nextLine()');h.settle(4);}
assert(!h.run('ExoFieldStory.state.heard.includes("south")'));
assert(h.run('ExoFieldStory.transcript.some(row=>row.text.includes("东侧备件库"))'));
Object.assign(h.qa.unit,{x:5980,y:7460,vx:0,vy:0});h.settle(11);
assert.equal(h.qa.campaign.objective().id,'relay');
assert(h.run('ExoFieldStory.state.heard.includes("south")'));
assert.match(h.run('ExoFieldStory.current?.text'),/旧桥/);
console.log('PASS: both gate answers after refreshing on victory, no duplicate responses, legacy saves and depot before southern relay.');
