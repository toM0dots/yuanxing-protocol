import * as T from './assets/ev01/three.module.mjs';
import {mergeGeometries} from './assets/ev01/BufferGeometryUtils.mjs';
import {cullStaticRanges} from './exo-render-optimization.mjs?v=20261220-frame118';

// Beyond the western escarpment. Only a handful of skyline pixels are lit by
// the relay at this distance, so all panel lights share one vertex attribute.
const tau=2*Math.PI,ink=0x172333,iron=0x384956,silver=0x83939e,ceramic=0xbbc6cb,
 amber=0xffaa50,ice=0x67e3ff,red=0xff5430;

function yard(name,material){
 const parts=[];
 function add(g,c,x,y,z,r=0,yaw=0,pitch=0){
  g.rotateX(pitch);g.rotateZ(r);g.rotateY(yaw);g.translate(x,y,z);
  const color=new T.Color(c),power=c===ice||c===amber||c===red?1:0;
  const data=new Float32Array(g.attributes.position.count*4);
  for(let i=0;i<data.length;i+=4){
   data[i]=color.r;data[i+1]=color.g;data[i+2]=color.b;data[i+3]=power;
  }
  g.setAttribute('paint',new T.BufferAttribute(data,4));
  parts.push(g);
 }
 const box=(x,y,z,w,h,d,c,r,yaw,p)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,r,yaw,p);
 function span(x,y,u,v,z,w,d,c){
  box((x+u)/2,(y+v)/2,z,Math.hypot(x-u,y-v),w,d,c,Math.atan2(v-y,u-x));
 }
 function finish(){
  const g=mergeGeometries(parts,false);
  for(const p of parts)p.dispose();
  const m=new T.Mesh(g,material);m.name=name;return m;
 }
 return {box,span,add,finish};
}

