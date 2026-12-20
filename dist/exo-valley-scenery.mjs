import * as T from './assets/ev01/three.module.mjs';
import {mergeGeometries} from './assets/ev01/BufferGeometryUtils.mjs';

// Recovered pressure hulls provide shelter. Each small site is baked once
// into one metal/paint mesh plus the bits the player can change.
const ink=0x162738,steel=0x8093a4,worn=0xb9c7d0,ivory=0xe8edea,rust=0xb44721,amber=0xed8a31;
const TAU=2*Math.PI;
const clamp=x=>Math.min(1,Math.max(0,x));
function staticKit(root,material){
 const rows=[];
 function place(geo,color,x,y,z,rx=0,ry=0,rz=0){
  geo.rotateX(rx);geo.rotateZ(rz);geo.rotateY(ry);geo.translate(x,y,z);
  const c=new T.Color(color),n=geo.attributes.position.count,tint=new Float32Array(n*3);
  for(let i=0;i<n;i++){
   const mul=.87+.13*clamp(geo.attributes.position.getY(i)/32);
   tint[3*i]=c.r*mul;tint[3*i+1]=c.g*mul;tint[3*i+2]=c.b*mul;
  }
  geo.setAttribute('color',new T.BufferAttribute(tint,3));rows.push(geo);
 }
 const box=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>place(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);
 const tube=(x,y,z,r,h,c,rx=0,ry=0,rz=0)=>place(new T.CylinderGeometry(r,r*1.03,h,10),c,x,y,z,rx,ry,rz);
 const cable=(coords,r,c,n=10)=>place(new T.TubeGeometry(new T.CatmullRomCurve3(coords.map(v=>new T.Vector3(...v))),n,r,5,false),c,0,0,0);
 function crate(x,y,z,w,h,d,c){
  box(x,y+h/2,z,w,h,d,c);box(x,y+h-.3,z,w+1.2,1.8,d+1.2,steel);box(x,y+1,z,w+1.1,2,d+1.2,ink);
  for(const sign of [-1,1]){
   const a=x+sign*w*.31;
   box(a,y+h/2,z,1.7,h+1.8,d+1.9,ink);
   box(a,y+h*.67,z+d*.5+1.2,2.5,4,.8,worn);
   for(const m of [-1,1])box(x+sign*(w*.5-.8),y+h-2,z+m*d*.5,3.5,5,2,ink);
  }
  box(x,y+h*.53,z+d/2+.1,w*.34,h*.38,.6,ink);
  for(let i=-1;i<=1;i++)box(x+i*1.7,y+h*.53,z+d/2+.45,.85,h*.26,.29,c===amber?ivory:amber,0,0,-.28);
 }
 function pole(x,z,h=80){
  tube(x,h*.5,z,.87,h,steel);tube(x,7,z,2,19,ink);
  tube(x,h*.75,z,1.17,10,rust);
  for(let i=0;i<4;i++)tube(x,h*.75+i*2-3,z,1.23,.91,worn);
  tube(x,h-2,z,1.5,2.3,ink);
 }
 function finish(){
  if(!rows.length)return;
  const hull=new T.Mesh(mergeGeometries(rows,false),material);
  hull.name=root.name+' · field equipment';hull.castShadow=hull.receiveShadow=true;root.add(hull);
  for(const geo of rows)geo.dispose();
  return hull;
 }
 return {box,tube,cable,crate,pole,finish,place};
}

