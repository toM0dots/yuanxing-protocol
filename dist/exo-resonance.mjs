import * as T from './assets/ev01/three.module.mjs';

// Use the existing optics as transmitters. A single depth-tested patch of
// light follows the live circuit. No new light sources, textures or timers.
const GAP=610, REPLY=880, REACH=445;
const amber=0xff902c, mint=0x49f9e0, blue=0x4bdfff;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function scatter(scene){
 const material=new T.ShaderMaterial({
  transparent:true,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{tint:{value:new T.Color()},power:{value:0},wave:{value:0},answer:{value:0},gain:{value:0}},
  vertexShader:`
   varying vec2 uvLocal;
   varying float fade;
   void main(){
    vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    fade=smoothstep(32.,125.,-p.z);
    uvLocal=position.xy*2.;
    p.xy+=position.xy*length(modelMatrix[0].xyz);
    p.z+=8.;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec2 uvLocal;
   varying float fade;
   uniform vec3 tint;
   uniform float power,wave,answer,gain;
   void main(){
    float r=length(uvLocal);
    float lens=exp(-115.*r*r);
    float flare=exp(-62.*abs(uvLocal.y)-4.8*uvLocal.x*uvLocal.x);
    float fog=exp(-6.5*r*r);
    // A narrow pair of scattering fronts expands sideways; on a confirmed
    // reply the fronts broaden and close into a single, fading circle.
    float rim=abs(r-(.14+.73*wave));
    float spread=mix(.24,.73,answer);
    float arc=(1.-smoothstep(spread,spread+.32,abs(uvLocal.y)));
    arc*=smoothstep(0.,.12,wave)*(1.-smoothstep(.34,1.,wave));
    arc*=1.-smoothstep(.009,.048,rim);
    float alpha=power*(.92*lens+.51*flare+.4*fog)+.66*arc;
    gl_FragColor=vec4(mix(tint,vec3(1.),.47*lens),fade*gain*min(1.,alpha));
    #include <colorspace_fragment>
   }`
 });
 material.userData.skipDepthPrepass=true;
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1),material);
 mesh.name='K–09 / two knocks';mesh.userData.cameraIgnore=true;
 mesh.raycast=()=>{};mesh.visible=false;scene.add(mesh);
 return mesh;
}

