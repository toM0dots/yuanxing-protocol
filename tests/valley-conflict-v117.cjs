// Read both sides of the decision without committing it. Then resume the
// same save twice and check what each person remembers about the two routes.
const assert=require('node:assert/strict');
const {create,view,choose,journal,objective}=require('../dist/exo-valley-story.js');
const lines=events=>events.filter(e=>e.type==='line').map(e=>e.text).join(' ');
const resume=s=>create(JSON.parse(JSON.stringify(s)));
let runs=0;
for(const played of [false,true])
for(const method of ['knock','wait']){
  const s=create();
  choose(s,'aman','help');
  assert.doesNotMatch(view(s,'box').text,/舱里|我叫阿满/);
  if(played){
    assert.match(lines(choose(s,'box','play')),/手冻僵.*再等一声/);
    assert.match(view(resume(s),'box').text,/我叫阿满/);
  }
  choose(s,'box','inspect');
  assert.equal(journal(s).includes('我叫阿满'),played);
  assert.match(view(s,'nest').text,/细叫/);
  const heard=lines(choose(s,'nest',method));
  assert.match(heard,/小兽在叫/);
  assert.match(heard,method==='wait'?/铜丝盘进窝里/:/歪头听/);

  const before=resume(s);
  assert.match(view(s,'aman').text,/静频.*大兽.*窝/);
  assert.match(view(s,'fish').text,/公频.*没电/);
  assert.match(view(s,'shelter').text,/公频.*九盏灯.*阿满.*静频.*声饵.*只能.*一次/);
  assert.match(journal(s),/引路.*窝边/);
  assert.equal(objective(s).id,'shelter');
  assert.deepEqual(s,before);
  for(const signal of ['public','quiet']){
    const fork=resume(before),open=signal==='public';
    const splice=choose(fork,'shelter',signal);
    assert.match(lines(splice),open?/九.*窝边/:/琥珀灯.*两下/);
    const saved=resume(fork);
    assert.match(view(saved,'nest').text,open?/灯亮/:/声饵/);
    assert.match(view(saved,'fish').text,open?/九盏灯.*见到你/:/两下.*见到你/);
    assert.equal(lines(choose(saved,'fish','sign')).includes('阿满'),played);
    assert.match(lines(choose(saved,'aman','mark')),/敲两下/);
    assert.doesNotMatch(journal(saved),/沈砚/);
    const delivery=choose(saved,'lin','captain',{captain:true});
    assert.match(lines(delivery),open?/九盏灯.*门槛/:/只闪两下.*门口/);
    assert.match(journal(resume(saved)),/名字.*一行.*扳手.*沈砚/);
    runs++;
  }
}
console.log('PASS: '+runs+' valley outcomes, optional testimony, confirmed voices and remembered choices.');