function relay(material){
 const {box,span,add,finish}=yard('EV–04 / Equatorial transfer ring',material);
 // The rear rail is continuous. Colour and spacing distinguish the service
 // bridges, collector coils and the bright inner guidance strip.
 const y=723,r=369;
 for(const [rad,width,z,c] of [[r,21,0,iron],[r+29,5,-12,ink],[r-24,6,8,ink],[r-29,3,9,amber]]){
  add(new T.TorusGeometry(rad,width,6,96),c,0,y,z);
 }
 function rim(a,radius,z,width,h,depth,c){
  box(radius*Math.cos(a),y+radius*Math.sin(a),z,width,h,depth,c,a);
 }
 for(let i=0;i<64;i++){
  const a=i*tau/64;
  rim(a,r,12,32,34,34,i%3===1?silver:iron);
  rim(a,r+5,30,9,22,4,ink);
  if(i%2===0)rim(a,r+22,0,28,6,32,ink);
  if(i%4!==0)rim(a,r-20,25,5,25,7,i%7===0?ice:amber);
  if(i%8)continue;
  rim(a,r,21,86,34,49,ink);
  rim(a,r+8,41,63,26,14,silver);
  rim(a,r,50,21,28,6,iron);
  rim(a,r,54,11,17,4,amber);
  rim(a,r+56,-8,53,3,6,silver);
  rim(a,r+84,-8,6,6,6,red);
 }
 // An offset spindle, suspension ties, truss legs and maintenance docks.
 for(const s of [-1,1]){
  span(s*415,113,s*334,y-129,-6,35,51,ink);
  span(s*556,119,s*376,y-87,-24,14,20,iron);
  span(s*190,311,s*300,y-192,11,28,41,ink);
  span(s*365,y+25,s*13,y+396,-18,2.4,3,silver);
  span(s*144,301,s*21,y-94,18,3,3,silver);
  box(s*14,y-104,-10,8,970,16,silver);
  box(s*9,y+435,-10,4,120,5,iron);
  box(s*9,y+496,-10,6,6,6,ice);
  box(s*15,y-144,0,4,214,6,amber);
  for(let j=0;j<8;j++)box(s*17,y-36+j*24,0,9,8,8,j%3?iron:ice);
  box(s*664,367,6,602,38,44,ink);
  box(s*664,385,6,604,6,48,silver);
  for(let j=0;j<26;j++)box(s*(376+j*23),364,30,12,4,6,j%6?amber:ice);
 }
 box(0,362,0,1220,59,82,iron);
 box(0,398,0,298,21,148,ink);
 box(0,447,0,113,105,83,ink);
 box(0,463,45,22,139,14,amber);
 for(let i=0;i<77;i++){
  const x=67*(i-38),k=Math.abs(Math.sin(i*38.74)),a=Math.abs(x);
  const height=242+177*k*k+(i%8===0?138:0)-Math.min(a*.048,150);
  const z=-180+(i%5)*41;
  box(x,height/2,z,62+k*45,height,125,i%2?iron:ink);
  box(x,height-11,z,80+k*47,22,139,ink);
  box(x,height-5,z+71,56*k+6,5,6,i%6?amber:ice);
  // Open service floors and intermittent lights break up the silhouettes.
  const face=z+74;
  box(x,height-28,face,56,12,9,iron);
  box(x-15,height-27,face+5,18,3.6,4,amber);
  if(i%2===0){
   box(x+19,height-72,face,9,129,15,silver);
   box(x+19,height-61,face+9,3.6,49,3,ice);
  }
  if(i%3===0){
   box(x,height+32,z,6,64,7,iron);
   box(x,height+65,z,7,6,7,red);
   box(x,height-67,z+65,6,73,10,ice);
  }
 }
 // The transfer port sits in the bedrock. Buttresses and broken basalt
 // follow the skyline, and the eastern wing bends back outside the map.
 for(let i=-20;i<=20;i++){
  const x=i*143,a=Math.abs(x),n=Math.sin(i*84.71)*.5+.5;
  const spire=Math.max(0,1-Math.abs(a-1350)/685);
  const h=280+n*113+spire*(142+583*n*n),y0=-318;
  const g=new T.CylinderGeometry(27+n*65,238,h-y0,8,4);
  const p=g.attributes.position;
  for(let j=0;j<p.count;j++){
   const u=p.getX(j),v=p.getY(j),w=p.getZ(j),t=v/(h-y0)+.5;
   const joint=Math.sin(u*.021+w*.024+i*79);
   p.setXYZ(j,u*(1+.22*joint)+t*t*(n-.5)*169,v+joint*35,w+.32*u*joint);
  }
  g.computeVertexNormals();add(g,i%2?iron:ink,x,(h+y0)*.5,-279);
  if(i%3!==0){
   const top=270+n*50;
   add(new T.CylinderGeometry(71,182,top+135,8),iron,x,(top-135)/2,116);
   box(x,top,112,160,18,142,ink);
   box(x,top,185,130,4,4,amber);
   for(let j=0;j<5;j++)box(x-48+j*24,top-23,176,12,5,4,j===3?ice:amber);
  }
 }
 // Continuous retaining wall behind the separate loading platforms.
 // The skirt extends below the valley floor even at flight altitude.
 box(0,-184,65,5810,832,263,ink);
 for(let j=-18;j<=18;j++){
  const x=j*151;
  box(x,92,210,134,268+42*Math.sin(j*3.5),42,j%3?iron:ink);
  box(x,194,234,87,4,6,j%5?amber:ice);
  box(x+29,98,233,16,177,5,ink);
 }
 const m=finish();m.position.set(-675,0,7530);m.rotation.y=.93;
 const p=m.geometry.attributes.position;
 for(let j=0;j<p.count;j++){
  const a=Math.max(0,p.getX(j)-650);
  p.setXYZ(j,p.getX(j)-a*.43,p.getY(j),p.getZ(j)-a*.92);
 }
 m.geometry.computeVertexNormals();return cullStaticRanges(m,48);
}

function courier(material){
 const {box,span,add,finish}=yard('K–09 / unmanned orbital courier',material);
 box(0,0,0,104,12,29,ink);
 box(12,7,0,49,10,23,iron);
 box(16,13,0,34,4,14,ceramic);
 box(49,1,0,28,7,18,ceramic,-.11);
 box(-18,3,0,37,20,34,silver);
 for(const s of [-1,1]){
  span(-17,1,-39,26,s*12,7,4,iron);
  box(-8,1,s*29,21,5,45,iron,0,s*.65);
  box(-19,-2,s*43,52,12,11,silver);
  box(-32,-3,s*43,23,9,13,ink);
  box(-46,-3,s*43,5,6,9,ice);
  box(-13,0,s*49,7,4,3,red);
  box(22,8,s*12,14,3,3,amber);
  box(-49,0,s*9,7,9,11,ice);
  add(new T.CylinderGeometry(.18,2.24,76,5),ice,-86,0,s*9,Math.PI*.5);
 }
 return finish();
}

