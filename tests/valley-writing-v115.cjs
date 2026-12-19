// Read the chapter as a player would, including optional inquiries and
// visits before a handoff. No browser, campaign storage or quest mutations.
const assert=require('node:assert/strict');
const {create,view,choose,objective,journal}=require('../dist/exo-valley-story.js');
const actors=['aman','box','nest','shelter','fish','lin'];
const speakers=['阿满','小鱼','老林','陆寻','AEGIS','旧值班带'];
const reload=s=>create(JSON.parse(JSON.stringify(s)));
const read=(s,id,c={})=>view(s,id,c).text;
const spoken=events=>events.filter(e=>e.type==='line').map(e=>e.text).join('\n');
let runs=0,finished;

for(const knocked of [true,false])
for(const ask of [true,false])
for(const play of [true,false])
for(const method of ['knock','wait'])
for(const route of ['public','quiet']){
  const c={knocked,trail:[]};
  let s=create();
  const script=[];
  function scene(id){
    const info=view(s,id,c);
    assert(speakers.includes(info.speaker),info.speaker);
    assert(info.text.length>0&&info.text.length<=45,info.text);
    assert(!/undefined|null/.test(info.text));
    assert(info.choices.every(choice=>choice.label.length<=18));
    return info;
  }
  function press(id,action){
    const before=scene(id);
    assert(before.choices.some(o=>o.id===action),id+'/'+action);
    const events=choose(s,id,action,c);
    const lines=events.filter(e=>e.type==='line');
    script.push(...lines.map(e=>e.text));
    assert(lines.length>=1&&lines.length<=2,action);
    for(const line of lines){
      assert(speakers.includes(line.speaker));
      assert(line.text.length>0&&line.text.length<=45,line.text);
    }
    const saved=reload(s);
    assert.deepEqual(saved,s);
    s=saved;
    assert.deepEqual(choose(s,id,action,c),[]);
    if(action==='ask'||action==='play'){
      const after=scene(id);
      assert.equal(after.choices.length,1);
      assert.notEqual(after.text,lines[0].text,'reply and follow-up should not repeat');
      assert.notEqual(before.text,after.text);
    }
    return events;
  }
  // Meeting the operator first must never assign the player a call sign.
  for(const id of actors.slice(1).reverse()){
    const info=scene(id);
    assert.equal(info.choices.length,0);
    assert.doesNotMatch(info.text,/陆寻|回敲|点完名|沈砚/);
  }
  assert.equal(journal(s,c),'');
  assert.match(scene('aman').text,/拾音头/);
  if(ask)press('aman','ask');
  const first=press('aman','help').find(e=>e.type==='line');
  assert.match(first.text,/点完?名.*空一行/);
  assert.equal(s.pod,knocked);
  const opening=script.join('');
  assert.match(opening,/点完?名.*空一行/);
  assert.match(opening,/记录器/);
  if(knocked)assert.match(opening,/扳手.*慢了半拍/);
  else assert.doesNotMatch(opening,/舱里|我先敲|听见你回敲/);
  assert.match(scene('box').text,/回声.*半拍/);
  if(play)assert.match(spoken(press('box','play')),/再等一声/);
  const evidence=spoken(press('box','inspect'));
  assert.match(evidence,/充电线.*备用电池/);
  assert.match(evidence,/橙[光灯]/);
  assert.match(scene('nest').text,/短波/);
  assert.match(read(s,'shelter'),/窝/);
  const approach=press('nest',method);
  const beats=approach.filter(e=>e.type==='effect').map(e=>e.id);
  assert.deepEqual(beats,method==='wait'?[]:['knock','reply']);
  assert.deepEqual(approach.filter(e=>e.type==='line').map(e=>e.speaker),['小鱼','陆寻']);
  if(method==='wait'){
    assert.match(spoken(approach),/没出声/);
    assert.doesNotMatch(read(s,'fish'),/你敲|听到你|我听见你/);
  }else assert.match(spoken(approach),/半拍/);
  const ports=scene('shelter');
  assert.match(ports.text,/只.*一次/);
  assert.match(ports.choices[0].label,/免费.*充电/);
  assert.match(ports.choices[1].label,/8.*4/);
  const result=press('shelter',route);
  assert.deepEqual(result.filter(e=>e.type==='reward').map(e=>e.id),[route]);
  assert.equal(result.filter(e=>e.type==='line').length,1);
  assert.match(spoken(result),/天线.*名字/);
  assert.match(objective(s).text,route==='public'?/装甲.*能量/:/8.*4/);
  assert.match(scene('fish').text,method==='wait'?/点完名/:/慢半拍/);
  const sign=spoken(press('fish','sign'));
  assert.match(sign,/陆寻.*寻人/);
  assert.match(sign,/下一.*行/);
  assert.match(sign,/再等一声/);
  assert.match(journal(s,c),/名字/);
  assert.match(scene('fish').text,/陆寻/);
  const mark=spoken(press('aman','mark'));
  assert.equal(mark.includes('舱里'),knocked);
  assert.doesNotMatch(read(s,'lin'),/沈砚/);
  assert.deepEqual(choose(s,'lin','captain',c),[]);
  c.captain=true;
  assert.match(spoken(press('lin','captain')),/如果下面还有人，把他们带回有光的地方/);
  assert.match(scene('lin').text,/陆寻.*沈砚/);
  finished=s;runs++;
}

// A set of records is evidence, not the first N lamps on the authored route.
// The third note never says who made it back or who collected the scarf.
const names=['trail:k09:1','trail:k09:2','trail:k09:3'];
for(let mask=0;mask<8;mask++){
  const trail=names.filter((_,i)=>mask&(1<<i)).reverse();
  const text=read(finished,'fish',{trail,lamps:3});
  assert.equal(text.includes('烧水'),!!(mask&4));
  assert.equal(text.includes('红围巾'),!(mask&4)&&!!(mask&2));
  assert.equal(text.includes('折叠床'),mask===1);
  if(mask&4)assert.match(text,/没写/);
}
assert.doesNotMatch(read(finished,'fish',{trail:['trail:k09:complete'],lamps:3}),/烧水|红围巾|折叠床/);
assert.match(read(finished,'fish',{lamps:2}),/红围巾/);
assert.match(read(finished,'fish',{lamps:3}),/烧水/);
console.log('PASS: '+runs+' valley readings, 8 lamp subsets, short outcomes, shortwave continuity, roster payoff and spoiler guards.');
