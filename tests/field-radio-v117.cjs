const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../dist/exo-field-story.js'),'utf8');
const key='exo-field-story-v1';
const saved=new Map([[key,JSON.stringify({heard:['escaped'],relayBattery:true})]]);
const reload=()=>vm.runInNewContext(source+'\nExoFieldStory',{
  localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}
});
const radio=reload();
const options={source:'world',essential:true,once:'captain'};
assert(radio.say('captain'));
assert(radio.cue('老林','门开着呢。',options),'a field callback may share a name with a scene');
assert(!radio.cue('老林','改过的台词。',{...options,replace:true}));
assert(!radio.cue('老林','门开着呢。',{...options,once:'later'}));
assert(!radio.state.heard.includes('cue:later'),'duplicate text must not consume the new key');
assert.equal(radio.transcript.length,0,'a repeated callback must not clear the exchange');
assert.equal(JSON.parse(saved.get(key)).pending.length,4);

// Quit before the first caption. Both the recording and the optional reply
// should be readable in the journal, in story order, without a second trigger.
const restored=reload();
assert(restored.state.relayBattery);
assert(!restored.say('escaped'));
assert(!restored.say('captain'));
assert(!restored.cue('老林','改过的台词。',options));
assert.deepEqual(Array.from(restored.transcript,r=>r.text),[
  ...Array.from(restored.scene('captain'),r=>r[1]),'门开着呢。'
]);
assert(restored.cue('阿满','听见了。',{...options,once:'later'}));
assert.equal(reload().transcript.length,5);
assert(!restored.cue('阿满','无效的记录。',{...options,once:' '.repeat(2)}));
assert(!restored.cue('阿满','无效的记录。',{...options,once:'x'.repeat(76)}));

// A player can finish all the live tests before combat ever yields the
// radio. Try both unheard dialogue and a half-finished conversation.
const harness=require('./expedition-harness.cjs');
for(const mode of ['queued','started','review']){
  const store=new Map(),h=harness(store),r=h.run('ExoFieldStory');
  h.run('document.getElementById("app").innerHTML=\'<section id="exo-field"></section>\'');
  let t=0;
  const frame=(combat=false)=>{r.update(0,{combat,now:t+=100});return r.current;};
  assert(r.say('model'));
  if(mode!=='queued')assert.equal(frame().scene,'model');
  if(mode==='review'){
    assert(r.replay(0));
    assert.equal(frame().source,'replay');
  }
  assert.equal(frame(true),null);
  assert(r.say('defense'));
  assert(!r.archiveScene('unknown'));
  assert(r.archiveScene('model'));
  assert(!r.archiveScene('model'));
  assert(!r.say('model'));
  const text=id=>Array.from(r.scene(id),row=>row[1]);
  assert.deepEqual(Array.from(r.transcript,row=>row.text),text('model'));
  assert.deepEqual(JSON.parse(store.get(key)).pending.map(row=>row.text),text('defense'));
  if(mode==='review'){
    assert.equal(frame().source,'replay');
    assert(r.advance());
  }
  assert.equal(frame().scene,'defense');
  const resumed=harness(store).run('ExoFieldStory');
  assert.deepEqual(Array.from(resumed.transcript,row=>row.text),[...text('model'),...text('defense')]);
  assert(!resumed.archiveScene('model'));
}
console.log('PASS: one-time field replies, interrupted saves, post-combat training archive and manual replay.');