// The story object is edited in place. Sample scalar changes, never write back.
// A loaded save, a cut away from the valley or reduced motion shows the settled pose.
function storyClock(){
 const keys=['stage','played','method','signal','signed','marked'];
 const previous={},age={};
 let last;
 return (state,t,motion)=>{
  for(const k of keys){
   const v=state[k];
   if(!motion||last===undefined||t<last||!v)age[k]=10;
   else if(previous[k]!==v)age[k]=0;
   else age[k]=Math.min(10,age[k]+(t-last));
   previous[k]=v;
  }
  last=t;
  return age;
 };
}
function ease(t){
 const u=clamp(t);return u*u*(3-2*u);
}
// The pause between the two impacts matches the knocks heard over the radio.
function knocks(t,gap=.61){
 const hit=d=>d<-.000001?0:1-ease(d/.32);
 return hit(t)+hit(t-gap);
}
function assembly(root,material,name,x,y,z,build){
 const group=new T.Group();
 group.name=name;group.position.set(x,y,z);
 const k=staticKit(group,material);build(k);
 const mesh=k.finish();
 if(material.isMeshBasicMaterial)mesh.castShadow=mesh.receiveShadow=false;
 root.add(group);return group;
}
// Thin strokes in the local XY plane. Paper, pen marks and the scratched lid
// remain world-space geometry even where no fonts or 2D canvas are available.
function stroke(k,points,width,color,z){
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[x,y]=points[i];
  k.box((a+x)/2,(b+y)/2,z,Math.hypot(x-a,y-b)+width*.5,width,.06,color,0,0,Math.atan2(y-b,x-a));
 }
}
function receiver(k){
 // One recognisable part travels from the nest to one of two real sockets.
 k.box(0,0,0,7.8,6.6,4.8,0xfff8eb);
 k.box(0,0,-2.3,6.3,5.6,1.8,ink);
 k.box(0,-2.4,0,8.2,1,5.1,rust);
 k.tube(.45,.4,2.75,2.68,1.2,steel,Math.PI/2);
 k.tube(.45,.4,3.44,2.29,.66,ink,Math.PI/2);
 for(let i=-1;i<=1;i++)k.box(.45+i*1.04,.4,3.86,.42,3.3-.6*Math.abs(i),.27,worn);
 k.box(-2.78,1.84,2.56,1.11,1.05,.52,amber);
}
function tapeDeck(obj,b,mat){
 const hinge=new T.Group();obj.add(hinge);hinge.position.set(-12,27.3,-14);
 hinge.name='Recorder · lid stop';
 const lid=assembly(hinge,mat.metal,'Recorder · loudspeaker',0,0,0,k=>{
  k.box(0,0,10,37,3,21,rust);k.box(0,-1.63,10,32,.48,17,ink);
  for(let i=0;i<9;i++)k.box(-13+i*1.63,-2,10,.82,.54,13,steel);
  k.box(8,-1.95,11,11,.51,9,worn);
  k.box(8,-2.25,11,10,.26,8,ink);
  for(let i=-3;i<=3;i++){
   const a=i*.22;
   k.box(8+6.44*Math.sin(a),-2.43,7.6+6.44*Math.cos(a),.3,.16,1.1,i===3?rust:ivory,0,a);
  }
  for(let i=0;i<4;i++)k.box(4.4+i*2.45,-2.23,4.7,1.2,.68,1.6,i===3?amber:steel);
  for(const sign of [-1,1])k.box(sign*12,1,10,2,3.2,20.8,steel);
  // Folded front lip of the lid. On opening, it becomes the meter shade.
  k.box(0,-4.5,20.4,15,12,1.35,rust);
  for(const x of [-6.32,6.32])k.tube(x,-4.5,21.16,.47,.3,steel,Math.PI/2);
  // The shallow strokes on the outside of the salvaged lid form 满.
  const strokes=[[[0,1],[1.4,2]],[[0,4],[1.3,4.8]],[[.3,9],[1.6,6.7]],
    [[2,.94],[9.5,.94]],[[4,.2],[4,2.2]],[[7.7,.1],[7.7,2.2]],
    [[2.3,3],[9.7,3]],[[2.6,9.8],[2.6,4.6],[9.3,4.6],[9.3,9.5],[8.4,9.5]],
    [[4.85,3],[4.85,6.7],[3.4,8.6]],[[4.85,6.4],[5.74,8.15]],
    [[7.2,3],[7.2,6.7],[6.1,8.7]],[[7.2,6.5],[8.4,8.1]]];
  for(const line of strokes)stroke(k,line.map(([x,y])=>[x-5,.59-y]),.38,ivory,21.12);
 });
 b.box(-12,23.2,-4,36,2,19,ink);
 b.tube(-12,27.3,-14,.95,35,steel,0,0,Math.PI/2);
 for(const x of [-20,-4]){
  b.tube(x,24.8,-4,6.2,1.7,steel);b.tube(x,25.75,-4,5.58,.65,ink);
  b.tube(x,26.3,-4,1.61,.84,amber);
  b.tube(x,25.3,3,1.1,2.4,worn);
 }
 b.cable([[-25,25,-2],[-20,25.6,3.94],[-12,25.7,3.4],[-4,25.6,3.94],[1,25,-2]],.42,rust);
 const reel=assembly(obj,mat.metal,'Recorder · take-up spool',-20,26.2,-4,k=>{
  for(let i=0;i<3;i++){
   const a=i*TAU/3;
   k.box(3.4*Math.cos(a),0,3.4*Math.sin(a),3.9,.55,1.75,i?ivory:amber,0,-a);
  }
 });
 const feed=reel.clone();feed.name='Recorder · supply spool';feed.position.x=-4;obj.add(feed);
 const needle=assembly(lid,mat.orange,'Recorder · VU needle',8,-2.63,7.6,k=>{
  k.tube(0,0,0,.72,.34,amber);
  k.box(0,0,2.85,.43,.23,5.8,amber);
 });
 const light=buoy(obj,-29,24,4,mat.orange);light.scale.set(.69,.86,.69);
 return {part:hinge,light,pose(s,age,t,near){
   const inspected=s.stage!=='box'&&s.stage!=='new',winding=s.played&&age.played<3.2;
   // The mechanical stop latches immediately, the weighted cover follows it.
   hinge.rotation.x=inspected?-1.86:s.played?-1.49:-.28;
   const rewind=s.played?ease(age.played/.56):0,open=inspected?ease((s.stage==='nest'?age.stage:10)/.59):0;
   const angle=-.28-1.21*rewind;
   lid.rotation.x=angle+(-1.86-angle)*open-hinge.rotation.x;
   light.material=inspected?mat.mint:mat.orange;
   reel.visible=feed.visible=near;
   needle.visible=near;
   if(!near)return;
   const f=s.played?ease((age.played-.18)/2.92):0;
   reel.rotation.y=TAU*3.6*f;feed.rotation.y=.68+TAU*(2.6*f+.72*f*f);
   const hit=winding?knocks(age.played-1.17,.69):0;
   needle.rotation.y=winding?-.32+.13*Math.sin(22*age.played)+.86*hit:-.69;
   light.scale.y=.86+.49*hit;
 }};
}

