// Count actual UI writes and visible paints, independent of machine speed.
const assert=require('node:assert/strict');
const harness=require('./expedition-harness.cjs');
const h=harness(),{run,qa,nodes}=h;
run('Exo.valleyVisit()');
h.settle(2);

const hud=run('ExoHUD'),cockpit=run('ExoVisuals'),chart=run('ExoFieldChart');
const world=run('ExoWorld'),lamps=run('ExoLampRepair'),survey=run('ExoSurvey');
const mini=nodes.get('exo-mini'),map=mini.getContext('2d');
mini.width=mini.height=320;
let writes=0,paints=0,summaries=0,queries=0,restore;
mini.addEventListener=(type,fn)=>{if(type==='contextrestored')restore=fn;};
map.drawImage=()=>paints++;
const summarize=lamps.summary;
lamps.summary=()=>{summaries++;return summarize();};
const navigation=world.navigation;
world.navigation=u=>{queries++;return navigation(u);};
for(const el of nodes.values()){
  for(const prop of ['hidden','disabled','title','textContent']){
    let value=el[prop];
    Object.defineProperty(el,prop,{get:()=>value,set(v){writes++;value=v;}});
  }
  for(const prop of ['style','dataset']){
    el[prop]=new Proxy(el[prop],{set(t,k,v){writes++;t[k]=v;return true;}});
  }
  const attributes=new Map();
  el.getAttribute=k=>attributes.get(k);
  el.setAttribute=(k,v)=>{writes++;attributes.set(k,v);};
}

const u={...qa.unit},battle={...qa.combat,enemies:[]};
let now=10000,yaw=qa.camera.yaw,goal=null;
function update(item=null){
  cockpit.update(qa.fire,battle);
  hud.update(qa.fire,qa.terrain,battle,u,now,yaw,null,item);
}
function draw(step=100){
  now+=step;
  chart.draw(mini,u,yaw,battle,now,goal);
}
update();
draw();
writes=paints=summaries=queries=0;
for(let i=0;i<120;i++){update();draw();}
assert.equal(writes,0,'unchanged cockpit and field must not keep writing the DOM');
assert.equal(paints,0,'unchanged charts stay on screen');
assert.equal(summaries,0,'inventory snapshot stays valid until its revision changes');
assert.equal(queries,240,'at most one navigation query per HUD or map update');

const prompt={kind:'thing',label:'测试',detail:'测试操作'};
battle.hp=55;
update(prompt);
assert.match(nodes.get('hud-context').innerHTML,/测试/);
assert.equal(nodes.get('field-armor-bar').style.width,'55%');
assert.equal(nodes.get('hud-context').hidden,false);
u.flight={mode:'landing',clearance:36};
update(prompt);
assert.equal(nodes.get('hud-context').hidden,true);
assert.equal(nodes.get('exo-rise').hidden,false);
assert.equal(nodes.get('exo-flight').getAttribute('aria-pressed'),'true');
delete u.flight;
run("ExoSystems.things.flag('hudTest',true)");
update();
assert.equal(summaries,1,'a changed inventory must invalidate the snapshot immediately');

yaw+=.01;
draw(1);
assert.equal(paints,1,'idle cache hits must not throttle the next turn');
u.x+=.01;
draw();
assert.equal(paints,2);
const enemy={x:u.x+50,y:u.y-20,hp:10,alert:1};
battle.enemies.push(enemy);
draw();
enemy.x+=1;
draw();
enemy.alert=0;
draw();
assert.equal(paints,5,'appearance, motion and disappearance of a threat repaint the chart');
goal={point:{x:u.x+500,y:u.y}};
draw();
goal.point.x+=1;
draw();
assert.equal(paints,7,'in-place objective changes invalidate cached destinations');
mini.dataset.wide='yes';
draw(1);
assert.equal(paints,8,'zoom still bypasses the 80 ms cadence');
const unvisited=world.surfaceCamps.find((c,i)=>!survey.canReturn(i));
assert(unvisited);
survey.visit(unvisited,world);
draw();
assert.equal(paints,9,'new survey progress can reveal roads or camps');
restore();
draw(1);
assert.equal(paints,10,'restored contexts need a new frame even at rest');

// Exercise the live scene's WebGL handoff without a GPU.
const live=harness(new Map(),null,{liveScene:true});
const render=live.run('Exo3D'),scene=live.run('ExoScene');
let received;
render.render=state=>{received=state.resonance;return true;};
const resonance={detour:false,objective:{id:'route'}};
const g={clearRect(){},save(){},restore(){},strokeText(){},fillText(){}};
scene.draw(g,{w:960,h:540,c:{x:0,y:0},unit:{x:0,y:0},combat:{enemies:[]},sites:[],resonance});
assert.equal(received,resonance,'pass the live story markers to WebGL');
console.log('PASS: 120 unchanged HUD/chart ticks made zero writes or repaints. Input, flight, health, threat, objective, survey, inventory, zoom and context restoration still refresh.');
