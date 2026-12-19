const assert=require('node:assert/strict');
const {create,view,choose,objective,journal}=require('../dist/exo-valley-story.js');
const route=['aman','box','nest','shelter','fish','lin'];
const full={knocked:true,lamps:3,repaired:2,captain:true,refuge:true,trained:true,defended:true,relay:true};
const resume=s=>create(JSON.parse(JSON.stringify(s)));

function check(s,c){
  const snapshot=JSON.stringify(s);
  const current=objective(s);
  assert(current.id===null||route.includes(current.id));
  assert(current.title&&current.text);
  assert.equal(typeof journal(s,c),'string');
  for(const id of route){
    const v=view(s,id,c);
    assert(v.speaker&&v.title&&v.text);
    assert(v.choices.length<=2);
    assert.equal(new Set(v.choices.map(o=>o.id)).size,v.choices.length);
    assert(v.choices.every(o=>typeof o.id==='string'&&o.label.length<=18));
    // Old dialog clicks are validated against the actual current actor.
    for(const choice of ['help','inspect','play','knock','wait','quiet','public','mark','sign','ask','captain']){
      if(!v.choices.some(o=>o.id===choice))assert.deepEqual(choose(s,id,choice,c),[]);
    }
  }
  assert.equal(JSON.stringify(s),snapshot,'views, records and stale actions cannot advance');
  assert.deepEqual(resume(s),s);
}

function walk(method,signal,c){
  let s=create();
  const rewards=[];
  const act=(id,choice,context=c)=>{
    check(s,context);
    assert(view(s,id,context).choices.some(o=>o.id===choice),id+' / '+choice);
    const events=choose(s,id,choice,context);
    assert(events.length);
    assert(events.filter(e=>e.type==='line').length<=2);
    for(const e of events){
      assert(['effect','line','reward'].includes(e.type));
      if(e.type==='line')assert(e.speaker&&e.text&&e.text.length<=45);
      if(e.type==='effect')assert(['knock','reply','call','beacon'].includes(e.id));
      if(e.type==='reward')rewards.push(e);
    }
    s=resume(s);
    assert.deepEqual(choose(s,id,choice,context),[],'double activation at '+id);
    return events;
  };
  assert.equal(journal(s,c),'');
  assert.equal(objective(s).id,'aman');
  assert.equal(view(s,'aman',c).text.includes('舱里'),!!c.knocked);
  if(c.knocked)act('aman','ask');
  act('aman','help');
  assert.equal(objective(s).id,'box');
  assert.equal(s.pod,!!c.knocked);
  if(c.knocked)act('box','play');
  act('box','inspect');
  assert.equal(objective(s).id,'nest');
  const found=act('nest',method);
  assert.equal(s.method,method);
  assert.deepEqual(found.filter(e=>e.type==='effect').map(e=>e.id),method==='knock'?['knock','reply']:[]);
  assert.equal(objective(s).id,'shelter');
  assert.equal(rewards.length,0);
  assert.equal(s.signal,null);
  assert.deepEqual(view(s,'shelter',c).choices.map(o=>o.id),['public','quiet']);
  const transmit=act('shelter',signal);
  assert.equal(s.signal,signal);
  assert.equal(s.stage,'done');
  assert.equal(objective(s).id,null);
  assert.equal(transmit.find(e=>e.type==='effect').id,signal==='public'?'beacon':'call');
  assert.match(journal(s,c),signal==='public'?/免费修甲充能/:/四格电/);
  assert.match(view(s,'fish',c).text,method==='knock'?/慢半拍/:/点完名/);
  assert.deepEqual(choose(s,'shelter',signal==='public'?'quiet':'public',c),[]);
  assert.match(view(s,'aman',{repaired:1}).text,/修的路灯/);
  assert.doesNotMatch(view(s,'aman',{}).text,/修的路灯/);
  act('aman','mark');
  act('fish','sign');
  assert.match(view(s,'fish',c).text,/陆寻/);
  assert.doesNotMatch(view(s,'fish',{lamps:1}).text,/围巾|烧水/);
  assert.match(view(s,'fish',{lamps:2}).text,/红围巾/);
  assert.match(view(s,'fish',{lamps:3}).text,/烧水/);
  assert.match(journal(s,c),/名字/);
  assert.deepEqual(choose(s,'lin','captain',{}),[],'no future message spoilers');
  assert.match(view(s,'lin',{trained:true}).text,/火控/);
  assert.match(view(s,'lin',{defended:true}).text,/接驳口/);
  assert.match(view(s,'lin',full).text,/南线/);
  act('lin','captain',full);
  assert.match(view(s,'lin',full).text,/陆寻.*沈砚/);
  assert.match(journal(s,full),/沈砚/);
  assert.equal(rewards.length,1);
  assert.equal(rewards[0].id,signal);
  assert(rewards[0].title);
  check(s,full);
}

for(const method of ['knock','wait']){
  for(const signal of ['public','quiet']){
    walk(method,signal,{});
    walk(method,signal,full);
  }
}
assert.deepEqual(create({version:99,signal:'quiet'}),create());
assert.deepEqual(create({version:1,stage:'__proto__',signal:'quiet',method:'knock'}),create());
assert.equal(create({version:1,stage:'done',signal:'public'}).stage,'nest');
assert.equal(create({version:1,stage:'done',method:'wait'}).stage,'shelter');
assert.equal(create({version:1,stage:'nest',signal:'public'}).signal,null);
console.log('PASS: 8 optional valley runs, knock/listen and two lasting signal modes, one reward, callbacks, no spoilers or stale action rewards, save/restore.');