function wireNest(obj,b,mat){
 // Wire and straw lie at different angles. The washer snagged in the rim
 // and the bitten end match the cut lead behind the recorder.
 for(let i=0;i<14;i++){
  const a=2.4*i,r=19+Math.sin(i*3)*3;
  b.box(Math.sin(a)*r,6.4+i*.21,Math.cos(a)*r,8+i%6,.77,1.4,i%2?worn:0x947443,.1,a,.35*Math.sin(i));
 }
 b.place(new T.TorusGeometry(3.4,.86,5,15),steel,-14,7.6,7,1.22,.51);
 b.cable([[-17,8,5],[-14,9,9],[-9,7,12],[-5,5,5],[2,7,1]],.72,amber);
 const ring=assembly(obj,mat.metal,'Nest · copper lining',0,9,0,k=>{
  k.place(new T.TorusGeometry(8.4,.89,5,22),amber,0,0,0,Math.PI/2);
  k.cable([[-7.9,0,0],[-4,1,-4],[2,1,-6],[6,0,0],[1,0,6],[-4,0,4]],.6,0xbe6135);
 });
 const pickup=assembly(obj,mat.metal,'Nest · live pickup',0,10.8,1.4,receiver);
 const light=buoy(pickup,-2.8,1.87,2.86,mat.orange);light.scale.set(.38,.24,.36);
 // Only one copy is shown. The rolling part shares every mesh and material
 // with the seated one and disappears as soon as it is collected.
 const rolling=pickup.clone();rolling.name='Nest · released pickup';obj.add(rolling);
 return {part:pickup,light,pose(s,age,t,near,reduced){
   const knock=s.method==='knock',delay=knock ? .94 : 1.55;
   const elapsed=age.method-delay,duration=knock ? .73 : 1.09;
   pickup.visible=!s.method;
   light.visible=reduced||t%2.38<1.95;
   ring.visible=s.method==='wait';
   if(ring.visible){
    const settle=ease((age.method-.41)/1.25);
    ring.position.set(-13*(1-settle),9+(1-settle)*2,-1);
    ring.rotation.z=(1-settle)*-.84;ring.scale.setScalar(.44+.56*settle);
   }
   rolling.visible=!!s.method&&near&&elapsed<duration+.32;
   if(!rolling.visible)return;
   const q=clamp(elapsed/duration),roll=knock?q:ease(q);
   const ledge=ease((roll-.62)/.38);
   rolling.position.set(3*Math.sin(roll*Math.PI),10.8+(knock?4.3:1.2)*Math.sin(roll*Math.PI)-6.3*ledge,1.4+24*roll);
   rolling.rotation.set((knock?TAU:1.53)*roll,-.16*roll,.29*Math.sin(roll*Math.PI));
   rolling.scale.setScalar(1-ease((elapsed-duration-.15)/.17));
 }};
}
function relayPost(obj,b,mat){
 // Socket colours and shapes are repeated on the radio mast and guide lights.
 b.box(11,26,8.2,23,14,6.6,ink);
 b.box(11,26,11.7,21,12,.55,worn);
 for(const side of [-1,1]){
  const x=11+5.13*side,c=side===1?amber:0x309784;
  b.box(x,26,12.2,9.7,9.6,.79,c);
  b.box(x,26,12.8,8.2,7.8,.66,ink);
  for(let i=-1;i<=1;i++)b.tube(x+i*2.25,26,13.26,.57,.6,worn,Math.PI/2);
  b.cable([[x,20,9],[x,15,8.9],[11+side*8,9,8],[11+side*8,6,5]],.75,c);
 }
 // The chipped enamel mug described by the crew sits on the lamp plinth.
 b.tube(5,12.5,5,2.42,4.85,ivory);b.tube(5,14.94,5,2.21,.32,ink);
 b.place(new T.TorusGeometry(2.34,.29,4,14,TAU-.81),0x234859,5,15.13,5,Math.PI/2,1.5);
 b.cable([[3,14,5],[1,14,5],[1,11.6,5],[3,11.5,5]],.4,ivory);
 b.box(4.56,14.68,7.37,1.01,.88,.26,ink,0,0,-.24);
 const pickup=assembly(obj,mat.metal,'Relay · patched pickup',11,26,16,receiver);
 // The public channel powers the repair lead. The quiet channel unfolds
 // the narrow-beam aerial instead. The two silhouettes work without colour.
 b.box(11,47,11.25,13,11,1.12,ink);
 for(const sign of [-1,1])b.box(11+sign*6.5,47,8,1.1,13,8,steel);
 const cross=assembly(obj,mat.mint,'Relay · live repair circuit',11,47,12.1,k=>{
  k.box(0,0,0,8.4,2.75,.51,ivory);k.box(0,0,0,2.76,8.33,.56,ivory);
 });
 const antenna=assembly(obj,mat.metal,'Relay · directional aerial',9.2,72.2,3,k=>{
  k.tube(0,10.1,0,.97,22.2,ink);
  for(let i=0;i<4;i++){
   const y=2+i*5.7;
   k.tube(0,y,0,.66,20-2.73*i,i===3?amber:ivory,Math.PI/2);
   k.tube(0,y,0,1.4,2.3,i===0?rust:steel);
  }
  k.tube(0,21.27,0,1.29,2.1,amber);
 });
 const light=buoy(obj,11,59,2,mat.orange);light.scale.set(2.38,1.48,2.38);
 b.tube(11,59,2,4.8,11,ink);
 for(const a of [0,1,2,3]){
  const angle=(.5+a)*TAU/4;
  b.tube(11+5.8*Math.sin(angle),59,2+5.8*Math.cos(angle),.41,13,steel);
 }
 // Pools are textured, batched and unlit. They cost no per-pixel light slots.
 const spill=new T.Mesh(mat.patch,mat.spill);
 spill.name='Relay · work light';spill.rotation.x=-Math.PI/2;
 spill.position.set(7,.78,11);obj.add(spill);
 let pairedAt=0;
 return {light,pose(s,age,t,near,reduced){
   const shared=s.signal==='public',quiet=s.signal==='quiet';
   const seat=ease(age.signal/.46),lift=ease((age.signal-.3)/.96);
   pickup.visible=shared||quiet;
   pickup.position.set(11+(shared?-5.13:5.13),26,16.38+6.4*(1-seat));
   pickup.rotation.y=(1-seat)*-.6;
   cross.visible=shared;cross.scale.setScalar(.05+.95*seat);
   antenna.rotation.set(.08,.34,.041+1.487*(quiet?lift:0),'YXZ');
   light.material=shared?mat.mint:mat.orange;
   if(!age.signal)pairedAt=t;
   const answer=reduced?1:knocks((t-pairedAt)%3.74);
   light.visible=!quiet||answer>.01;
   light.scale.set(2.38,quiet?1.07+.41*answer:1.48,2.38);
   spill.visible=shared&&near&&seat>.01;
   if(spill.visible)spill.scale.set(123*seat,97*seat,1);
 }};
}
function register(obj,mat){
 // A clipboard propped against the radio cases, angled towards the trail.
 const page=assembly(obj,mat.metal,'Fish · watch register',22,28,19,k=>{
  k.box(0,0,0,23,19,1.4,0x683b26);
  k.box(0,0,.93,21,18,.9,worn);k.box(-.3,.16,1.57,20.5,17.26,.68,0xffefc9);
  k.box(-.4,8.28,2.04,8,2,.63,steel);k.box(-.4,7.32,2.24,8.4,.51,.5,ink);
  k.box(-6.9,-.53,1.97,.14,15,.08,rust);
  for(let j=0;j<3;j++){
   const y=5.5-1.68*j;
   k.box(-.2,y-.8,1.98,18.54,.12,.05,steel);
   stroke(k,[[-8.96,y],[-8.42,y-.42],[-7.68,y+.44]],.28,rust,2);
   for(let i=0;i<3;i++)stroke(k,[[-5.64+3*i,y-.33],[-4.77+3*i,y+.28],[-3.3+3*i,y-.1*(i+j)]],.3,ink,2);
  }
  k.box(-.2,-5.27,1.98,18.54,.14,.06,steel);
  k.tube(10.29,.57,2.3,.54,12.2,0xbc3e25);k.tube(10.29,6.3,2.3,.62,2.38,ink);
 });
 page.rotation.set(-.3,-.82,0,'YXZ');
 const k=staticKit(page,mat.ink);
 // 陆寻. Geometry order is the pen path. Drawing the next rule last leaves
 // the row beneath the pilot free for whoever is still out in the fog.
 const characters=[
   [[[.2,.7],[2.7,.7],[1.5,3.9],[2.4,5.6],[2.5,7.1],[1.7,7.7],[1.1,7.4]],
    [[.36,.7],[.3,9.8]],[[3.6,2.25],[9.03,2.25]],[[2.9,4.8],[9.96,4.73]],
    [[6.4,.14],[6.4,9.04]],[[3.67,6.25],[3.56,9.14],[9.21,8.96]],[[9.2,6.13],[9.18,9.7]]],
   [[[1.33,.51],[8.3,.42],[8.25,4.88]],[[1.7,2.58],[8.21,2.58]],[[1,4.74],[8.4,4.63]],
    [[.43,6.5],[9.67,6.35]],[[6.94,4.66],[6.94,9.22],[6.56,9.8],[5,9.37]],[[2.3,7.28],[3.66,8.88]]]
 ];
 characters.forEach((char,i)=>{
  for(const line of char)stroke(k,line.map(([x,y])=>[-5.51+i*6.53+x*.56,.9-y*.57]),.42,ink,2.09);
 });
 stroke(k,[[-9,-1.58],[-8.4,-2.47],[-7.59,-.44]],.38,rust,2.08);
 k.box(-.2,-7.62,2.01,18.54,.15,.08,steel);
 // Fish puts nine dots next to a public station and two next to a quiet one.
 for(let i=0;i<9;i++)
  k.place(new T.CircleGeometry(.36,10),rust,7.32+.94*(i%3),-1.03-1.03*Math.floor(i/3),2.1);
 const signature=k.finish();signature.name='Fish · 陆寻';signature.castShadow=false;
 const strokes=signature.geometry.index.count-9*30;
 return (s,age,t,near)=>{
  signature.visible=!!s.signed;
  if(!signature.visible)return;
  const progress=near?clamp((age.signed-.16)/1.88):1;
  // Each pen segment is a box (36 indices), each circular dot has 10 faces.
  const dots=s.signal==='public'?9:2;
  const count=near?Math.floor(dots*clamp((age.signed-2.04)/.5)):dots;
  signature.geometry.setDrawRange(0,36*Math.floor(strokes/36*progress)+30*count);
 };
}
function serviceBay(group,x,z,span,depth,h){
 // Cutaway pressure module. Cantilevered roof keeps the front open for
 // the wrench handover, the guide lamps and the sightline to the receiver.
 const {box,tube}=group.kit;
 const back=z-depth;
 box(x,h*.47,back,span,h*1.03,5.5,ink);
 box(x,h-1,z-depth*.52,span+6,4.6,depth+8,steel);
 box(x,h+2,z-depth*.5,span-4,4,depth-2,ink);
 box(x,h-1,z+3,span+6,5.6,3,worn);
 box(x,h-1,z+5,span*.69,2.5,1.1,ink);
 for(const s of [-1,1]){
  const side=x+s*span*.5;
  box(side,h*.41,back+2,5,h*.91,11,steel);
  box(side,h*.77,back+depth*.45,4.4,4,depth,ink,-.54);
  box(side,h-2,back+depth*.48,6,8,depth+14,ink);
  box(side,h-2,z+5,6.5,7.8,5,rust);
  box(side,h*.29,back+3,6,5,10,rust);
  box(x+s*span*.24,h*.55,back+3,span*.42,h*.69,3,worn);
  box(x+s*span*.24,h*.64,back+5,span*.36,h*.33,2,ink);
  for(let i=0;i<4;i++)box(x+s*span*.24,h*(.55+.056*i),back+6,span*.28,1.01,2,steel);
  for(let i=0;i<3;i++)box(x+s*(span*.38+i*2.2),h-1,z+4.9,1.5,4,1,amber,0,0,.3);
  box(x+s*span*.38,h+3,back+depth*.57,1.8,2,depth*.71,amber);
 }
 for(let i=-2;i<=2;i++)box(x+i*span*.124,h+4,back+depth*.56,span*.10,1.2,depth*.71,steel);
 const a=x-span*.32;
 tube(a,h+14,back+10,2.25,26,ink);
 for(let i=0;i<3;i++)tube(a,h+17+i*4,back+10,3.1,1.3,worn);
 tube(a,h+33,back+10,.67,21,steel);
 tube(a,h+44,back+10,1.35,3.2,amber);
}
function glowDisk(r=1){
 const data=new Uint8Array(64*64*4);
 for(let i=0;i<4096;i++){
  const d=Math.hypot(i%64-31.5,(i>>6)-31.5)/32;
  data[i*4]=data[i*4+1]=data[i*4+2]=255;
  data[i*4+3]=Math.round(Math.pow(clamp(1-d),r)*255);
 }
 const t=new T.DataTexture(data,64,64);t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
function buoy(group,x,y,z,material){
 const glow=new T.Mesh(new T.CylinderGeometry(2.15,2.4,8,12),material);
 glow.position.set(x,y,z);group.add(glow);
 return glow;
}
function buildSite(id,origin,W,mat,points){
 const obj=new T.Group();
 obj.name='VHF · '+origin.name;
 obj.position.set(origin.x,W.surfaceElevation(origin.x,origin.y),origin.y);
 const b=staticKit(obj,mat.metal);obj.kit=b;
 const {box,tube,cable,crate,pole,place}=b;
 let light,part,pose,bulbs;
 function contact(x,z,r){
  const o=new T.Mesh(mat.patch,mat.contact);o.rotation.x=-Math.PI/2;o.position.set(x,.62,z);o.scale.set(r,r,1);obj.add(o);
 }
 if(id==='aman'){
  serviceBay(obj,-47,14,62,49,68);
  crate(-43,0,-18,29,20,19,rust);crate(-39,20,-18,21,12,17,ink);crate(-24,0,4,17,14,16,worn);
  // The detached hatch has two heavy ribs and a missing latch.
  box(-52,25,-4,18,48,3,steel,-.24,.34);
  for(let i=-1;i<=1;i+=2)box(-52+i*6,25,-3-i*2,1.8,44,4,ink,-.24,.34);
  for(let i=0;i<5;i++)box(-51,11+6*i,-3+(2-i)*1.45,10,1.3,4,worn,-.24,.34);
  cable([[-15,22,9],[-7,3,15],[-13,1,23],[-37,3,19],[-42,17,-4]],.75,ink);
  pole(-79,12,86);light=buoy(obj,-79,88,12,mat.orange);
  // A folded rag and the spring-loaded catch being salvaged from the hatch.
  box(-24,15.83,4,15,1.12,12,0x315961,0,.06);
  box(-23.4,16.62,4.6,14,.71,11.8,0x426d71,0,-.12);
  box(-23.5,17.66,4,9,1.24,6.4,steel);
  for(const sign of [-1,1]){
   box(-23.5+sign*4.13,19.4,4,1.27,4.4,7,ink);
   tube(-23.5+sign*4.97,20.32,4,1.57,1.2,worn,0,0,Math.PI/2);
  }
  tube(-23.5,20.32,4,1.08,10,steel,0,0,Math.PI/2);
  for(let i=-2;i<=2;i++)tube(-23.5+i*1.24,20.32,4,1.79,.85,amber,0,0,Math.PI/2);
  cable([[-25,20,4],[-24,19,8],[-21,17,10]],.51,amber);
  contact(-37,-5,76);
  pose=(s,age,t,near,reduced)=>{
   light.scale.y=1+(reduced?0:.08*Math.sin(t*3.6))+.69*knocks(age.marked);
  };
 }else if(id==='box'){
  crate(-12,0,-4,37,22,21,worn);
  ({light,part,pose}=tapeDeck(obj,b,mat));
  for(let i=0;i<3;i++)cable([[4,12+i,0],[21,1.5,-3+i*2],[28,1,-22-i],[18-i,1,-29],[32,1,-51+i]],.57,i===1?amber:rust);
  for(let i=0;i<5;i++)cable([[31,1.4,-49],[33+i*.38,2.5,-51],[31+i*2,1,-55-i%2]],.32,amber,5);
  // The fine strand continues to the washer on the nest. Sample surface
  // elevations along its slack curves, including where the trail crosses it.
  const dx=points.nest.x-origin.x-14,dz=points.nest.y-origin.y+9;
  const lead=Array.from({length:45},(_,i)=>{
   const u=i/44,arc=Math.sin(Math.PI*u);
   const x=33+(dx-33)*u+arc*(11*Math.sin(u*25)+3*Math.cos(u*61));
   const z=-52+(dz+52)*u+arc*(7*Math.cos(u*25)+5*Math.sin(u*58));
   return [x,W.surfaceElevation(origin.x+x,origin.y+z)-obj.position.y+.95,z];
  });
  cable(lead,.78,0xca6129,78);
  for(const i of [12,28,40]){
   const [x,y,z]=lead[i];
   place(new T.TorusGeometry(5,.66,4,16),amber,x+4.71,y+.44,z,Math.PI/2);
   box(x,y,z,2.6,2.2,3.25,ink,0,-.77);
  }
  contact(-9,-4,72);
 }else if(id==='nest'){
  for(let i=0;i<28;i++){
   const a=2.4*i,r=18+3*Math.cos(4*i);
   box(Math.sin(a)*r,i*.29+1,Math.cos(a)*r,15,.9,1.85,[0x766656,0x94573c,0x806130,0x5e6247][i%4],.14,a,.2*Math.sin(i*3));
  }
  for(let i=0;i<4;i++)place(new T.TorusGeometry(9+i*1.24,.64,5,20),i===3?rust:amber,4,4+i,0,1.46,0,.14);
  ({light,part,pose}=wireNest(obj,b,mat));
  contact(0,0,61);
 }else if(id==='shelter'){
  serviceBay(obj,18,-13,72,44,74);
  crate(34,0,-39,32,18,23,rust);crate(32,18,-37,24,15,19,steel);crate(4,0,-39,20,16,21,amber);
  tube(11,26,2,4.3,53,steel);tube(11,4,2,10,12,ink);
  tube(11,66,2,5,12,ink);tube(11,81,2,1.25,24,steel);
  box(11,47,3,16,12,13,ink);box(11,47,10,13,7,.65,worn);
  ({light,pose}=relayPost(obj,b,mat));
  // Whoever signed off on the old watch left a kettle under the awning.
  tube(4,21.5,-39,5.7,9.2,0x3d6e79);
  tube(4,26.5,-39,4.98,1.07,steel);tube(4,27.6,-39,1.57,1.57,ink);
  cable([[-.9,22,-37],[-3,23,-36],[-5,27,-35]],1.41,steel);
  cable([[-1,23,-39],[-1.6,30,-39],[4,33,-39],[9.6,30,-39],[9,23,-39]],.6,ink);
  for(let i=0;i<2;i++)cable([[11,24,1],[24+i,3,0],[44,1,-7+i],[33,14,-29]],.72,ink);
  contact(11,1,47);contact(28,-29,90);
  // Put the guide lights along the open side of the canopy, in sight from
  // both approaches. The end of the cable runs on to the old rear mast.
  const wire=Array.from({length:9},(_,i)=>{
    // A wider gap at the mast keeps all nine lamps visible in the relay shot.
    const x=-43+i*97/8+(i>4?(8-i)*3:0),z=-2-i*11/8;
    const ground=W.surfaceElevation(origin.x+x,origin.y+z)-obj.position.y;
    if(!i)pole(x,z,ground+61);
    const y=ground+51+8*Math.cos(i*TAU/8);
    tube(x,y-1.5,z,2.83,1.47,ink);
    tube(x,y-3,z,1.85,2.44,steel);
    return [x,y,z];
  });
  cable(wire,.52,ink,24);
  const back=W.surfaceElevation(origin.x+67,origin.y-74)-obj.position.y;
  pole(67,-74,back+61);cable([wire[8],[60,50,-42],[67,back+59,-74]],.57,ink);
  bulbs=wire.map(([x,y,z])=>new T.Vector3(x,y-3.53,z).add(obj.position));
 }else if(id==='fish'){
  pole(31,24,109);tube(31,95,24,1.28,38,ink,0,0,Math.PI/2);
  for(let j=0;j<5;j++)tube(15+j*8,95,24,.55,24-j*2,ivory,Math.PI/2);
  crate(35,0,12,27,17,16,steel);crate(38,17,14,19,12,14,rust);
  cable([[31,100,24],[25,70,18],[42,37,16],[38,24,18]],.38,ink);
  light=buoy(obj,31,110,24,mat.mint);contact(32,11,64);
  box(22,14,19,1.8,25,1.8,ink);box(22,2,19,9,2,8,steel);
  const write=register(obj,mat);
  pose=(s,age,t,near,reduced)=>{
   write(s,age,t,near);
   light.scale.y=1+(reduced?0:.08*Math.sin(t*3.6))+.61*knocks(age.signed-1.98);
  };
 }
 b.finish();delete obj.kit;
 return {obj,part,light,id,pose,bulbs};
}

function weatherFX(root,W,mat){
 const start=Array.from({length:390},(_,i)=>[Math.sin(i*61.31)*410,Math.sin(i*7.193)*235+250,Math.sin(i*195.2)*385]);
 const pos=new T.BufferAttribute(new Float32Array(start.length*6),3);
 const geo=new T.BufferGeometry();geo.setAttribute('position',pos);pos.setUsage(T.DynamicDrawUsage);
 const mist=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc7edfc,transparent:true,opacity:.23,depthWrite:false}));
 mist.frustumCulled=false;root.add(mist);
 const motes=new T.InstancedMesh(new T.RingGeometry(.91,1,13),new T.MeshBasicMaterial({color:0xc2deed,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide}),20);
 motes.frustumCulled=false;root.add(motes);
 const m=new T.Object3D();m.rotation.x=-Math.PI/2;
 return (u,t,rain,low,reduced)=>{
   motes.visible=mist.visible=rain>.06&&!reduced&&!u.flight;
   if(!mist.visible)return;
   const n=low?130:start.length,y=W.surfaceElevation(u.x,u.y);
   geo.setDrawRange(0,n*2);mist.position.set(u.x,y,u.y);mist.material.opacity=.20*rain;
   for(let i=0;i<n;i++){
     const a=start[i],x=((a[0]-u.x+t*23)%820+1230)%820-410,z=((a[2]-u.y-t*8)%770+1155)%770-385;
     const h=((a[1]-t*254)%500+500)%500-9;
     pos.setXYZ(i*2,x,h,z);pos.setXYZ(i*2+1,x-1.2,h+10,z+.4);
   }
   pos.needsUpdate=true;
   motes.count=low?6:20;
   for(let i=0;i<motes.count;i++){
     const p=(i*.31+t*1.08)%1,x=1750+Math.sin(i*9.47)*112,z=9220+Math.cos(i*4.1)*187;
     m.position.set(x,W.surfaceElevation(x,z)+.68,z);m.scale.setScalar(.4+8*p);m.updateMatrix();motes.setMatrixAt(i,m.matrix);
   }
   motes.instanceMatrix.needsUpdate=true;
 };
}

