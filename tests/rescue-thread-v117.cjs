const assert=require('node:assert/strict');
const harness=require('./expedition-harness.cjs');
const radioKey='exo-field-story-v1';
const story={version:1,stage:'done',method:'wait',signal:'public',signed:true};
const beats=['crash','route','lamps','mother','captain','refuge','model','defense','stabilizer'];
const queued=h=>JSON.parse(h.saved.get(radioKey)||'{}').pending||[];

// Enter on the second trail object with a v116 save. Waiting without
// reading it does nothing. The field scene stays ahead of the callback.
{
 const h=harness(new Map([
  ['exo-campaign-v1',JSON.stringify({version:1,started:true,done:beats.slice(0,2),checkpoint:{x:2815,y:6210,angle:0}})],
  ['exo-valley-v1',JSON.stringify(story)]
 ]));
 h.run('Exo.resume()');h.settle(18);
 assert.equal(h.run('ExoRescueThread.charging'),null);
 h.run('Exo.interact()');h.settle(18);
 assert.equal(h.run('ExoRescueThread.charging.id'),'trail:k09:2');
 assert.equal(h.run('ExoFieldStory.current.source'),'field');
 assert.match(queued(h).at(-1).text,/换电池.*修甲/);
 assert.deepEqual([...h.qa.journey.trailEarned],['trail:k09:2']);
 assert.equal(h.qa.campaign.objective().id,'mother');
 const resumed=harness(h.saved);
 resumed.run('Exo.resume()');resumed.settle(20);
 assert.equal(resumed.run("ExoFieldStory.transcript.filter(l=>l.text.includes('公频通到')).length"),1);
 assert.equal(resumed.run('ExoFieldStory.current'),null);
 resumed.run("ExoFieldStory.remember('陆寻','听见了。')");
 assert(!queued(resumed).some(l=>l.text.includes('公频通到')));
}

function setup(beacon,history={},done=1){
 const h=harness(),thread=h.run('ExoRescueThread'),radio=h.run('ExoFieldStory');
 h.run('document.getElementById("app").innerHTML=\'<section id="exo-field"></section>\'');
 const world=h.run('ExoWorld'),taps=[];
 h.run('ExoAmbience').knock=remote=>taps.push(remote);
 const ctx={campaign:{state:{started:true,done:beats.slice(0,done),beacon}},valley:{story:history},radio,
   unit:{x:2815,y:6210,vx:0,vy:0,energy:20},combat:{hp:50},journey:{trailEarned:[]},enabled:true,dt:.05};
 let now=0;
 function tick(n=2,flags={}){while(n-->0)thread.update({...ctx,...flags});}
 function reach(id){ctx.campaign.state={...ctx.campaign.state,done:beats.slice(0,beats.indexOf(id)+1)};tick();}
 function show(){radio.update(0,{unit:ctx.unit,world,now:now+=50});return radio.current;}
 tick();
 return {h,ctx,tick,reach,thread,radio,show,taps};
}
for(const signal of ['public','quiet']){
 const {ctx,h,thread,tick}=setup('reply',{...story,signal});
 const lamp=h.run('ExoLampRepair.spares()[1]'),service=h.run('ExoLampRepair');
 let charge=0;
 service.level=l=>l.id===lamp.id?charge:1;
 ctx.journey.trailEarned=[lamp.id];tick(20);
 assert.equal(thread.charging,null,'dark lamp');
 charge=.55;
 ctx.unit.vx=120;tick(20);ctx.unit.vx=0;
 tick(20,{enabled:false});tick(20,{threat:true});
 assert.equal(ctx.combat.hp,50);assert.equal(ctx.unit.energy,20);
 tick(20);assert.equal(thread.charging.id,lamp.id);
 const value=()=>signal==='public'?ctx.combat.hp:ctx.unit.energy;
 const start=value();tick(10);const mid=value();charge=1;tick(10);
 assert(mid>start&&value()-mid>mid-start,'dimmer light provides slower service');
 assert.equal(signal==='public'?ctx.unit.energy:ctx.combat.hp,signal==='public'?20:50);
 tick(400);assert.equal(value(),100);
 charge=0;tick();assert.equal(thread.charging,null);
 assert.equal(queued(h).length,1);
}

{
 const {h,radio,reach,ctx,tick,show,taps}=setup('reply',story);
 reach('route');reach('lamps');reach('mother');reach('captain');reach('refuge');
 assert.match(queued(h).map(x=>x.text).join(''),/九盏灯.*取名.*接驳口/);
 assert.equal(queued(h).length,3);
 radio.clear();
 radio.say('defense');
 ctx.campaign.state={...ctx.campaign.state,done:beats.slice(0,8)};
 tick(4,{enabled:false});tick(4,{threat:true});
 assert(!radio.state.heard.includes('cue:rescue-answer'));
 tick();
 for(const [,line] of radio.scene('defense')){
   assert.equal(show().text,line);
   tick(4);assert(!taps.length);
   assert(radio.advance());
 }
 const reply=show();assert.match(reply.speaker,/周师傅/);assert.equal(reply.scene,'roll');
 assert.match(reply.text,/底下那一行/);
 tick(3);assert.deepEqual(taps,[true]);tick(20,{enabled:false});assert.equal(taps.length,1);
 tick(30);assert.deepEqual(taps,[true,true]);
 assert.deepEqual(ctx.campaign.state.done,beats.slice(0,8));
}
{
 const {h,reach}=setup('single',{...story,signal:'quiet',marked:true});
 reach('route');reach('mother');reach('captain');reach('refuge');reach('defense');
 const rows=queued(h);assert.equal(rows.length,3);
 assert.match(rows[0].text,/小家伙/);assert.match(rows[1].text,/阿满/);
 assert.match(rows[2].text,/多等.*第二下/);
 assert(!rows.some(x=>x.speaker.includes('周师傅')));
}
{
 const {h,reach,tick}=setup('',{},8);
 tick(20);reach('stabilizer');
 assert.deepEqual(queued(h),[],'a resumed campaign gets no invented replies');
}
console.log('PASS: live lamp service, old saves, branch-specific returns, protected radio order and synchronized knocks.');
