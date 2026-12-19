const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Opening = require('../dist/exo-opening.js');
const harness = require('./expedition-harness.cjs');

// The half-beat is part of the clue. The full pair must survive each refresh.
{
  let now = 0;
  const taps = [], saved = new Map(), point = {x:0,y:0};
  const options = {
    storage: { getItem:k=>saved.get(k), setItem:(k,v)=>saved.set(k,v) },
    clock:()=>now, onKnock:remote=>taps.push([remote,now])
  };
  const load = () => {const q=Opening.create(options); q.start(point); return q;};
  let q = load();
  const tick = (ms, ready=true) => {now+=ms; return q.update(point,ready);};
  const read = () => JSON.parse(saved.get('exo-opening-v1'));
  assert.equal(q.skipReplay(),false);
  assert.equal(q.act(),'power');
  tick(549); assert.equal(taps.length,0); tick(1); tick(379); assert.equal(taps.length,1);
  tick(1); tick(570);
  assert.equal(q.stage,'knock');
  assert.equal(q.act(),'knock'); tick(219); assert.equal(q.act(),null);
  tick(1); assert.equal(q.act(),'knock');
  assert.deepEqual(read(),{stage:'reply',knocks:2});
  q = load();
  tick(359,false); assert.equal(taps.length,4); tick(1,false);
  tick(569,false); assert.equal(taps.length,5); tick(1,false);
  assert.deepEqual(taps,[[true,550],[true,930],[false,1500],[false,1720],[true,2080],[true,2650]]);
  assert.equal(taps[5][1]-taps[4][1],1.5*(taps[1][1]-taps[0][1]));
  tick(570,false);
  assert.deepEqual(read(),{stage:'release',knocks:2});
  q = load();
  tick(0,false); assert.equal(q.act(),null); assert.equal(q.skipReplay(),false);
  tick(1); assert.equal(q.act(),'release');
  assert.deepEqual(read(),{stage:'escape',knocks:2});
  q = load();
  assert(q.update({x:245,y:0},true));
  const before = read();
  assert.deepEqual(before,{stage:'done',knocks:2});
  q.start(point,true); q.act();
  assert(q.skipReplay()); assert(!q.skipReplay()); assert.equal(q.act(),null);
  assert(!tick(1000,false)); assert(tick(10)); assert(!tick(10));
  assert.equal(q.stage,'done'); assert.deepEqual(read(),before);
}

// Production event loop, muted user, then an early return to an actual pilot.
{
  const h = harness(new Map([['exo-sound','off']]));
  const {run,frame,nodes,qa,saved}=h;
  run(`const createEl = document.createElement;
    document.createElement = function(tag) {
      const el = createEl(tag);
      el.addEventListener=(type,fn)=>{if (type==='click') el._click=fn;};
      return el;
    };
    Exo.resume();`);
  const panel=()=>nodes.get('exo-opening').innerHTML;
  const press=()=>run('Exo.openingAct()');
  assert.match(panel(),/EV–04 .*陆寻/);
  assert.match(panel(),/舰队主频失联/);
  assert.doesNotMatch(panel(),/data-opening-skip/);
  press(); frame(550);
  assert.match(panel(),/短波敲击 1 次/);
  frame(380); assert.match(panel(),/短波敲击 2 次/);
  frame(570); press();
  assert.match(panel(),/舱壁敲击 1 次/);
  assert.match(panel(),/再敲一下/);
  frame(240); press();
  assert.match(panel(),/舱壁敲击 2 次/);
  assert.match(panel(),/短波敲击 0 次/);
  frame(360); frame(570); frame(570);
  assert.match(panel(),/慢了半拍/);
  assert.match(panel(),/translate\(65 0\)/);
  press(); frame(20);
  assert.match(panel(),/舱盖已打开/);
  assert.match(panel(),/左侧摇杆/);
  h.driveTo({x:qa.unit.x,y:qa.unit.y-250});
  assert(qa.campaign.state.done.includes('crash'));
  assert(!nodes.has('exo-opening'));
  const {x,y} = qa.unit, hp = qa.combat.hp, view = qa.camera.firstPerson;
  const save=saved.get('exo-opening-v1');
  run('Exo.replayOpening()'); frame(20);
  assert.match(panel(),/data-opening-skip/);
  nodes.get('exo-opening')._click({target:{closest:key=>key==='[data-opening-skip]'}});
  frame(20);
  assert(!nodes.has('exo-opening'));
  assert(Math.hypot(qa.unit.x-x, qa.unit.y-y)<1);
  assert.equal(qa.combat.hp,hp); assert.equal(qa.camera.firstPerson,view);
  assert.equal(saved.get('exo-opening-v1'),save); assert.equal(saved.get('exo-sound'),'off');
  run('Exo.intro()');
}

// Scheduled foley belongs to the same audio context and gain as the field.
{
  const starts=[], pans=[];
  const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
  const node=()=>({gain:param(),frequency:param(),Q:param(),pan:param(),threshold:param(),ratio:param(),
    connect(){},disconnect(){},start(t){starts.push(t);},stop(){}});
  class AudioContext {
    constructor(){this.currentTime=8; this.sampleRate=1000; this.state='running'; this.destination=node();}
    createGain(){return node();} createDynamicsCompressor(){return node();} createConvolver(){return node();}
    createBiquadFilter(){return node();} createBufferSource(){return node();} createOscillator(){return node();}
    createStereoPanner(){const n=node(); pans.push(n.pan); return n;}
    createBuffer(channels,length,rate){return {duration:length/rate,getChannelData:()=>new Float32Array(length)};}
  }
  const scope={window:{AudioContext},document:{getElementById:()=>null},performance:{now:()=>100},
    localStorage:{getItem:()=>'off',setItem(){}},setTimeout(){},setInterval(){},addEventListener(){}};
  vm.createContext(scope);
  const bus=vm.runInContext(fs.readFileSync(require.resolve('../dist/exo-ambience.js'),'utf8')+'\nExoAmbience',scope);
  bus.cockpit('power'); bus.knock(); bus.cockpit('hatch');
  assert.equal(starts.length,0);
  bus.setEnabled(true);
  starts.length=0;
  bus.cockpit('power');
  assert(starts.length>=3 && Math.max(...starts)<8.55);
  bus.knock(true); assert(pans.at(-1).value<0);
  bus.knock(false); assert(pans.at(-1).value>0);
  starts.length=0; bus.cockpit('hatch');
  assert(starts.length>=5 && Math.max(...starts)>8.5);
  bus.setEnabled(false); starts.length=0;
  bus.cockpit('power'); bus.cockpit('hatch'); bus.knock(true);
  assert.equal(starts.length,0);
}
console.log('PASS: timed half-beat answer, two saved strokes, muted trace, replay-only cockpit exit and directional Web Audio scheduling.');