export function createValleyScenery(scene,W,points){
 const root=new T.Group();root.name='K-09 / the second knock';scene.add(root);
 const feather=glowDisk(1.7);
 const mat={
   metal:new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.63}),
   ink:new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:1}),
   spill:new T.MeshBasicMaterial({color:0x67f7dd,map:feather,transparent:true,depthWrite:false,opacity:.42,blending:T.AdditiveBlending}),
   orange:new T.MeshBasicMaterial({color:0xffad52,toneMapped:false}),
   mint:new T.MeshBasicMaterial({color:0x71ffdf,toneMapped:false}),
   contact:new T.MeshBasicMaterial({color:0x141211,map:feather,transparent:true,depthWrite:false,opacity:.81}),
   patch:new T.PlaneGeometry(1,1)
 };
 const group=['aman','box','nest','shelter','fish'].map(id=>buildSite(id,points[id],W,mat,points));
 group.forEach(({obj})=>root.add(obj));
 const sky=weatherFX(root,W,mat);
 const ping=new T.Mesh(new T.RingGeometry(.966,1,48),new T.MeshBasicMaterial({color:0x93fdf6,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
 ping.rotation.x=-Math.PI/2;root.add(ping);
 const lamps=new T.InstancedMesh(new T.SphereGeometry(2.1,8,6),mat.mint,9);lamps.frustumCulled=false;root.add(lamps);
 const shelter=group.find(site=>site.id==='shelter');
 // Illuminate outwards from the relay with one instanced draw.
 const order=[4,3,5,2,6,1,7,0,8];
 order.forEach((n,i)=>lamps.setMatrixAt(i,new T.Matrix4().setPosition(shelter.bulbs[n])));
 const clock=storyClock();
 function update(o,camera,low){
   const u=o.unit,state=o.valley.story,t=o.now/1000;
   root.visible=!W.cave&&!W.interior&&!o.fireCourse?.active&&!o.combat?.trial;
   const performanceTime=o.valley.actors?.presentation??t;
   const age=clock(state,performanceTime,root.visible&&!o.reduced);
   if(!root.visible)return 0;
   const rain=o.valley.rainAt(u);
   sky(u,t,rain,low,o.reduced);
   for(const {obj,pose} of group){
     const dx=obj.position.x-u.x,dz=obj.position.z-u.y,d2=dx*dx+dz*dz;
     obj.visible=d2<(low?810000:2304000);
     if(!obj.visible)continue;
     const near=d2<(low?360*360:570*570);
     pose(state,age,performanceTime,near,o.reduced);
   }
   lamps.visible=state.signal==='public'&&shelter.obj.visible;
   lamps.count=lamps.visible?Math.min(9,1+2*Math.floor(Math.max(0,age.signal-.41)/.19)):0;
   const lure=o.combat?.lurePoint;
   const src=lure||((o.valley.pulse>0)&&o.valley.pulsePoint);
   ping.visible=!!src;
   if(src){
     ping.position.set(src.x,W.surfaceElevation(src.x,src.y)+3,src.y);
     const phase=o.reduced?.48:((lure?lure.ttl:o.valley.pulse)*1.72)%1;
     ping.scale.setScalar(10+(lure?113:45)*(1-phase));ping.material.opacity=.2+.49*phase;
   }
   return rain;
 }
 function dispose(){
  root.removeFromParent();const material=new Set(),geo=new Set();
  root.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)material.add(o.material);if(o.isInstancedMesh)o.dispose();});
  for(const g of geo)g.dispose();
  feather.dispose();
  for(const m of material)m.dispose();
 }
 return {root,group,lamps,ping,update,dispose};
}
