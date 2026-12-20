import * as T from './assets/ev01/three.module.mjs';
import {applyPackedPBR} from './exo-packed-materials.mjs?v=59';

// Real CC0 scan detail on the UV-mapped Blender armor; the art palette stays authored.
export function applyAegisSurface(root,maps){
 if(surfaces.has(root))return surfaces.get(root).count;
 const state={soil:{value:new T.Color(0x906c4c)},exposure:{value:new T.Vector4(.17,.04,0,1)},target:new T.Color(),x:Infinity,z:Infinity,ground:null,power:0,wet:0,travel:null,dust:.17,count:0};
 surfaces.set(root,state);
 const catalog=new Map();
 root.traverse(o=>{if(o.isMesh&&o.material?.name?.startsWith('Vanguard_'))catalog.set(o.material.name.slice(9),o.material);});
 if(catalog.size>=10&&root.getObjectByName('Armor_chest'))fitPeregrine(root,catalog,state);
 const seen=new Set();root.traverse(o=>{
  if(!o.isMesh||!o.material||Array.isArray(o.material))return;
  const m=o.material;
  if(m.name.startsWith('Vanguard_')&&!/_(Seal|Optics|Marking)$/.test(m.name))bakeEdges(o.geometry);
  if(seen.has(m))return;
  seen.add(m);m.envMapIntensity=.5;m.dithering=true;
  if(m.name.startsWith('Vanguard_')){
   if(m.name==='Vanguard_Optics')state.optics=m;
   finishArmor(m,maps,state);return;
  }
  const field=m.name.startsWith('Field_');
  if(!(field||m.name.startsWith('Strike_'))||/Optics|Reactor|JointSeal|Field_Seal|Field_Status/.test(m.name))return;
  // The Blender armor already has UVs. Use the scan's worn paint variation as
  // well as its relief, while retaining each authored armor material's identity.
  m.map=maps['panel-color'];m.normalMap=maps['panel-normal'];m.roughnessMap=maps['panel-rough'];m.normalScale=new T.Vector2(field?.16:.22,field?.16:.22);
  // The field chassis owns its subdued olive/steel palette in the source GLB.
  // Preserve those authored colors and metalness values through runtime wear.
  if(!field){
   if(/Ceramic/.test(m.name)){m.color.setHex(0xaab6b5);m.metalness=.22;}
   if(/Graphite/.test(m.name)){m.color.setHex(0x52616b);m.metalness=.38;}
   if(/Titanium/.test(m.name)){m.color.setHex(0x7e8d91);m.metalness=.72;}
  }
  m.roughness=field?Math.max(m.roughness,.76):/Ceramic|Edge/.test(m.name)?.86:.76;
  m.userData.minimumRoughness=field?(/Paint|Edge/.test(m.name)?.62:/Steel/.test(m.name)?.4:/Oxide/.test(m.name)?.66:.5):/Ceramic|Edge/.test(m.name)?.62:/Titanium/.test(m.name)?.4:.55;
  const compile=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{compile.call(m,s,r);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec4 armorScan=texture2D(map,vMapUv);
float armorWear=dot(armorScan.rgb,vec3(.2126,.7152,.0722));
diffuseColor.rgb*=${field?'clamp(.76+sqrt(max(armorWear,0.))*.78,.72,1.18)':'clamp(.65+sqrt(max(armorWear,0.))*1.55,.65,1.22)'};`);};
  m.customProgramCacheKey=()=> field?'aegis-field-paint-v74':'aegis-weathered-paint-v73';
  applyPackedPBR(m);m.needsUpdate=true;
 });state.count=seen.size;return seen.size;
}

const surfaces=new WeakMap();
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));

// Blender splits normal and UV seams into coincident vertices. The variance of
// the incident normals identifies actual hard corners without making every
// diagonal in a triangulated plate look like a scratch. The second channel is
// immutable rest-pose height on this particular rig, so grit sticks to a boot
// even when the pilot lifts it. Two bytes per vertex, no extra texture fetch.
function bakeEdges(g){
 if(g.attributes.armorEdge)return;
 const p=g.attributes.position,n=g.attributes.normal;if(!p||!n)return;
 const keys=new Map(),bins=new Uint32Array(p.count),normalSum=new Float32Array(p.count*4);
 const packed=new Uint8Array(p.count*2);
 for(let i=0;i<p.count;i++){
  const key=Math.round(p.getX(i)*2048)*4294967296+Math.round(p.getY(i)*2048)*65536+Math.round(p.getZ(i)*2048);
  let j=keys.get(key);
  if(j===undefined){j=keys.size*4;keys.set(key,j);}
  bins[i]=j;normalSum[j]+=n.getX(i);normalSum[j+1]+=n.getY(i);normalSum[j+2]+=n.getZ(i);normalSum[j+3]++;
 }
 for(let i=0;i<p.count;i++){
  const j=bins[i],s=normalSum;
  const variance=1-(s[j]**2+s[j+1]**2+s[j+2]**2)/(s[j+3]**2);
  packed[i*2]=Math.round(255*clamp(variance*3.9));
  packed[i*2+1]=Math.round(255*clamp((2.52-p.getY(i))/2.22));
 }
 g.setAttribute('armorEdge',new T.BufferAttribute(packed,2,true));
}

function finishArmor(m,maps,state){
 const type=m.name.slice(9),painted=/^(Armor|Edge|Navy|Red)$/.test(type);
 m.envMapIntensity=painted?.93:1.06;
 // Ceramic search-and-rescue panels over a dark pressure frame.
 const finish={Armor:0xe5ebec,Edge:0xf0e8d2,Navy:0x293d53,Red:0xe65c1d,
  Frame:0x3d4b56,Steel:0x84939b,Gold:0xff8b23,Marking:0xfff2d4,Optics:0x60f3ff};
 if(finish[type])m.color.setHex(finish[type]);
 if(type==='Armor'||type==='Edge')m.metalness=.25;
 if(type==='Optics')m.emissive.setHex(0x38e5ff);
 if(type==='Seal'){m.roughness=.83;return;}
 if(type==='Marking'){m.roughness=.64;return;}
 if(type==='Optics'){m.roughness=.24;return;}
 const floors={Armor:.40,Edge:.35,Navy:.41,Frame:.54,Steel:.26,Red:.41,Gold:.31};
 m.userData.minimumRoughness=floors[type]??.4;
 m.map=maps['panel-color'];m.normalMap=maps['panel-normal'];m.roughnessMap=maps['panel-rough'];
 const relief=painted?.14:.09;
 m.normalScale=new T.Vector2(relief,relief);
 // Equipment added after the chassis uses the same materials and its own
 // coordinate system. A neutral default keeps it outside the boot masks.
 m.defaultAttributeValues={...m.defaultAttributeValues,armorEdge:[0,0]};
 const compile=m.onBeforeCompile;
 m.onBeforeCompile=(s,r)=>{
  compile.call(m,s,r);
  s.uniforms.armorSoil=state.soil;s.uniforms.armorExposure=state.exposure;
  const local='varying vec3 armorLocal; varying vec2 panelProfile;\n';
  s.vertexShader='attribute vec2 armorEdge;\n'+local+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\narmorLocal=position;panelProfile=armorEdge;');
  s.fragmentShader=local+'uniform vec3 armorSoil; uniform vec4 armorExposure;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec4 armorScan=texture2D(map,vMapUv);
float armorWear=dot(armorScan.rgb,vec3(.2126,.7152,.0722));
float armorFiber=clamp(armorWear*5.0,0.,1.);
float abrasionBand=.47+.53*smoothstep(.31,.94,sin(dot(armorLocal,vec3(4.7,7.1,3.1)))*.5+.5);
float panelBreak=smoothstep(.43,.97,panelProfile.x);
float edgeChips=panelBreak*(.12+smoothstep(.42,.89,armorFiber)*.67)*abrasionBand;
float scratchMask=smoothstep(.175,.42,armorWear)*.12;
float panelDust=armorExposure.x*smoothstep(.14,.99,panelProfile.y+(.48-armorFiber)*.17)*(.54+.42*armorFiber);
float panelWet=armorExposure.y*(.16+.84*panelProfile.y);
diffuseColor.rgb*=clamp(.83+sqrt(max(armorWear,0.))*.61,.83,1.13);
diffuseColor.rgb*=(1.-scratchMask*abrasionBand);
diffuseColor.rgb=mix(diffuseColor.rgb,${painted?'vec3(.25,.275,.294)':'vec3(.20,.226,.25)'},edgeChips*${painted?'.84':'.35'});
diffuseColor.rgb=mix(diffuseColor.rgb,armorSoil,panelDust*.80)*(1.-panelWet*.16);`);
  // Run after the normal/roughness sample has been unpacked. Exposed
  // substrate is more metallic, road dust is diffuse, rain darkens enamel.
  s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
metalnessFactor=mix(metalnessFactor,.79,edgeChips)*(1.-.84*panelDust);
roughnessFactor=clamp(roughnessFactor+panelDust*.39+scratchMask*.46-edgeChips*.14-panelWet*.15,.19,.93);`);
 };
 m.customProgramCacheKey=()=> 'echo9-per-plate-weather-v114-'+(painted?'paint':'metal');
 applyPackedPBR(m);m.needsUpdate=true;
}

// Per-unit state. No geometry/material updates occur while the pilot moves.
export function updateAegisSurface(root,u,world,weather=.26,dt=1/60,low=false){
 const s=surfaces.get(root);if(!s||!u)return;
 const d=clamp(dt,0,.1),outside=!world?.interior&&!world?.cave;
 const air=(u.altitude||0)>12;
 const travelled=s.travel===null?0:clamp((u.distance||0)-s.travel,0,20);
 s.travel=u.distance||0;
 const drive=clamp(Math.max(Math.hypot(u.vx||0,u.vy||0),travelled/Math.max(d,.001))/180);
 const sector=!outside?'shelter':'open';
 if(s.ground!==sector||Math.abs(u.x-s.x)+Math.abs(u.y-s.z)>(low?90:40)){
  s.x=u.x;s.z=u.y;s.ground=sector;
  const b=outside?world.biome?.(u.x,u.y):null;
  s.meadow=clamp((b?.grass||0)*.87+(b?.woods||0)*.26);
  s.snow=outside?clamp(((world.elevation?.(u.x,u.y)||0)-590)/460):0;
  s.ash=outside?clamp(((typeof weather==='number'?weather:weather?.ash??.26)-.37)/.46):0;
 }
 const rain=outside?clamp((weather?.rain||0)+s.meadow*.39):0;
 const targetDust=outside&&!air?clamp(.28+drive*.43+.22*s.ash+.16*s.snow-rain*.22):.055;
 const wetTarget=air?.01:rain*(.45+.55*drive);
 s.dust+=(targetDust-s.dust)*(1-Math.exp(-d*(targetDust>s.dust?.65:.17)));
 s.wet+=(wetTarget-s.wet)*(1-Math.exp(-d*(wetTarget>s.wet?1.9:.32)));
 s.power+=((air?1:drive*.55)-s.power)*(1-Math.exp(-d*6.2));
 if(outside&&!air){
  s.target.setRGB(.30-.18*s.meadow,.172-.079*s.meadow,.077-.036*s.meadow);
  s.target.lerp(ashColor,s.ash).lerp(snowColor,s.snow);
  s.soil.value.lerp(s.target,1-Math.exp(-d*.85));
 }
 s.exposure.value.set(s.dust,s.wet,s.power,low?0:1);
 if(s.optics)s.optics.emissiveIntensity=2.4+s.power*2.08;
 if(s.vanes)for(const vane of s.vanes)vane.rotation.z=-vane.userData.side*(.29+.34*s.power);
 if(s.whip)s.whip.rotation.x=.055*s.power;
 return s.exposure.value;
}
const ashColor=new T.Color(0x565153),snowColor=new T.Color(0xc5d4dd);


// Author parts in the GLB's shared bind coordinates. The original pivots,
// IK sole contacts and weapon sockets remain authoritative. All pieces use
// indexed geometry and exactly the same material objects as the base shell.
function kit(frames,parent,materials,name){
 const bins=new Map();
 function face(type,a,b,c){
  let bin=bins.get(type);
  if(!bin){bin={p:[],n:[],uv:[],ix:[]};bins.set(type,bin);}
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  const d=Math.hypot(x,y,z);if(d<1e-9)return;
  const side=Math.abs(x)>Math.max(Math.abs(y),Math.abs(z)),top=Math.abs(y)>Math.max(Math.abs(x),Math.abs(z));
  for(const v of [a,b,c]){
   bin.ix.push(bin.p.length/3);bin.p.push(...v);bin.n.push(x/d,y/d,z/d);
   bin.uv.push((side?v[2]:v[0])*.79,(top?v[2]:v[1])*.79);
  }
 }
 function shell(type,rings,cap=true){
  const n=rings[0].length;
  for(let k=1;k<rings.length;k++){
   const a=rings[k-1],b=rings[k];
   for(let j=0;j<n;j++){
    const h=(j+1)%n;face(type,a[j],a[h],b[h]);face(type,a[j],b[h],b[j]);
   }
  }
  if(cap)for(let j=1;j<n-1;j++){
   const a=rings[0],b=rings.at(-1);
   face(type,a[0],a[j+1],a[j]);face(type,b[0],b[j],b[j+1]);
  }
 }
 function box(type,x,y,z,w,h,d,angle=0,tilt=0){
  const cs=Math.cos(angle),sn=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
  shell(type,[-d/2,d/2].map(k=>[[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>{
   const u=(cs*a-sn*b)/2,v=(sn*a+cs*b)/2;
   return [x+u,y+ct*v-st*k,z+ct*k+st*v];
  })));
 }
 // Vertical plate stations. Each cross section has a narrow bevel around
 // both long edges and a separate depth for the intake and trailing faces.
 function plate(type,rows){
  shell(type,rows.map(([x,y,z,w,d])=>[
   [-.77,-1],[.77,-1],[1,-.73],[1,.73],[.77,1],[-.77,1],[-1,.73],[-1,-.73]
  ].map(([a,b])=>[x+a*w*.5,y,z-b*d*.5])));
 }
 function pipe(type,x,y,sections,n=12,cap=true){
  shell(type,sections.map(([z,r])=>Array.from({length:n},(_,i)=>{
   const a=(i+.5)*2*Math.PI/n;
   return [x+r*Math.cos(a),y+r*Math.sin(a),z];
  })),cap);
 }
 function rod(type,x,z,rows,n=8){
  shell(type,rows.map(([y,r])=>Array.from({length:n},(_,i)=>{
   const a=(i+.5)*2*Math.PI/n;
   return [x+r*Math.cos(a),y,z-r*Math.sin(a)];
  })));
 }
 function serial(x,y,z,f){
  const w=f*.56,t=f*.118;
  for(const s of [-1,1]){
   const center=x+s*w*.68;
   box('Marking',center+w*.44,y,z,t,f,t*.25);
   box('Marking',center-w*.44,y+(s===1?f*.21:0),z,t,s===1?f*.58:f,t*.25);
   for(const offset of (s<0?[-.45,.45]:[-.045]))box('Marking',center,y+offset*f,z,w*.92,t,t*.23);
  }
 }
 frames.push(()=>{
  for(const [type,bin] of bins){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(bin.p,3));
   g.setAttribute('normal',new T.Float32BufferAttribute(bin.n,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(bin.uv,2));g.setIndex(bin.ix);
   const m=new T.Mesh(g,materials.get(type));m.name='Peregrine / '+name+' / '+type;
   m.castShadow=m.receiveShadow=true;parent.add(m);
  }
 });
 function whip(type,rows){
  shell(type,rows.map(([x,y,z,r])=>Array.from({length:7},(_,i)=>{
   const a=(i+.5)*2*Math.PI/7;return [x+r*Math.cos(a),y,z-r*Math.sin(a)];
  })));
 }
 return {box,plate,pipe,rod,serial,whip};
}

function fitPeregrine(root,materials,state){
 const frames=[],chest=root.getObjectByName('Armor_chest');
 const shell=kit(frames,chest,materials,'Recovery pack');
 state.vanes=[];
 const helmet=kit(frames,root.getObjectByName('Armor_head'),materials,'Pilot cowl');
 helmet.plate('Navy',[[0,6.01,-.492,.148,.113],[0,6.095,-.51,.294,.134],[0,6.217,-.48,.341,.158],[0,6.269,-.459,.205,.118]]);
 for(let i=0;i<3;i++)helmet.box('Steel',0,6.085+i*.051,-.579+i*.005,.169+i*.019,.016,.028);
 helmet.box('Navy',0,6.347,.431,.456,.161,.079);
 helmet.box('Armor',0,6.348,.469,.397,.12,.025);
 helmet.box('Frame',0,6.097,.395,.245,.097,.052);
 for(const sign of [-1,1]){
  helmet.box('Frame',sign*.167,6.314,-.469,.307,.115,.082,sign*.143);
  helmet.box('Optics',sign*.155,6.315,-.514,.228,.047,.023,sign*.129);
  helmet.box('Edge',sign*.182,6.391,-.493,.316,.039,.073,sign*.163);
  helmet.box('Steel',sign*.161,6.348,.493,.032,.037,.013);
  helmet.box('Gold',sign*.045,6.101,.426,.028,.039,.019);
  helmet.plate('Armor',[[sign*.247,6.041,-.172,.058,.236],[sign*.288,6.133,-.188,.126,.408],[sign*.327,6.277,-.208,.087,.358]]);
  helmet.plate('Navy',[[sign*.323,6.223,.12,.124,.22],[sign*.49,6.928,.28,.105,.134],[sign*.775,7.644,.585,.027,.056]]);
  helmet.plate('Red',[[sign*.44,6.667,.234,.171,.174],[sign*.527,6.945,.342,.123,.13]]);
  helmet.box('Optics',sign*.159,6.365,.491,.131,.043,.041);
  // Paired chest load paths leave the original central beacon uncovered.
  shell.plate('Armor',[[sign*.457,5.147,-.639,.402,.211],[sign*.492,5.312,-.703,.615,.207],
    [sign*.476,5.509,-.68,.705,.21],[sign*.405,5.599,-.547,.501,.18]]);
  shell.box('Frame',sign*.511,5.304,-.808,.442,.142,.059,sign*.04);
  for(let j=-2;j<=2;j++)shell.box(j===-2?'Gold':'Steel',sign*(.507+j*.073),5.297,-.846,.039,.097,.041,sign*.266);
  shell.box('Edge',sign*.433,5.521,-.766,.576,.063,.071,sign*.18);
 }
 // A welded spine ties both original turbine cowls to the thorax. The
 // inspection window and number plate remain clear from the chase camera.
 shell.plate('Frame',[[0,4.35,1.014,.354,.21],[0,4.54,1.138,.55,.323],[0,5.557,1.101,.58,.381],[0,5.8,1.018,.413,.29]]);
 shell.plate('Armor',[[0,4.92,1.243,.402,.184],[0,5.008,1.295,.506,.196],[0,5.546,1.251,.505,.257],[0,5.68,1.159,.381,.242]]);
 shell.box('Navy',0,5.294,1.39,.412,.391,.063);
 shell.serial(0,5.307,1.427,.228);
 shell.box('Gold',0,5.031,1.405,.354,.079,.035);
 for(let i=0;i<5;i++)shell.box('Seal',(i-2)*.062,5.029,1.427,.026,.074,.014,-.31);
 shell.box('Seal',0,4.741,1.31,.312,.314,.112);
 for(let i=-1;i<=1;i++)shell.box('Optics',i*.075,4.74,1.375,.039,.15,.029);
 shell.box('Red',0,5.651,1.277,.19,.031,.082);
 for(const side of [-1,1]){
  const tag=side>0?'L':'R',x=.55*side,y=4.707;
  // A short articulated radiator mast, behind the original shoulder pods.
  const vane=new T.Group(),base=new T.Group();
  vane.name='Peregrine radiator '+tag;vane.userData.side=side;
  vane.scale.y=.92;vane.rotation.z=-side*.29;
  vane.position.set(side*.674,5.262,1.016);base.position.copy(vane.position).negate();
  vane.add(base);chest.add(vane);state.vanes.push(vane);
  const fin=kit(frames,base,materials,'Radiator '+tag);
  fin.plate('Navy',[[.66*side,5.16,1.062,.25,.423],[.73*side,5.66,1.003,.429,.501],
    [.933*side,6.389,1.223,.3,.463],[1.02*side,6.604,1.35,.215,.374]]);
  fin.plate('Armor',[[.702*side,5.476,1.149,.219,.312],[.758*side,5.723,1.176,.322,.322],
    [.953*side,6.412,1.357,.224,.267],[1.026*side,6.56,1.443,.11,.183]]);
  fin.plate('Edge',[[.895*side,6.21,1.357,.31,.154],[.946*side,6.356,1.408,.296,.159]]);
  fin.plate('Red',[[.937*side,6.355,1.429,.306,.131],[.97*side,6.403,1.452,.274,.126]]);
  fin.box('Optics',side*.799,5.855,1.398,.05,.4,.055,-side*.246,.295);
  fin.box('Frame',side*.733,5.669,1.324,.312,.109,.093);
  // The induction bell is recessed into a faceted housing. Nested rings
  // expose a cold turbine core and a concentric ceramic heat shield.
  shell.plate('Armor',[[x,4.358,1.02,.389,.349],[x,4.516,1.101,.547,.423],
    [x,5.526,.996,.604,.648],[x,5.674,.948,.491,.453]]);
  shell.pipe('Navy',x,y,[[1.169,.294],[1.321,.326],[1.364,.29]],12);
  shell.pipe('Steel',x,y,[[1.315,.327],[1.371,.298],[1.39,.262],[1.36,.242]],16,false);
  shell.pipe('Seal',x,y,[[1.339,.25],[1.375,.243]],16);
  shell.pipe('Optics',x,y,[[1.374,.222],[1.393,.203],[1.383,.17]],16,false);
  shell.pipe('Steel',x,y,[[1.376,.166],[1.395,.126]],12,false);
  shell.pipe('Optics',x,y,[[1.38,.104],[1.398,.084]],12);
  shell.pipe('Frame',x,y,[[1.399,.051],[1.418,.04]],8);
  for(let j=0;j<6;j++){
   const a=j*Math.PI/3;
   shell.box('Frame',x+.183*Math.cos(a),y+.183*Math.sin(a),1.403,.113,.021,.028,a+.32);
  }
  shell.box('Seal',x,5.268,1.325,.444,.474,.076);
  for(let j=0;j<5;j++){
   const b=5.083+j*.087;
   shell.box(j===0?'Gold':'Steel',x,b,1.387,.391,.035,.13,0,-.39);
   if(j===2||j===3)shell.box('Optics',x,b+.039,1.373,.339,.017,.022);
  }
  // A recessed pair of ion vanes on each turbine cowling.
  for(const off of [-.081,.081]){
   shell.box('Frame',x+off,5.22,1.459,.139,.594,.073);
   shell.box('Optics',x+off,5.22,1.502,.066,.462,.036);
  }
  shell.plate('Edge',[[.842*side,4.682,1.015,.091,.281],[.89*side,4.981,1.081,.09,.412],[.847*side,5.446,1.063,.088,.439],[.74*side,5.639,1.016,.072,.323]]);
  shell.rod('Steel',.871*side,1.259,[[4.942,.028],[5.381,.028]]);
  for(const h of [4.985,5.35])shell.pipe('Frame',.876*side,h,[[1.248,.047],[1.307,.042]],8);
  // Shoulder guards clear the missile pod and pivot with each upper joint.
  const shoulder=kit(frames,root.getObjectByName('Armor_shoulder_'+tag),materials,'Pauldron '+tag);
  shoulder.plate('Armor',[[side*1.297,5.161,.365,.629,.17],[side*1.326,5.314,.374,.818,.397],
   [side*1.32,5.674,.289,.821,.594],[side*1.248,5.851,.148,.684,.445]]);
  shoulder.plate('Edge',[[side*1.674,5.32,.189,.136,.502],[side*1.673,5.607,.221,.179,.588],[side*1.548,5.797,.169,.177,.521]]);
  shoulder.box('Navy',side*1.314,5.471,.59,.49,.269,.073);
  if(side<0)shoulder.serial(side*1.314,5.465,.631,.172);
  else for(let j=-1;j<=1;j++)shoulder.box('Marking',side*1.314+j*.111,5.465,.631,.059,.173,.019,-.36);
  shoulder.box('Red',side*1.332,5.269,.557,.609,.073,.037);
  shoulder.pipe('Steel',side*1.611,5.518,[[.49,.081],[.606,.071]],10);
  shoulder.plate('Navy',[[side*1.322,5.274,-.405,.596,.149],[side*1.345,5.531,-.446,.725,.256],[side*1.287,5.802,-.318,.62,.222]]);
  shoulder.box('Red',side*1.344,5.437,-.592,.557,.045,.052,-side*.15);
  const arm=kit(frames,root.getObjectByName('Armor_forearm_'+tag),materials,'Service gauntlet '+tag);
  arm.plate('Armor',[[side*1.53,3.441,.107,.325,.203],[side*1.504,3.657,.167,.472,.261],[side*1.427,4.065,.118,.497,.282],[side*1.38,4.186,.103,.35,.192]]);
  arm.box('Frame',side*1.477,3.894,.294,.321,.207,.046,side*.082);
  for(let i=0;i<3;i++)arm.box('Steel',side*1.48,3.827+i*.061,.323,.239,.024,.024);
  arm.box('Edge',side*1.52,3.599,.276,.349,.091,.06,side*.082);
  const thigh=kit(frames,root.getObjectByName('Armor_thigh_'+tag),materials,'Thigh linkage '+tag);
  thigh.plate('Frame',[[side*.721,2.818,.251,.37,.118],[side*.708,3.094,.297,.469,.155],[side*.686,3.362,.261,.44,.102]]);
  for(const offset of [-.097,.097]){
   thigh.rod('Steel',side*.709+offset,.361,[[2.812,.042],[3.283,.042]]);
   thigh.rod('Seal',side*.709+offset,.366,[[3.074,.061],[3.313,.069]]);
   thigh.rod('Gold',side*.709+offset,.358,[[3.049,.052],[3.09,.052]]);
  }
  thigh.box('Navy',side*.699,3.266,.406,.393,.092,.106);
  // Paired exposed shock cylinders, compression gaiters and cross-braces.
  const leg=kit(frames,root.getObjectByName('Armor_shin_'+tag),materials,'Shock housing '+tag);
  const legX=side*.778;
  leg.plate('Navy',[[legX,.653,.267,.344,.233],[legX,.922,.399,.506,.324],
    [legX,1.77,.425,.524,.418],[legX,2.036,.223,.357,.318]]);
  for(const shift of [-.128,.128]){
   const a=legX+shift;
   leg.rod('Steel',a,.566,[[.911,.047],[1.64,.047]]);
   leg.rod('Frame',a,.569,[[.866,.068],[1.097,.078],[1.137,.06]]);
   leg.rod('Frame',a,.596,[[1.477,.073],[1.528,.093],[1.785,.084]]);
   for(let i=0;i<4;i++)leg.rod('Seal',a,.592,[[1.406+i*.043,.067],[1.425+i*.043,.079]]);
   leg.rod('Gold',a,.58,[[1.1,.069],[1.13,.069]]);
  }
  leg.box('Edge',legX,1.738,.674,.437,.116,.104);
  leg.box('Seal',legX,1.716,.728,.307,.061,.028);
  leg.box('Optics',legX,1.724,.749,.204,.018,.022);
  leg.box('Armor',legX,.948,.646,.462,.132,.081);
  leg.box('Red',legX,.886,.661,.322,.033,.078);
  for(const o of [-.17,.17])leg.pipe('Steel',legX+o,.957,[[.677,.046],[.713,.038]],8);
  // The original sole dimensions are used by leg IK and must remain exact.
  const foot=kit(frames,root.getObjectByName('Armor_foot_'+tag),materials,'Heel '+tag);
  foot.plate('Edge',[[.8*side,.131,.348,.542,.121],[.8*side,.272,.366,.563,.236],[.8*side,.455,.261,.411,.224]]);
  foot.box('Frame',.8*side,.273,.464,.402,.177,.113);
  foot.box('Red',.8*side,.283,.521,.328,.044,.015);
  for(let j=-2;j<=2;j++)foot.box('Seal',.8*side+j*.077,.172,.457,.031,.112,.112);
 }
 // A sprung copper whip is offset from the pack's service hatch.
 shell.rod('Frame',.467,.818,[[5.446,.087],[5.829,.071],[5.915,.047]]);
 const mast=new T.Group(),anchor=new T.Group();
 mast.position.set(.467,5.884,.818);anchor.position.copy(mast.position).negate();mast.add(anchor);chest.add(mast);
 mast.name='Peregrine antenna';state.whip=mast;
 const radio=kit(frames,anchor,materials,'Communications');
 radio.whip('Frame',[[.467,5.871,.818,.043],[.49,6.192,.838,.027],[.57,6.56,.891,.022],
  [.72,6.908,.961,.019],[.934,7.18,1.037,.017],[1.153,7.389,1.097,.014]]);
 radio.whip('Gold',[[1.1,7.341,1.083,.046],[1.171,7.409,1.101,.046]]);
 radio.whip('Optics',[[1.171,7.409,1.101,.042],[1.196,7.433,1.11,.031]]);
 for(const commit of frames)commit();
}
