const assert=require('node:assert/strict');
const harness=require('./expedition-harness.cjs');
const KEY='exo-field-story-v1';
const plain=value=>JSON.parse(JSON.stringify(value));
function setup(saved=new Map()){
 const h=harness(saved),radio=h.run('ExoFieldStory');
 const mount=()=>h.run('document.getElementById("app").innerHTML=\'<section id="exo-field"></section>\'');
 mount();
 const world=h.run('ExoWorld'),unit={x:1800,y:6700};
 let now=0;
 function frame(ms=50,flags={}){
  now+=ms;
  radio.update(0,{unit,world,now,...flags});
  return plain(radio.current);
 }
 return {h,radio,frame,mount,saved,unit};
}
function sceneLines(radio,id){
 return plain(radio.scene(id)).map(([speaker,text])=>({speaker,text}));
}
{
 // Blocked surfaces cannot consume a single line, even when the loop uses
 // a real elapsed clock and simulation dt is zero.
 const {h,radio,frame,mount}=setup();
 assert(radio.say('mother'));assert(!radio.say('mother'));
 const scene=sceneLines(radio,'mother');
 assert.equal(scene.length,3);
 assert.equal(frame(60000,{loading:true}),null);
 assert.equal(radio.transcript.length,0);
 assert.deepEqual(frame(),{...scene[0],source:'campaign',scene:'mother'});
 assert(radio.speaking);
 for(const flags of [{paused:true},{combat:true},{loading:true}]){
  assert.equal(frame(12000,flags),null);assert(!radio.speaking);assert(!radio.advance());
  assert.equal(frame(10000).text,scene[0].text);
 }
 h.nodes.get('modal').open=true;assert.equal(frame(20000),null);
 h.nodes.get('modal').open=false;assert.equal(frame().text,scene[0].text);
 h.run('document.hidden=true');assert.equal(frame(20000),null);
 h.run('document.hidden=false');assert.equal(frame().text,scene[0].text);
 mount();assert.equal(frame(12000).text,scene[0].text);
 assert.equal(radio.transcript.length,1);
 assert.equal(frame(60000).text,scene[1].text,'a dropped frame cannot skip the next reply');
 assert(radio.advance());assert(!radio.advance());
 assert.equal(frame().text,scene[2].text);
 assert.equal(frame(20000),null);
 assert.deepEqual(plain(radio.transcript),scene);
}
{
 // Replacing a valley announcement never cuts off the captain.
 const {radio,frame}=setup();
 const scene=sceneLines(radio,'captain');
 radio.say('captain');frame();
 radio.cue('AEGIS','沿岸走。',{source:'valley'});
 radio.cue('阿满','我在灯下。',{source:'valley',replace:true});
 assert.equal(radio.current.text,scene[0].text);
 radio.clear('valley');
 for(const row of scene.slice(1)){assert(radio.advance());assert.equal(frame().text,row.text);}
 assert(radio.advance());assert.equal(frame(),null);
 assert.deepEqual(plain(radio.transcript),scene);
 assert.match(scene[0].text,/如果下面还有人，把他们带回有光的地方。/);
 assert.match(scene.at(-1).text,/玻璃.*手/);
}
{
 // Progress past the ridge instructions should retire stale travel hints.
 // The contact itself is heard only once the obstructing console closes.
 const {radio,frame,unit}=setup();
 const overlay={finished:true};
 assert.equal(frame(50,overlay).scene,'south');
 Object.assign(unit,radio.relay);
 assert.equal(frame(50,overlay).scene,'arrival');
 radio.openRelay();assert(!radio.advance());assert(!radio.current);
 radio.turn(radio.bearing);radio.power(false);
 assert(radio.transmit());assert(!radio.transmit());
 assert.equal(frame(15000,overlay),null);
 radio.closeRelay();assert.equal(frame(50,overlay).scene,'linked');
 assert(radio.advance());assert.equal(frame(50,overlay).scene,'linked');
 assert(radio.advance());assert.equal(frame(50,overlay),null);
 assert.deepEqual(plain(radio.transcript).slice(-2),sceneLines(radio,'linked'));
}
{
 // Legacy replace wins immediately, with interrupted critical replies
 // retained in playback order and an obsolete unshown travel hint dropped.
 const {radio,frame}=setup();
 const scene=sceneLines(radio,'stabilizer');
 radio.say('stabilizer');radio.say('south');frame();
 radio.cue('AEGIS','接通了。',{replace:true});
 assert.equal(radio.current,null);
 assert.deepEqual(plain(radio.transcript),scene);
 assert.equal(frame().text,'接通了。');
 assert.equal(frame(11000),null);
 radio.cue('阿满','还没走。',{source:'valley',essential:true});
 radio.cue('AEGIS','向东转。',{source:'valley'});
 radio.say('linked');radio.clear('valley');
 assert.equal(radio.transcript.at(-1).text,'还没走。');
 assert.equal(frame().scene,'linked');
}
{
 // Restoring after the player closes the game mid-conversation preserves
 // unseen story lines without replaying obsolete directions at login.
 const {radio,frame,saved}=setup();
 radio.say('defense');radio.say('washout');frame();
 const expected=sceneLines(radio,'defense');
 assert.equal(radio.transcript.length,1);
 const a=setup(saved);
 assert.deepEqual(plain(a.radio.transcript),expected);
 assert.equal(a.frame(),null);assert(!a.radio.say('defense'));
 assert(a.radio.remember('陆寻','你们都进来了吗？'));
 assert(!a.radio.remember('陆寻','你们都进来了吗？'));
 const b=setup(saved);
 assert.equal(b.radio.transcript.length,expected.length+1);
 assert.equal(JSON.parse(saved.get(KEY)).pending.length,0);
}
{
 // Reviewing a previous message is independent of narration progress.
 const {radio,frame}=setup();
 assert(radio.remember('老林','先过来。'));
 radio.say('model');const active=frame();
 assert.equal(active.scene,'model');
 for(const bad of [null,undefined,-1,1.5,NaN,2,'0'])assert(!radio.replay(bad));
 assert(radio.replay(0));
 assert.equal(frame(4000,{paused:true}),null);
 assert.deepEqual(frame(),{speaker:'老林',text:'先过来。',source:'replay',scene:null});
 assert(radio.advance());assert.deepEqual(frame(),active);
 assert(radio.advance());assert.equal(frame().text,radio.scene('model')[1][1]);
 assert(radio.advance());assert.equal(frame(),null);
 assert(radio.replay(1));assert.equal(frame().scene,'model');
 assert.equal(radio.transcript.length,3);
 const log=radio.transcript;log[0].text='改动';log.pop();
 assert.equal(radio.transcript[0].text,'先过来。');
 const model=radio.scene('model');model[0][1]='改动';
 assert.equal(radio.scene('model')[0][1],active.text);
}
{
 const saved=new Map([[KEY,JSON.stringify({heard:['washout'],relayBattery:true,relayYaw:272})]]);
 const {radio}=setup(saved);
 assert(!radio.say('washout'));assert.equal(radio.state.relayYaw,272);
 assert.equal(radio.state.relayBattery,true);assert.equal(radio.transcript.length,0);
 assert(!radio.remember({},'x'));assert(!radio.remember('  ','x'));
 for(let i=0;i<130;i++)radio.remember('记录员','呼号 '+i);
 assert.equal(radio.transcript.length,96);assert.equal(radio.transcript[0].text,'呼号 34');
 const imported=JSON.parse(saved.get(KEY));
 imported.transcript=[null,[],{speaker:'a',text:{}},{speaker:'b',text:'x'.repeat(10000)},{speaker:'有效',text:'只有一句。'}];
 imported.pending=[false,undefined,{speaker:'有效',text:'只有一句。'}];
 saved.set(KEY,JSON.stringify(imported));
 const clean=setup(saved).radio;
 assert.deepEqual(plain(clean.transcript),[{speaker:'有效',text:'只有一句。'}]);
 assert.equal(clean.state.relayYaw,272);
}
console.log('PASS: caption suspension, scene order, scoped replacement, interruption recovery, replay, dialogue history, legacy saves and size limits.');