export function createOrbitalTraffic(scene,world){
 // One opaque pass per moving silhouette. This distant layer needs a longer
 // aerial perspective than local terrain, especially on low graphics.
 const material=new T.ShaderMaterial({
  uniforms:{haze:{value:new T.Color(0x718ca4)}},
  vertexShader:`
  attribute vec4 paint;
  uniform vec3 haze;
  varying vec3 radiance;
  void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   vec3 n=normalize(mat3(modelMatrix)*normal);
   float sun=max(0.,dot(n,normalize(vec3(-.66,.44,-.62))));
   float skylight=.31+.215*n.y;
   vec3 lit=paint.rgb*(vec3(.72,.88,1.)*skylight+vec3(1.26,.77,.41)*sun);
   vec3 glow=paint.rgb*2.25;
   float r=distance(p.xyz,cameraPosition);
   float low=1.-smoothstep(240.,690.,p.y);
   float fog=clamp(smoothstep(0.,6650.,r)*.32+.15*low+.36*(1.-smoothstep(-260.,190.,p.y)),0.,1.);
   radiance=mix(mix(lit,glow,paint.w),haze,fog*(1.-.65*paint.w));
   radiance=mix(radiance,haze,smoothstep(4100.,6950.,r));
   gl_Position=projectionMatrix*viewMatrix*p;
  }`,
  fragmentShader:`
  varying vec3 radiance;
  void main(){
   gl_FragColor=vec4(radiance,1.);
   #include <colorspace_fragment>
  }`
 });
 const root=new T.Group(),station=relay(material),lead=courier(material),wing=lead.clone();
 root.name='EV–04 / western range';
 wing.scale.setScalar(.62);root.add(station,lead,wing);scene.add(root);
 const ships=[lead,wing];
 function update(o,camera){
  const p=camera.position;
  root.visible=!world.interior&&!world.cave&&Math.hypot(p.x+675,p.z-7530)<6360;
  if(!root.visible)return;
  material.uniforms.haze.value.copy(scene.fog.color);
  const t=o.reduced?0:o.now*.000041;
  // A continuous loop keeps the pair aloft, well clear of surface encounters.
  for(let i=0;i<ships.length;i++){
   const ship=ships[i],offset=i*.14;
   const a=t+offset-1.19;
   ship.position.set(1230+1730*Math.sin(a),801+93*Math.sin(a*2)+offset*510,8180-1640*Math.cos(a));
   ship.rotation.set(.18*Math.sin(a),-a,.067*Math.cos(a*2));
  }
 }
 return {root,update,dispose(){scene.remove(root);material.dispose();station.geometry.dispose();lead.geometry.dispose();}};
}

// Moisture around a field lamp scatters light just outside its cage. Use
// the fixtures' authored centres. A single draw covers the entire route.
export function lightBeacons(site,network){
 const plates=[];
 for(const source of [site,network])source?.traverse(n=>{
  for(const f of n.userData.fixtures||[]){
   plates.push(f.x,f.coreZ,f.y,f.height);
  }
 });
 if(!plates.length)return;
 const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
 geometry.instanceCount=plates.length/4;
 geometry.setAttribute('beacon',new T.InstancedBufferAttribute(new Float32Array(plates),4));
 const material=new T.ShaderMaterial({
  transparent:true,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec4 beacon;
   varying vec2 offset;
   varying float strength;
   void main(){
    vec4 q=modelViewMatrix*vec4(beacon.xyz,1.);
    strength=smoothstep(34.,96.,-q.z)*(1.-smoothstep(710.,1550.,-q.z));
    offset=position.xy*2.;
    q.xy+=position.xy*beacon.w*vec2(1.43,1.68)*strength;
    q.z+=.191*beacon.w;
    gl_Position=projectionMatrix*q;
   }`,
  fragmentShader:`
   varying vec2 offset;
   varying float strength;
   void main(){
    float r=dot(offset,offset);
    float core=exp(-39.*r)*.58+exp(-5.*r)*.29;
    float streak=exp(-abs(offset.y)*58.-offset.x*offset.x*3.)*.27;
    gl_FragColor=vec4(.135,.81,1.,(core+streak)*strength);
    #include <colorspace_fragment>
   }`
 });
 material.userData.skipDepthPrepass=true;
 const vapor=new T.Mesh(geometry,material);
 vapor.name='K–09 / blue marker scatter';
 vapor.frustumCulled=false;vapor.userData.cameraIgnore=true;
 vapor.raycast=()=>{};
 (network||site).add(vapor);return vapor;
}