export function createResonance(scene,W,{route,guide,training,repair,sites=[],lamps,ambience,service,level}={}){
 const mesh=scatter(scene),fx=mesh.material.uniforms;
 const fixtures=[];
 for(const root of [guide,training,repair])root?.traverse(n=>{
  for(const f of n.userData.fixtures||[])fixtures.push(f);
 });
 // Resolve each fixture once from the actual lantern batches. An absent or
 // filtered lantern must never leave an orphaned light above the road.
 function nearest(point,max){
  let found;
  for(const f of fixtures){
   const d=distance(point,f);
   if(d<max){max=d;found=f;}
  }
  return found;
 }
 const approach=(route?.beacons||[]).filter(p=>p.path==='crash')
  .map(p=>nearest(p,1)).filter(Boolean);
 const cells=[];
 for(const item of lamps?.spares()||[]){
  const f=nearest(item,1);
  if(f)cells.push({...f,item,size:138,color:blue});
 }
 const worldPoint=new T.Vector3();
 function locate(id,p,detour){
  if(detour){
   const site=sites.find(s=>s.id===id);
   if(!site?.light)return null;
   site.light.getWorldPosition(worldPoint);
   return {x:worldPoint.x,y:worldPoint.z,coreZ:worldPoint.y,
    size:id==='nest'?49:92,color:id==='fish'?mint:amber,site};
  }
  // The sign above the washout barrier and the props are authored relative
  // to their interaction points in exo-training-ground.mjs.
  if(id==='route'&&p.listen){
   return {x:p.x,y:p.y-34,coreZ:(level??W.elevation(p.x,p.y))+94,size:148,color:amber,warning:true};
  }
  if(id==='lamps'){
   return cells.find(c=>distance(c,p)<1);
  }
  if(id==='mother'||id==='captain'){
   const radio=id==='captain',x=p.x+(radio?-40:10),y=p.y+(radio?20:30);
   return {x,y,coreZ:W.elevation(x,y)+(radio?19:10),size:radio?89:59,color:amber,quiet:!radio};
  }
  if(id==='route'||id==='model'||id==='defense'){
   const f=nearest(p,p.radius||100);
   return f?{...f,size:108,color:blue,quiet:true}:null;
  }
  if(id==='stabilizer'&&p.hoist)return {...p,coreZ:W.elevation(p.x,p.y)+122,size:105,color:mint,quiet:true};
  if(id==='refuge'||id==='stabilizer'){
   // Old Lin's workbench, alongside the workshop door.
   const bench={x:4191,y:6460};
   if(distance(bench,p)>(p.radius||140))return null;
   return {...bench,coreZ:W.elevation(4195,6480)+26,size:74,color:mint,quiet:true};
  }
  return null;
 }
 const heard=new Set();
 let current=null,reply=null,source=null,start=0,second=false,lastSound=-Infinity;
 function clear(){mesh.visible=false;source=null;second=false;}
 function update(o,paused=false){
  const state=o.resonance,u=o.unit,t=o.now;
  if(paused||!state||W.cave||W.interior||u.flight||o.fireCourse?.active||o.terrain?.active||
   o.combat?.trial||o.combat?.down||o.c?.storyFrame||o.valley?.dialogue){
   clear();reply=null;return;
  }
  const valley=state.detour,task=valley?o.valley.objective():state.objective;
  const id=task?.id;
  let p=valley?o.valley.points[id]:task?.point;
  // Any one of the three open memory boxes advances this beat. A pilot
  // arriving from a side road can legitimately reach a later box first.
  if(id==='lamps')p=cells.find(c=>distance(c,u)<=REACH)??p;
  if(!current||current.id!==id||current.x!==p?.x||current.y!==p?.y||current.valley!==valley){
   const prev=current;
   current={id,x:p?.x,y:p?.y,valley,done:task?.done,anchor:p&&locate(id,p,valley)};
   // Objective tracking and switching to a side story are not discoveries.
   const progressed=prev?.valley===valley&&(valley?
    !!id||o.valley.story.signed:
    task?.done>prev?.done||id==='route'&&prev?.anchor?.warning);
   reply=progressed&&prev?.anchor&&distance(u,prev.anchor)<238?
    {anchor:prev.anchor,at:t}:null;
   clear();
  }
  if(reply&&t-reply.at>=REPLY)reply=null;
  const charging=!reply&&!valley&&service?.charging;
  const active=charging&&cells.find(c=>c.item.id===charging.id);
  let a=reply?.anchor||active||current.anchor;
  // On the long walk to the breach, let the next intact path light carry
  // the two taps forward. These intermediate relays are visual only.
  if(!reply&&a?.warning){
   const remaining=distance(u,a);
   if(remaining>490){
    a=approach.find(f=>distance(f,current.anchor)<remaining-102&&distance(f,u)<710);
   }
  }
  const d=a?distance(u,a):Infinity;
  const battery=a?.item?lamps.level(a.item):1;
  if(!a||d>=865||battery<=0||a.site&&!a.site.obj.visible){clear();return;}
  if(a!==source){
   source=a;start=t;second=false;
  }
  // The existing field mixer handles panning, distance, mute and the voice
  // budget. The second contact is frame-driven so it never leaks into menus.
  const tap=()=>{
   if(ambience?.enabled)ambience.contact('metal',.24,a.x,a.y);
  };
  const key=a.item?.id||id;
  if(!reply&&!active&&a===current.anchor&&!a.quiet&&d<=REACH&&!heard.has(key)){
   heard.add(key);start=t;
   if(t-lastSound>3400&&ambience?.enabled){
    lastSound=t;second=true;tap();
   }
  }
  if(second&&t-start>=GAP){
   second=false;
   if(t-start<GAP+240&&d<REACH+110)tap();
  }
  const phase=(t-start)%5780;
  const dt=phase>=GAP?phase-GAP:phase;
  const age=reply?(t-reply.at)/REPLY:0;
  const pulse=o.reduced?0:Math.max(0,1-dt/515);
  const intensity=active ? .84 : reply ? (o.reduced ? .68 : 1-age*age) : .38+.61*pulse*pulse;
  mesh.visible=true;
  mesh.position.set(a.x,a.coreZ,a.y);
  mesh.scale.setScalar(a.size||110);
  const tint=active ? (o.valley.story.signal==='public'?mint:amber) : reply ? mint : a.color||blue;
  fx.tint.value.setHex(tint);
  fx.power.value=intensity;
  fx.gain.value=battery*Math.min(1,(865-d)/215);
  fx.wave.value=o.reduced||active ? 0 : reply ? age : pulse>0 ? 1-pulse : 0;
  fx.answer.value=reply?1:0;
 }
 return {mesh,update,dispose(){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();}};
}
