const assert=require('node:assert/strict');
const game=require('./expedition-harness.cjs')();
const B=game.run('ExoSandbox'),W=game.run('ExoWorld');
const unit=(x=690,y=1130)=>({...game.run('ExoMotion.create()'),x,y,angle:0,energy:100,vx:0,vy:0});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bearing=Math.PI/4;
const cover=[{x:690,y:1000,r:62}];
function field(level=1){
 const s=B.create(),u=unit(),e=B.enemy(0,690,890,level);
 s.enemies=[e];
 return {s,u,e,rocks:W.rocks(u.x,u.y)};
}
function advance(f,seconds,rocks=f.rocks){
 const {s,u}=f;
 for(let i=0;i<Math.round(seconds*40);i++){
  u.x+=u.vx/40;u.y+=u.vy/40;B.tick(s,u,.025,rocks);
 }
}
{
 // Movement attracts a hunter. Before it identifies the pilot, stopping
 // quietly suppresses the alert. Resuming a loud approach provokes a spit.
 const f=field(),{s,u,e}=f;
 advance(f,.1);assert.equal(B.readIntent(s,u).state,'patrol');
 u.vx=90;advance(f,.35);
 const r=B.readIntent(s,u);
 assert.equal(r.enemy,e);assert.equal(r.state,'alert');assert(r.alert>0&&r.alert<1);
 u.vx=0;advance(f,1.25);assert.equal(e.sense.alert,0);assert(!e.action);
 u.vx=-45;advance(f,1.1);assert.equal(e.sense.state,'chase');assert(e.attackCount>0);
 const energy=u.energy;assert(!B.lure(s,u,f.rocks,bearing).ok);assert.equal(u.energy,energy);
 const last={x:e.sense.x,y:e.sense.y};
 u.vx=35;advance(f,.65,cover);u.vx=0;
 const lost=B.readIntent(s,u);
 assert.equal(lost.state,'search');assert(lost.covered&&lost.alert<1);
 assert.equal(e.sense.x,last.x);assert.equal(e.sense.y,last.y);
 const count=e.attackCount;
 advance(f,4.1,cover);assert.equal(e.sense.state,'patrol');assert.equal(e.attackCount,count);
 assert.equal(B.readIntent(s,u),null);assert.equal(s.hp,100);
}
{
 // No omniscient read on first approaching from behind a boulder.
 const f=field(),{s,u,e}=f;advance(f,.3,cover);
 assert(!B.readIntent(s,u));assert(e.sense.covered);
 assert(!B.lure(s,u,cover,0).ok);assert.equal(u.energy,100);assert.equal(s.lureCooldown,0);
 advance(f,.05);assert.equal(B.readIntent(s,u).enemy,e);
 u.y=1920;advance(f,.05);assert(!B.readIntent(s,u));assert(!e.sense);
}
{
 // Use the real ambient population and real rock field for the lure.
 const s=B.create(),u=unit(),rocks=W.rocks(u.x,u.y),f={s,u,rocks};
 advance(f,.1);
 const costs=u.energy,r=B.lure(s,u,rocks,bearing);
 assert(r.ok&&r.count>0);assert.equal(r.cooldown,10);assert.equal(u.energy,costs-8);
 assert(Math.abs(distance(r,u)-270)<1e-6);
 const responders=s.enemies.filter(e=>e.sense?.state==='lure');
 assert.equal(responders.length,r.count);
 const e=responders[0],start=distance(e,r),hp=e.hp;
 assert.equal(B.readIntent(s,u).state,'lure');
 assert(!B.lure(s,u,rocks,bearing).ok);assert.equal(u.energy,costs-8);
 advance(f,3);assert(distance(e,r)<start-90);assert.equal(e.sense.state,'lure');
 assert.equal(s.hp,100);assert.equal(e.hp,hp);assert.equal(s.kills,0);assert.equal(s.scrap,0);
 assert.equal(s.drops.length,0);assert.equal(s.bolts.length,0);assert.equal(s.hazards.length,0);
 assert(s.lurePoint.ttl>2.9&&s.lurePoint.ttl<3.1);
 advance(f,3.05);assert(!s.lurePoint);assert.notEqual(e.sense.state,'lure');assert(s.lureCooldown>3.8);
 advance(f,4);assert.equal(s.lureCooldown,0);
}
{
 // Story upgrade, energy floor, and weapon reports that override a lure.
 for(const action of ['fire','launchMissiles','saber']){
  const f=field(),{s,u,e}=f;
  u.energy=4;assert(!B.lure(s,u,f.rocks,bearing).ok);
  const signal=B.lure(s,u,f.rocks,bearing,4);
  assert(signal.ok&&signal.cost===4);assert.equal(u.energy,0);assert.equal(e.sense.state,'lure');
  u.energy=100;assert(B[action](s,u,f.rocks));advance(f,.05);
  assert.equal(e.sense.state,'chase');assert.equal(e.sense.alert,1);
  B.clearWeapons(s);assert(!s.lurePoint&&!s.report&&!e.sense);
 }
}
{
 // Heavy species still attack an exposed motionless pilot.
 for(const level of [3,4]){
  const f=field(level),{s,u,e}=f;
  if(level===4){assert(!B.lure(s,u,f.rocks,bearing).ok);assert.equal(u.energy,100);}
  advance(f,1.35);assert.equal(e.sense.state,'chase');assert(e.action);
  assert.equal(e.action.kind,level===3?'mortar':'shockwave');
 }
}
{
 // The existing designated encounter still commits to its authored charge.
 const scripted=game.run('ExoRoadsideEncounter'),s=B.create(),u=unit(scripted.spawn.x,scripted.spawn.y);
 const e=s.enemies.find(a=>a.hx===scripted.enemy.x&&a.hy===scripted.enemy.y);
 assert(e);const f={s,u,rocks:W.rocks(u.x,u.y)};
 assert(!B.lure(s,u,f.rocks,bearing).ok);advance(f,1.1);
 assert(!e.sense);assert.equal(e.action.kind,'charge');assert(!B.readIntent(s,u));
}
{
 for(const mode of ['cave','trial']){
  const f=field(2);f.s[mode]=true;assert(!B.lure(f.s,f.u).ok);advance(f,1.1);
  assert(!f.e.sense);assert.equal(f.e.action.kind,'charge');
 }
 const f=field();f.u.flight={};assert(!B.lure(f.s,f.u).ok);f.u.flight=null;
 for(const pos of [W.camps[0],game.run('ExoStoryRoute.start')]){
  Object.assign(f.u,pos);assert(!B.lure(f.s,f.u).ok);advance(f,.1);
  assert(!B.readIntent(f.s,f.u));assert.equal(f.s.hp,100);
 }
}
console.log('PASS: cover, last-known position, stealth, four species, real-field decoy, energy and cooldown, weapons, authored and safe zones.');
