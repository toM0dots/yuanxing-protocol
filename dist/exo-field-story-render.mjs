import {batchRigidModel} from './exo-render-optimization.mjs?v=20261220-frame118';
import * as T from './assets/ev01/three.module.mjs';
// Small, reusable physical actors: a mechanic at the workshop and a working
// steerable antenna on the summit. No new textures or real-time lights.
export function createFieldStory(scene,W,maps={}){
 const root=new T.Group();root.name='Living story / workshop and south relay';scene.add(root);
 const owned=[],materials=[],mesh=(g,m,parent,x=0,y=0,z=0)=>{owned.push(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;};
 const mat=(color,roughness=.8,metalness=.1)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness,map:maps['panel-color']||null,normalMap:maps['panel-normal']||null,normalScale:new T.Vector2(.15,.15)});materials.push(m);return m;};
 const steel=mat(0xb7c3b8,.68,.25),rust=mat(0x50473c,.94,.35),cloth=mat(0x87958c,.95,0),gloves=mat(0xb0a88a,.92,0),visor=mat(0x111e21,.28,.5),bright=new T.MeshBasicMaterial({color:0xb6e6b4,toneMapped:false});materials.push(bright);
 const box=(a,b,c,m,p,x,y,z)=>mesh(new T.BoxGeometry(a,b,c),m,p,x,y,z);
 const tube=(r,h,m,p,x,y,z)=>mesh(new T.CylinderGeometry(r,r,h,12),m,p,x,y,z);
 const capsule=(r,h,m,p,x,y,z)=>mesh(new T.CapsuleGeometry(r,h,4,10),m,p,x,y,z);
 const worker=new T.Group();worker.position.set(4195,W.elevation(4195,6480),6480);worker.name='老林 / repairing the workshop brace';root.add(worker);
 capsule(5.3,10,cloth,worker,0,30,0);capsule(4.1,2,cloth,worker,0,22,0);
 for(const x of [-3.8,3.8]){capsule(2.2,10,cloth,worker,x,12,0);box(5,4,8,rust,worker,x,3,-2);}
 const head=new T.Group();head.position.set(0,43,0);worker.add(head);const helmet=mesh(new T.SphereGeometry(5,14,10),gloves,head);helmet.scale.set(.9,1.1,.9);box(8,7,2,visor,head,0,1,-4);box(9,1.3,1.2,steel,head,0,5,-5);worker.rotation.y=.25;
 // The wrench hand and the signalling hand have separate elbow pivots.
 function sleeve(side){
  const arm=new T.Group(),elbow=new T.Group();
  arm.position.set(6*side,35,0);worker.add(arm);
  capsule(2,5,cloth,arm,0,-3.5,0);
  elbow.position.set(0,-7.3,0);arm.add(elbow);
  capsule(1.84,5,cloth,elbow,0,-3.6,0);
  tube(2.1,1.4,rust,elbow,0,-5.7,0);tube(2.12,.45,steel,elbow,0,-6.43,0);
  capsule(1.86,1.23,gloves,elbow,0,-8.06,0);
  if(side<0){box(1.37,8.5,1.2,steel,elbow,0,-10.35,0);box(3.24,1.86,1.51,rust,elbow,0,-13.87,0);}
  return {arm,elbow};
 }
 const work=sleeve(-1),greet=sleeve(1);
 tube(5.71,1.9,rust,worker,0,37.5,0);tube(5.68,.57,steel,worker,0,38.47,0);
 box(3.31,2.13,1.37,steel,worker,2.3,32,-4.36);box(2.16,.6,.37,bright,worker,2.3,32,-5.1);
 box(6.22,.52,.43,bright,head,0,2,-5.02);
 box(7,13,4,rust,worker,0,32,6);box(5,2,2,bright,worker,0,37,8);
 // Turn the person without rotating the bench or its contact patch.
 const person=new T.Group();person.name='老林 / attention';
 for(const piece of [...worker.children])person.add(piece);
 worker.add(person);
 const bench=new T.Group();worker.add(bench);box(28,3,18,rust,bench,0,22,-20);for(const x of [-10,10])tube(1.5,22,steel,bench,x,11,-20);box(15,5,7,steel,bench,0,26,-20);
 const spark=mesh(new T.SphereGeometry(1.6,6,4),bright,bench,-4,26,-20);
 const relay=new T.Group();relay.position.set(5120,W.elevation(5120,12195),12195);relay.name='南线中继 / manually steered dish';root.add(relay);
 box(130,12,110,rust,relay,0,2,0);tube(8,160,steel,relay,0,86,0);
 for(const x of [-45,45]){const strut=tube(3,130,rust,relay,x/2,66,0);strut.rotation.z=-Math.sign(x)*.34;}
 const antenna=new T.Group();antenna.position.set(0,166,0);relay.add(antenna);
 const bowl=mesh(new T.SphereGeometry(52,24,12,0,Math.PI*2,0,.48*Math.PI),steel,antenna);bowl.rotation.x=-Math.PI/2;bowl.material.side=T.DoubleSide;
 const rim=mesh(new T.TorusGeometry(52,1.4,5,32),rust,antenna,0,0,-3);rim.rotation.x=0;
 for(let i=0;i<4;i++){const support=tube(1.2,64,rust,antenna,Math.sin(i*Math.PI/2)*19,Math.cos(i*Math.PI/2)*19,-30);support.rotation.x=Math.PI/2;}
 box(13,10,14,visor,antenna,0,0,-57);box(33,51,25,rust,relay,-66,26,25);box(27,18,1,visor,relay,-66,38,11);const led=box(5,5,2,bright,relay,-66,44,10);
 const ring=mesh(new T.TorusGeometry(43,1.1,4,32),bright,relay,0,14,0);ring.rotation.x=-Math.PI/2;
 const workerBatch=batchRigidModel(worker),relayBatch=batchRigidModel(relay);
 function update(u,world,now,lin){
  root.visible=!world.cave&&!world.interior;if(!root.visible)return;
  worker.visible=Math.hypot(u.x-4195,u.y-6480)<2100;relay.visible=Math.hypot(u.x-5200,u.y-12230)<2600;
  if(worker.visible){
   const near=Math.hypot(u.x-4195,u.y-6480)<280;
   const state=lin?.state||(near?'watch':'work');
   const fixing=state==='work',danger=state==='startled',wave=state==='wave',talk=state==='talk';
   const rhythm=Math.sin(now*3.4),gesture=Math.sin(now*5.3),idle=Math.sin(now*2.32);
   person.rotation.y=lin?-lin.yaw-worker.rotation.y:0;
   head.rotation.y=lin?-lin.look:near?T.MathUtils.clamp(Math.atan2(4195-u.x,6480-u.y)-.25,-1.1,1.1):0;
   head.rotation.x=fixing?-.34+.045*rhythm:danger?-.24:(lin?.up||0)+(talk?.09*gesture:0);
   work.arm.rotation.x=fixing?.25+.15*rhythm:-.11;
   work.elbow.rotation.x=fixing?1.07+.1*rhythm:.33;
   greet.arm.rotation.set(danger?1.61:wave?2.21:talk?.93+.19*gesture:fixing?.53:-.1,0,
     wave?.4+.24*gesture:danger?.21:.14,'ZXY');
   greet.elbow.rotation.x=danger?1.72:wave?.74:talk?.78+.14*idle:fixing?1:.32;
   spark.visible=fixing&&Math.sin(now*17)>.15;
  }
  if(relay.visible){const s=typeof ExoFieldStory==='undefined'?{}:ExoFieldStory.state;antenna.rotation.y=-(s.relayYaw||0)*Math.PI/180;led.visible=!!s.relayPower;ring.visible=!!s.relayBattery;}
  if(worker.visible){worker.updateMatrixWorld(true);workerBatch.sync();}if(relay.visible){relay.updateMatrixWorld(true);relayBatch.sync();}
 }
 return {root,worker,person,bench,relay,antenna,update,dispose(){workerBatch.dispose();relayBatch.dispose();root.removeFromParent();for(const g of owned)g.dispose();for(const m of materials)m.dispose();}};
}
