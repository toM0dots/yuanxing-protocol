const assert=require('node:assert/strict');
const E=require('../dist/exo-east.js'),harness=require('./expedition-harness.cjs');
for(let seed=1;seed<=24;seed++){
  for(const task of ['air','orbit']){
    const clerk=E.clerk(task);clerk.rehearse(seed);
    assert.deepEqual([0,1,2,3].map(clerk.pick),task==='air'?[0,1,2,4]:[0,2,1,4]);
  }
  const c=E.camera(seed),labels=c.refs.map(f=>f.kind),before=E.validate(c,labels,false),after=E.validate(c,labels,true);
  assert.ok(before.correct<8);
  assert.equal(after.correct,10);assert.deepEqual(after.predictions,c.live.map(f=>f.kind));
  assert.equal(E.validate(c,labels.map(a=>1-a),true).correct,0);
  for(const block of [-1,3,31]){
    const s=E.fresh(seed);s.block=block;s.bonus=15;E.train(s);
    const q=[...s.q],r=E.evaluate(s);assert.ok(r.ok);assert.ok(r.path.length<=17);
    assert.ok(!r.path.includes(block));assert.deepEqual(s.q,q);
    for(let i=1;i<r.path.length;i++)assert.ok(E.moves(r.path[i-1],block).includes(r.path[i]));
  }
}
const bad=E.fresh(39);bad.q.length=100;assert.equal(E.restore(JSON.stringify(bad)),null);
const u=E.fresh(15);u.bonus=30;assert.equal(E.update(u,15,false,1).reward,29);assert.equal(E.update(u,15,true,1).reward,-1);
function play(practice){
 const saved=new Map([['exo-survey-v1',JSON.stringify({version:1,calibrated:practice?[0,1,2,3,4]:[0,1,2,3,4,5]})],['exo-field-story-v1',JSON.stringify({relayComplete:true})]]);
 const key=E.key+(practice?'-practice':'');saved.set(key,JSON.stringify(E.fresh(19)));
 let h=harness(saved);
 const state=()=>JSON.parse(saved.get(key)),act=id=>h.run("Exo.eastAct('"+id+"')"),open=()=>h.run('Exo.eastOpen()');
 assert.equal(h.run("ExoFieldStory.objective().action==='east'"),!practice);
 open();const c=E.camera(19);
 act('axis0');act('axis1');c.refs.forEach(f=>act('label'+f.kind));
 act('test');assert.equal(state().verified,false);act('aug');act('test');assert.equal(state().verified,true);
 act('grab'+c.live.findIndex(f=>f.kind===1));assert.equal(state().stage,0);
 act('grab'+c.live.findIndex(f=>f.kind===0));assert.equal(state().stage,1);
 act('step1');assert.notEqual(state().q[57],0);
 act('bonus15');act('train');act('run');act('deploy');assert.notEqual(state().block,-1);assert.ok(state().first.includes(state().block));
 act('deploy');assert.equal(state().stage,1);h=harness(saved);open();act('train');act('run');act('deploy');
 assert.equal(state().stage,2);assert.ok(!state().second.includes(state().block));
 act('air');assert.equal(state().stage,2);
 for(const [round,code] of ['010','101'].entries()){
   code.split('').forEach(k=>act(k==='1'?'long':'short'));act('send');
   const i=E.returns(19,round,code).indexOf(code);
   act('channel'+i);assert.equal(state().round,round);
   act('channel'+(1-i));assert.equal(state().round,round+1);
 }
 const outcome=practice?'air':'orbit';act(outcome);act('work3');act('sign');assert.equal(state().choice,'');
 act('rehearse');for(let i=0;i<4;i++)act('auto');assert.equal(state().choice,'');
 act('sign');assert.equal(state().choice,outcome);assert.ok(E.restore(saved.get(key)));
 assert.match(h.nodes.get('east-console').innerHTML,/身份待核/);
 if(practice){assert.ok(!saved.has(E.key));assert.ok(!saved.get('exo-expedition-v1')?.includes('lesson:5'));}
 else{
   assert.ok(saved.get('exo-expedition-v1').includes('lesson:5'));assert.notEqual(h.run('ExoFieldStory.objective().action'),'east');
   act('preview');act('again');act('reset');assert.equal(state().choice,outcome);
 }
}
play(true);play(false);
console.log('East shaft: 24 camera sets, 72 route tests, both endings, restore and practice isolation passed.');
