import * as T from './assets/ev01/three.module.mjs';
import {batchRigidModel} from './exo-render-optimization.mjs?v=20261110-armory1';

const PI=Math.PI,TAU=PI*2;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const mix=(a,b,t)=>a+(b-a)*t;
function ease(t,start,end){
  const u=clamp((t-start)/(end-start));
  return u*u*(3-2*u);
}
const beat=(t,start,peak,end)=>ease(t,start,peak)*(1-ease(t,peak,end));
const hold=(t,start,up,down,end)=>ease(t,start,up)*(1-ease(t,down,end));
const cream=0xe2e0c8,ink=0x1b2835,steel=0x809ba4,navy=0x294864,blue=0x40728b;
const amber=0xf79038,red=0xc53632,leather=0x724535,brass=0xdca564,mint=0x94ffed;
function joint(parent,x=0,y=0,z=0,name=''){
  const j=new T.Group();j.position.set(x,y,z);j.name=name;parent.add(j);return j;
}

// Three tiny tileable detail maps. The seams, fasteners, worn corners,
// textile and nacre patterns remain attached to each articulated part.
function tile(sample){
  const n=128,data=new Uint8Array(n*n*4);
  let seed=103;
  const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(y*n+x),v=sample(x,y,rand);
    data[i]=data[i+1]=data[i+2]=clamp(v,0,255);data[i+3]=255;
  }
  const texture=new T.DataTexture(data,n,n);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=2;
  texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
  return texture;
}
function atelier(){
  const cloth=tile((x,y,r)=>200+26*r()+14*Math.sin(PI*(x+y)/2)+10*Math.cos(PI*y/2)+8*Math.sin(PI*x/8));
  const panel=tile((x,y,r)=>225+18*r()+8*Math.sin(PI*y/2)-(x%64<1?22:0)-(y%32===0&&r()>.74?44:0));
  const shell=tile((x,y,r)=>190+23*r()+32*Math.cos(y*TAU/16+1.8*Math.sin(x*TAU/32))+10*Math.cos(x*TAU/4));
  const stamp=tile((x,y)=>252*clamp(1-((x-64)**2+(y-64)**2)/4096)**2);
  const ground=new T.MeshBasicMaterial({color:0x141c23,alphaMap:stamp,transparent:true,depthWrite:false,
    opacity:.56,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const surface=(name,map,roughness,metalness)=>{
    const m=new T.MeshStandardMaterial({vertexColors:true,map,roughness,metalness});
    m.name=name;return m;
  };
  const finishes={
    suit:surface('Ripstop / field suit',cloth,.91,0),
    hard:surface('Scuffed enamel',panel,.47,.32),
    face:surface('Skin and rubber',null,.82,0),
    shell:surface('Nacre / folded ridges',shell,.46,.14),
    glass:surface('Smoked glass',null,.23,.4),
    glow:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
    signal:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  };
  const cache=new Map();
  function shape(type,parent,finish,color,x,y,z,sx,sy,sz){
    const id=type+color;
    if(!cache.has(id)){
      const g=type==='b'?new T.BoxGeometry():
        type==='s'?new T.SphereGeometry(1,10,7):
        type==='p'?new T.CapsuleGeometry(1,1,2,9):
        type==='t'?new T.CylinderGeometry(1,1,1,12):
        type==='r'?new T.TorusGeometry(1,.081,4,16):
        new T.CylinderGeometry(.16,1,1,8);
      const pos=g.attributes.position,c=new T.Color(color),data=new Float32Array(pos.count*3);
      for(let i=0;i<pos.count;i++){
        const k=.92+.08*clamp(pos.getY(i),-1,1);
        data[i*3]=k*c.r;data[i*3+1]=k*c.g;data[i*3+2]=k*c.b;
      }
      g.setAttribute('color',new T.BufferAttribute(data,3));cache.set(id,g);
    }
    const node=new T.Mesh(cache.get(id),finishes[finish]);
    node.position.set(x,y,z);node.scale.set(sx,sy,sz);
    node.castShadow=node.receiveShadow=finish!=='glow'&&finish!=='signal';
    parent.add(node);return node;
  }
  const box=(...args)=>shape('b',...args),oval=(...args)=>shape('s',...args);
  const pill=(...args)=>shape('p',...args),disc=(...args)=>shape('t',...args);
  const taper=(...args)=>shape('c',...args),ring=(...args)=>shape('r',...args);
  const plane=new T.PlaneGeometry(1,1);
  function contact(base,w,d){
    const o=new T.Mesh(plane,ground);
    o.rotation.x=-PI/2;o.position.y=.18;o.scale.set(w,d,1);base.add(o);
  }
  function dispose(){
    cache.forEach(g=>g.dispose());plane.dispose();
    for(const m of Object.values(finishes))m.dispose();
    for(const t of [cloth,panel,shell,stamp,ground])t.dispose();
  }
  return {box,oval,pill,disc,ring,taper,contact,signal:finishes.signal,dispose};
}

function crew(parent,kit,radio){
  const {box,oval,pill,disc,contact}=kit;
  const body=joint(parent,0,0,0,radio?'小鱼 / 长波电台':'阿满 / 野外检修');
  const jacket=radio?red:0xed651f,accent=radio?0xffceb1:amber;
  const legColor=radio?0x383949:navy;
  const pelvis=joint(body,0,21.25,0,'Hips'),torso=joint(pelvis,0,0,0,'Spine');
  contact(body,28,20);
  oval(pelvis,'suit',legColor,0,.1,0,4.88,3.7,3.27);
  pill(torso,'suit',jacket,0,7.8,0,5.14,5.15,3.72);
  oval(torso,'suit',jacket,0,11.25,-.21,5.99,4.23,3.78);
  disc(torso,'suit',ink,0,1.7,0,5.25,1.87,3.88);
  box(torso,'hard',steel,0,1.72,-3.95,2.6,1.76,.5);
  box(torso,'hard',ink,.18,8.63,-3.81,.37,10.4,.39);
  for(const side of [-1,1]){
    const strap=box(torso,'suit',ink,side*3,10,-3.15,1.16,10.7,.8);
    strap.rotation.z=-side*.092;
    box(torso,'hard',steel,side*3.19,11.68,-3.74,1.39,1.22,.28);
    box(torso,'suit',leather,side*3.73,1.44,-2.93,2.32,3.46,1.68);
    box(torso,'hard',brass,side*3.73,1.68,-3.88,.73,.53,.32);
    box(torso,'suit',navy,side*1.61,7.38,-3.76,2.38,2.54,.5);
    box(torso,'hard',cream,side*1.61,8.45,-4.1,2.26,.4,.19);
  }
  box(torso,'hard',ink,-1.36,11.2,-4.15,2.26,1.47,.49);
  box(torso,'glow',mint,-1.36,11.2,-4.45,1.76,.6,.28);
  for(let i=0;i<3;i++)box(torso,'hard',accent,1.16+i*.56,11.17,-4.05,.31,1.24,.21);
  box(torso,'hard',navy,0,9.72,4.34,7.78,11.48,3.32);
  box(torso,'hard',steel,0,10.19,6.28,5.46,8.1,.86);
  for(let i=0;i<4;i++)box(torso,'hard',ink,0,8.6+i,6.72,4.3,.42,.27);
  box(torso,'glow',mint,0,13.16,6.75,3.12,.58,.4);
  if(radio){
    disc(torso,'hard',ink,-3.8,20.1,4.8,.22,18.3,.22);
    disc(torso,'hard',steel,-3.8,17.25,4.8,.5,5.5,.5);
    oval(torso,'glow',0xff7849,-3.8,29.36,4.8,.42,.59,.42);
  }else{
    for(const side of [-1,1]){
      pill(torso,'hard',steel,side*4.04,8.82,5.1,1.29,3.52,1.29);
      disc(torso,'hard',amber,side*4.04,10.89,5.1,1.36,1.8,1.36);
    }
  }
  // Ribbed pressure seal and contrasting insulated collar.
  disc(torso,'hard',ink,0,14.82,0,4.8,1.16,4.36);
  oval(torso,'suit',radio?0x952a2c:0xed641a,0,15.48,0,5.91,2.47,5.16);
  disc(torso,'hard',accent,0,16.14,0,5.44,.71,4.95);
  const head=joint(torso,0,20.42,-.44,'Gaze');
  const skin=radio?0xd1936e:0xdba17e,hair=radio?0x762e21:0x2a2021;
  oval(head,'face',hair,0,.36,.67,4.18,5.16,4.37);
  oval(head,'face',hair,0,-.12,-1.63,3.93,4.43,3.13);
  oval(head,'face',skin,0,-.41,-2.16,3.3,3.82,2.85);
  oval(head,'face',skin,0,-1.13,-4.85,.53,.79,.52);
  const mouth=oval(head,'face',0x703b35,0,-2.35,-4.68,.78,.135,.14);
  const features=[];
  for(const side of [-1,1]){
    const eye=oval(head,'face',ink,side*1.34,-.34,-4.73,.43,.34,.28);
    const brow=box(head,'face',hair,side*1.26,.33,-4.79,1.43,.23,.18);
    const cheek=oval(head,'face',0x8a4940,side*.76,-2.35,-4.55,.39,.115,.15);
    features.push({side,eye,brow,cheek});
    oval(head,'face',hair,side*2.76,1.1,-3.29,.68,1.67,1.03);
    if(!radio&&side>0)continue;
    // Ear cups and shortwave receiver have a visible profile from both sides.
    for(const [x,r,h,c] of [[3.86,2.74,1.1,ink],[4.49,2.19,.77,radio?red:steel],[4.97,1.24,.34,accent]]){
      disc(head,'hard',c,x*side,.11,-.06,r,h,r).rotation.z=PI/2;
    }
    box(head,'glow',mint,side*5.16,.11,-.06,.17,1.03,.32);
  }
  if(radio){
    // A short copper fringe, wire frames and the steel headphone band
    // echo the operator's field portrait at the scale of the playable model.
    for(const side of [-1,1]){
      kit.ring(head,'hard',brass,side*1.67,-.47,-5.09,1.61,1.27,1.44).rotation.y=-side*.14;
      box(head,'hard',brass,side*3.54,-.29,-2.9,.18,.24,4.41).rotation.y=-side*.2;
    }
    box(head,'hard',brass,0,-.36,-5.29,.87,.21,.21);
    for(let i=0;i<6;i++){
      const lock=oval(head,'face',i%2?hair:0x5c251b,-3+i*1.08,2.54+(i%3)*.35,-3.59,1.57,2.3,1.43);
      lock.rotation.z=-.8+i*.13;
    }
    kit.ring(head,'hard',ink,0,1.02,.39,4.73,5,4);
    const mic=pill(head,'hard',ink,3.16,-1.34,-3.5,.2,1.67,.2);mic.rotation.x=1.24;mic.rotation.z=-.35;
    oval(head,'face',ink,2.12,-2.03,-5.46,.66,.52,.46);
  }else{
    oval(head,'face',hair,-.51,3.59,-1.33,4.33,2.4,3.82).rotation.z=.33;
    for(let i=0;i<5;i++){
      const lock=oval(head,'face',i%2?hair:0x3c2926,1.26+i*.63,3.13-i*.67,-4.12+i*.35,1.29,2.52,1.11);
      lock.rotation.z=-1.09+i*.18;
    }
    oval(head,'face',hair,0,1.36,4.51,2.86,2.59,2.11);
    disc(head,'hard',ink,-4.7,3.47,.48,.14,6.65,.14).rotation.x=-.16;
    box(head,'glow',amber,-4.68,6.76,-.06,.32,.57,.32);
  }
  const limbs=[],dents=[];
  let pen;

  for(const s of [-1,1]){
    const hip=joint(pelvis,s*2.82,0,0,'Hip');
    const knee=joint(hip,0,-9.72,0,'Knee'),shoe=joint(knee,0,-9.72,0,'Ankle');
    pill(hip,'suit',legColor,0,-4.8,0,2.57,3.86,2.66);
    box(hip,'suit',radio?navy:leather,s*2.16,-4.65,-.25,1.68,4.68,3.82);
    box(hip,'hard',accent,s*3.06,-4.02,-.25,.23,.84,2.84);
    oval(knee,'hard',steel,0,0,-1.73,2.18,2.26,1.27);
    pill(knee,'suit',legColor,0,-4.65,0,2.21,3.38,2.43);
    disc(knee,'hard',ink,0,-6.82,0,2.28,2.8,2.54);
    disc(knee,'hard',accent,0,-5.69,0,2.41,.73,2.57);
    box(shoe,'face',ink,0,-1.72,-1.24,4.82,1.43,7.85);
    oval(shoe,'hard',leather,0,-.23,-1.22,2.36,2.22,3.96);
    box(shoe,'hard',steel,0,-.31,-4.22,4.05,1.86,1.88);
    const shoulder=joint(torso,s*6,12.84,0,'Shoulder');
    const elbow=joint(shoulder,0,-7.23,0,'Elbow'),hand=joint(elbow,0,-6.97,0,'Wrist');
    pill(shoulder,'suit',jacket,0,-3.42,0,1.95,3,2.22);
    oval(shoulder,'hard',radio?red:amber,s*.23,-.64,0,2.32,2.41,2.52);
    box(shoulder,'hard',cream,s*2.41,-.68,0,.26,.83,2.39);
    disc(shoulder,'suit',radio?cream:navy,0,-4.21,0,2.03,1.06,2.27);
    oval(elbow,'hard',ink,0,0,0,1.94,1.95,2.04);
    pill(elbow,'suit',jacket,0,-3.25,0,1.62,2.56,1.96);
    disc(elbow,'hard',ink,0,-5.91,0,1.81,1.65,2.02);
    box(elbow,'glow',mint,s*1.86,-5.91,-.12,.19,.78,1.82);
    oval(hand,'face',ink,0,-1.03,0,1.49,2.08,1.73);
    oval(hand,'face',ink,-s*1.15,-1.04,-1.01,.71,1.28,.89).rotation.x=.45;
    if(s===-1&&radio){
      box(hand,'hard',ink,.6,-1.38,-1.31,1.94,4.22,1.89);
      box(hand,'glow',mint,.6,-1.38,-2.31,1.17,1.43,.35);
      disc(hand,'hard',steel,.6,-4.18,-1.48,.16,2.5,.16);
    }else if(s===-1){
      // The wrench stays in her hand. The two marks are on both faces of
      // the steel shank so they can still be seen looking over her shoulder.
      const wrench=joint(hand,0,-1.05,0,'Field wrench');
      box(wrench,'hard',steel,0,0,-1.05,1.5,1.17,8.94);
      box(wrench,'hard',navy,0,0,.74,1.62,1.34,4.2);
      for(const sign of [-1,1]){
        box(wrench,'hard',brass,sign*1.21,0,-5.76,1.12,1.33,3.07).rotation.y=-sign*.44;
      }
      for(let i=0;i<2;i++){
        const dent=joint(wrench,0,0,-2.39-i*1.37,'Strike '+(i+1));
        for(const sign of [-1,1]){
          disc(dent,'hard',cream,0,sign*.6,0,.56,.1,.56);
          disc(dent,'hard',ink,-.04,sign*.66,0,.36,.08,.36);
        }
        dent.visible=false;dents.push(dent);
      }
    }else if(radio){
      pen=joint(hand,0,-1.15,0,'Register pen');
      for(const [z,r,length,c] of [[0,.43,8.35,brass],[-3.3,.47,1.84,cream],[3.68,.46,1.34,navy]]){
        disc(pen,'hard',c,0,0,z,r,length,r).rotation.x=PI/2;
      }
      kit.taper(pen,'hard',ink,0,0,-4.69,.43,1.35,.43).rotation.x=-PI/2;
      box(pen,'glow',mint,0,.43,2.21,.31,.12,2.76);
      pen.visible=false;
    }
    limbs.push({s,hip,knee,shoe,shoulder,elbow,hand});
  }
  const batch=batchRigidModel(body);
  function pose(p,t,reduced){
    const travel=reduced?0:p.travel;
    const step=reduced?0:clamp(p.speed/19),phase=travel/19.2;
    const talking=p.state==='talk',danger=p.state==='startled',working=p.state==='work';
    const waving=p.state==='wave',attending=talking||waving;
    const age=Math.max(0,t-(p.responseAt??0));
    const answer=talking?p.response:null;
    const marking=answer==='mark',signing=answer==='sign';
    // Finish a held gesture at the last word, even if the panel stays open.
    const settle=reduced?1:1-ease(age,3.22,4.26);
    const lift=reduced?1:ease(age,0,.52);
    const offer=radio&&talking?(signing?(reduced?0:1-ease(age,.43,.89)):p.offer?lift:0):0;
    const salute=signing?(reduced?1:hold(age,.83,1.54,2.39,3.24)):0;
    const showTool=!radio&&talking&&(p.marked||p.canMark||marking||answer==='ask');
    const raise=showTool?(marking?settle:lift):0;
    const promise=answer==='help'?(reduced?.7:hold(age,.13,.69,1.67,2.56)):0;
    const recoil=marking&&!reduced?beat(age,-.04,.055,.36)+beat(age,.58,.67,1.06):0;
    const glance=marking?(reduced?0:hold(age,.09,.37,.94,1.79)):showTool?.4*raise:0;
    const nod=(signing||marking||answer==='help')&&!reduced?beat(age,1.16,1.67,2.19):0;
    const warm=signing||marking||answer==='help'?(reduced?.8:ease(age,.77,1.35)*settle):0;
    if(pen)pen.visible=offer>0&&(!signing||age<.5);
    for(let i=0;i<dents.length;i++){
      dents[i].visible=marking?(reduced||age>=i*.61):!!p.marked;
    }
    const idle=reduced?0:Math.sin(t*2.8);
    const speak=reduced?0:Math.sin(t*5.25);
    const walk=reduced?0:Math.sin(phase*TAU);
    const tool=reduced?.1:Math.sin(t*3.91);
    const crouch=danger?2.75:working&&!radio?.88:0;
    pelvis.position.y=21.25-crouch-Math.abs(walk)*.48*step;
    torso.rotation.x=danger?-.31:working&&!radio?-.11+.025*tool:-.07*step+.012*idle;
    torso.rotation.y=danger?.38:working?.08*tool:-step*.115*walk;
    torso.rotation.x+=.072*recoil-.09*(offer+promise)-.043*nod;
    torso.rotation.y+=.12*offer-.16*promise-.09*raise;
    head.rotation.y=-p.look+(working?.34*(radio?idle:tool):0)+.24*glance-.095*offer;
    head.rotation.x=(danger?-.19:working?(radio?-.16:-.44):p.up)+(talking?.031*speak:.014*idle)
      -.48*glance-.19*nod+.064*recoil;
    head.rotation.z=radio&&working?.15:danger?.22:-.09*warm+.13*glance;
    const blink=!reduced&&((t+(radio?.88:0))%4.93<.1||nod>.89);
    for(const {side,eye,brow,cheek} of features){
      eye.scale.y=blink?.04:.34-.047*warm;
      brow.rotation.z=side*(danger?.26:.12-.14*warm);
      brow.position.y=.33+.18*warm+(side===1?.19*glance:0);
      cheek.position.y=-2.35+.12*warm;cheek.rotation.z=side*.42*warm;
    }
    mouth.scale.y=.135+(!reduced&&talking?.14*Math.max(0,Math.sin(17*age))*settle:0);
    for(const {s,hip,knee,shoe,shoulder,elbow,hand} of limbs){
      // Two-link gait. The stance phase moves backward at ground speed,
      // with a lifted swing phase and a level, supported sole.
      const u=(phase+(s>0?.5:0))%1;
      const stride=u<.5?u*19.2-4.8:Math.cos((u-.5)*TAU)*4.8;
      const z=mix(s*1.22,stride*p.stepForward,step);
      const x=step*(1.4*s*Math.abs(p.stepSide)-.38*stride*p.stepSide);
      const up=u>.5?Math.sin((u-.5)*TAU)*2.6*step:0;
      const height=pelvis.position.y-2.5-up;
      const length=Math.hypot(height,x);
      const bend=Math.acos(clamp(Math.hypot(length,z)/19.44));
      hip.rotation.set(Math.atan2(-z,length)+bend,0,Math.atan2(x,height),'ZXY');
      knee.rotation.x=-2*bend;
      shoe.rotation.set(-hip.rotation.x-knee.rotation.x,0,-hip.rotation.z,'XYZ');
      let swing=-.18+s*walk*step*.47,forearm=.44,lateral=s*.119,wrist=0;
      if(danger){
        swing=1.56;forearm=1.6;lateral=s*.31;
      }else if(s>0&&attending){
        swing=waving?2.05+.13*speak:.89+.19*speak;
        forearm=waving?.88:.83+.22*idle;
        lateral=waving?.52+.17*speak:.24;
        wrist=waving?.18*speak:.055;
      }else if(radio&&s<0&&(working||attending)){
        swing=1.02;forearm=2.36;lateral=.08;
      }else if(working&&!radio){
        swing=s<0?.67+.19*tool:.79;forearm=s<0?.92+.31*tool:.72;lateral=s*.075;
      }
      // Shoulder yaw presents the prop to the pilot. Wrist pronation turns
      // the shaft broadside without sliding it through the glove.
      let swivel=0,pitch=0,roll=0;
      if(radio&&s<0&&(working||attending)){
        pitch=-.3;roll=2.87;
      }else if(radio&&s>0&&(offer||salute)){
        swing=mix(mix(swing,1.09,offer),2.20,salute);
        forearm=mix(mix(forearm,.69,offer),1.27,salute);
        lateral=mix(mix(lateral,.09,offer),.42,salute);
        swivel=.28*offer-.59*salute;
        pitch=-.49*offer-.16*salute;
        roll=1.16*offer;wrist=.14*salute;
      }else if(!radio&&s<0&&(raise||promise)){
        swing=mix(mix(swing,1.26,promise),.59,raise)+.17*recoil;
        forearm=mix(mix(forearm,.43,promise),1.57,raise)-.17*recoil;
        lateral=mix(lateral,-.16,raise+promise);
        swivel=-.1*raise+.33*promise;
        pitch=-.51*raise-1.42*promise+.18*recoil;
        roll=-1.08*raise-.43*promise-.24*recoil;
      }else if(!radio&&s>0&&talking){
        swing=mix(swing,.12,raise+promise);
        forearm=mix(forearm,1.53,raise+promise);
        swivel=.52*(raise+promise);
      }
      shoulder.rotation.set(swing,swivel,lateral,'YZX');
      elbow.rotation.x=forearm;hand.rotation.set(pitch,roll,wrist,'XYZ');
    }
  }
  return {body,batch,pose};
}

function hatchling(parent,kit){
  const {oval,pill,box,taper,disc,contact}=kit;
  const body=joint(parent,0,0,0,'幼兽 / 拾荒者');
  contact(body,38,52);
  const breast=joint(body,0,11,0,'Chest');
  const reed=0x418a85,slate=0x214352,ivory=0xe5cf95,copper=0xb47048;
  oval(breast,'shell',slate,0,.4,0,7.18,6.27,11.22);
  oval(breast,'shell',ivory,0,-1.48,-2.75,6.18,4.84,9.17);
  for(let i=0;i<4;i++){
    const plate=oval(breast,'shell',i%2?0x589d91:reed,0,4.73-.38*i,-5.16+4.26*i,7.78-.12*i,3.17,4.62);
    plate.rotation.x=-.22;
    for(const s of [-1,1]){
      const edge=oval(breast,'shell',ivory,6.28*s,2.28-.34*i,-4.47+4.14*i,2.14,2.82,3.56);
      edge.rotation.set(-.49,0,.48*s);
      oval(breast,'signal',0xffffff,8.07*s,2.4-.36*i,-4.77+4.13*i,.49,.58,1.08);
    }
  }
  const neck=joint(breast,0,1.53,-8.68,'Listening');
  oval(neck,'shell',reed,0,.57,-1.87,6.26,5.21,5.77);
  oval(neck,'shell',ivory,0,-1.26,-5.34,5.8,3.45,4.21);
  oval(neck,'face',ink,0,-1.36,-9.11,2.49,1.21,1.12);
  oval(neck,'shell',slate,0,3.39,-3.74,4.12,2.91,4.46);
  const coil=joint(neck,0,-2.55,-9.36,'Carried microphone / copper coil');
  // The pickup itself sits on the rim of the nest. Only its loose copper
  // lead goes in the hatchling's mouth.
  kit.ring(coil,'hard',0xf8a95b,0,-1,0,3.33,2.26,3.2).rotation.z=.22;
  const strand=joint(coil,2.78,-1.68,0,'Loose copper');
  disc(strand,'hard',0xf8a95b,0,-1.55,0,.22,3.42,.22);
  disc(strand,'hard',navy,0,-2.67,0,.37,1.04,.37);
  const ears=[],eyes=[];
  for(const s of [-1,1]){
    const vane=joint(neck,4.14*s,3.31,-.84,'Signal vane');
    oval(vane,'shell',slate,0,4.28,0,2.69,6.24,1.58);
    oval(vane,'shell',copper,0,4.49,-.72,2.09,5.44,1.32);
    taper(vane,'signal',0xe7f8ff,0,6.73,-1.83,.54,4.41,.42);
    ears.push({s,vane});
    const eye=joint(neck,3.74*s,1.02,-6.25,'Eye');
    eye.rotation.y=-s*.45;
    oval(eye,'shell',slate,0,0,0,2.38,2.3,1.46);
    oval(eye,'glass',0x0f2835,0,.14,-.47,2.02,2.1,1.32);
    oval(eye,'signal',0xffffff,0,.16,-1.67,.51,1.1,.23);
    oval(eye,'glow',0xf0fffd,-.47,.82,-1.62,.28,.29,.32);
    eyes.push(eye);
    for(let i=0;i<3;i++){
      const whisker=taper(neck,'hard',ivory,(5.93+i*.52)*s,-1.78-i*.41,-3.18+i*1.07,.27,6,.27);
      whisker.rotation.z=-s*(1.18+i*.37);
    }
  }
  const tail=[];
  let last=breast;
  for(let i=0;i<4;i++){
    const jointNode=joint(last,0,i===0?.4:0,i===0?8.5:4.23,'Tail '+i);
    oval(jointNode,'shell',i%2?reed:slate,0,0,2.34,3.36-.48*i,2.7-.38*i,3.84);
    const band=disc(jointNode,'shell',ivory,0,0,3.24,3.21-.48*i,.57,2.73-.38*i);
    band.rotation.x=PI/2;
    tail.push(jointNode);last=jointNode;
  }
  oval(last,'signal',0xffffff,0,0,5.38,1.28,1.29,2.31);
  const legs=[];
  for(const s of [-1,1])for(const rear of [-1,1]){
    const hip=joint(body,4.32*s,10.4,rear*6.06,'Leg');
    const knee=joint(hip,0,-5.38,0),paw=joint(knee,0,-5.38,0,'Paw');
    pill(hip,'shell',reed,0,-1.55,0,2.68,2.68,2.76);
    oval(knee,'shell',copper,0,0,0,1.76,1.76,1.98);
    pill(knee,'shell',slate,0,-2.38,0,1.31,2.25,1.55);
    oval(paw,'shell',slate,0,.26,-.99,2.02,1.52,2.8);
    for(let j=-1;j<=1;j++)oval(paw,'hard',ivory,j*1.18,-.48,-2.16,.74,.73,1.62);
    legs.push({s,rear,hip,knee,paw});
  }
  const batch=batchRigidModel(body);
  function pose(p,t,reduced){
    const frightened=!!p.alert,quiet=p.calm&&!frightened;
    const eating=p.state==='forage',listening=p.state==='listen';
    const phase=reduced?0:p.travel/21,walking=reduced?0:clamp(p.speed/22);
    const breathe=reduced?0:Math.sin(t*(frightened?7:3.7));
    const fidget=reduced?0:Math.sin(2.34*t);
    const age=Math.max(0,t-(p.responseAt??0));
    // It may still be walking back after a fast approach. Keep the handoff
    // synchronous with the rim prop without interrupting that return path.
    const answer=(listening||p.state==='return'&&p.exchange)?p.response:null;
    const knock=answer==='knock',wait=answer==='wait';
    // React to the player's second tap, or to the recording's 610 ms gap.
    // The wire slips free as the pickup starts moving on the nest rim.
    const release=wait?1.55:.94;
    const first=(answer==='tap'||knock&&!p.tapped)&&!reduced?beat(age,0,.15,.47):0;
    const second=p.tapped?0:.61;
    const cock=knock?(reduced?.36:hold(age,second,second+.27,1.23,2.39)):0;
    const nuzzle=wait?(reduced?.34:hold(age,.26,1.27,1.61,2.62)):0;
    const tug=wait&&!reduced?beat(age,.82,1.44,1.77):0;
    const hear=answer==='play'?(reduced?.2:hold(age,.08,.46,1.62,2.49)):0;
    const drop=knock||wait?clamp((age-release)/.29):0;
    const duck=(frightened?1.85:quiet&&!listening?1.22:eating?.81:0)+1.5*nuzzle+.54*cock;
    const bounce=Math.sin(phase*TAU*2)*walking*.47;
    breast.position.y=11-duck+breathe*.35+bounce;
    breast.rotation.z=.06*walking*Math.sin(phase*TAU);
    neck.rotation.x=(frightened?-.35:eating?-.47:listening?.32:p.up*.57)+.068*breathe
      +.19*first-.3*cock-.61*nuzzle+.1*tug;
    neck.rotation.y=-p.look+.21*fidget*(quiet||eating?1:.3)-.21*cock+.27*tug-.23*hear;
    neck.rotation.z=(quiet?.24:.08)*fidget+.53*cock-.13*first-.18*tug+.24*hear;
    for(const {s,vane} of ears){
      vane.rotation.x=(frightened?-1.13:quiet?-.29:-.07+.11*breathe)
        +.46*first+.14*cock-.34*nuzzle+.31*hear;
      vane.rotation.z=-s*((quiet?.71:.48)+(s===1&&listening?.4:.13)*fidget)
        +.29*cock+s*(.15*first-.27*nuzzle+.12*hear);
    }
    for(const e of eyes)e.scale.y=!reduced&&t%3.6<.135?.12:frightened?.64:1-.43*nuzzle;
    for(let i=0;i<tail.length;i++){
      tail[i].rotation.x=(i===0?.33:-.13)+(quiet?-.1:0);
      const flick=knock&&!reduced?beat(age-i*.09,second+.10,second+.35,second+.68):0;
      tail[i].rotation.y=(quiet?.37:.15)*(reduced?.42:Math.sin(t*3.7-.75*i))-.29*flick;
    }
    for(const {s,rear,hip,knee,paw} of legs){
      const u=(phase+(s===rear?.5:0))%1;
      const lift=rear===-1&&s===1&&!walking&&!reduced?(knock?hold(age,.68,.94,1.16,1.64):
        wait?hold(age,.87,1.47,1.66,2.16):0):0;
      const z=walking*(u<.5?u*21-5.25:5.25*Math.cos((u-.5)*TAU))-2.8*lift;
      const clearance=walking*Math.max(0,-Math.sin(u*TAU))*2.77+2.3*lift;
      hip.position.y=10.4-duck+bounce;
      const h=hip.position.y-1.29-clearance;
      const bend=rear*Math.acos(clamp(Math.hypot(h,z)/10.76));
      hip.rotation.x=Math.atan2(-z,h)+bend;
      knee.rotation.x=-2*bend;paw.rotation.x=-hip.rotation.x-knee.rotation.x;
    }
    coil.visible=knock||wait?!reduced&&drop<1:!p.calm;
    coil.position.y=-2.55-(knock?7:3.8)*drop*drop;
    coil.rotation.x=.18*fidget-.37*tug+.5*drop;
    strand.rotation.z=.62+.19*fidget+.68*tug-.4*cock;
    kit.signal.color.set(frightened?0xff934d:quiet||listening?0x79ffe0:0xffdc88);
    kit.signal.color.multiplyScalar(.93+.065*breathe+.19*first+.21*cock-.17*nuzzle);
  }
  return {body,batch,pose};
}

export function createValleyActors(scene,W){
  const root=joint(scene,0,0,0,'Valley / ground crew and juvenile'),kit=atelier();
  const actors={aman:crew(root,kit,false),fish:crew(root,kit,true),nest:hatchling(root,kit)};
  const ids=Object.keys(actors);
  for(const rig of Object.values(actors)){
    rig.blend=[];
    rig.body.traverse(j=>{
      if(['Spine','Gaze','Shoulder','Elbow','Wrist','Listening','Signal vane'].includes(j.name)){
        rig.blend.push({j,rotation:new T.Quaternion()});
      }
    });
  }
  // Old Lin is already grounded next to his workbench in exo-field-story-render.
  function update(a,unit,seconds=0,reduced=false,low=false){
    // Boarding flight disables conversation, but the camp remains populated.
    root.visible=!!(a&&(a.active||unit.flight)&&!W.cave&&!W.interior);
    if(!root.visible)return;
    // A paused camera can still render many frames. Only the simulation or
    // an explicit presentation tick may advance the actors' performance.
    const clock=a.presentation??a.time??seconds;
    for(const id of ids){
      const rig=actors[id],o=rig.body,p=a[id];
      const distance=Math.hypot(unit.x-p.x,unit.y-p.y,unit.altitude||0);
      o.visible=distance<(low?755:1130);
      if(!o.visible)continue;
      o.position.set(p.x,W.elevation(p.x,p.y),p.y);
      o.rotation.y=-p.yaw;
      rig.pose(p,clock,reduced);
      // Ease the upper body into a wave, brace or response. Keep the planted
      // feet and ground contacts on the exact gait instead of filtering them.
      const dt=clock-rig.last;
      const blend=!reduced&&dt>=0&&dt<.35?1-Math.exp(-13*dt):1;
      for(const {j,rotation} of rig.blend){
        if(blend<1)j.quaternion.copy(rotation.slerp(j.quaternion,blend));
        else rotation.copy(j.quaternion);
      }
      rig.last=clock;
      o.updateMatrixWorld(true);rig.batch.sync();
    }
  }
  function dispose(){
    root.removeFromParent();
    for(const rig of Object.values(actors))rig.batch.dispose();
    kit.dispose();
  }
  return {root,actors,update,dispose};
}
