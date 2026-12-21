/* The station, its people and its history belong to the same valley as the
   campaign. A single proximity resolver drives clicks, touch and keys. */
const ExoValley=(()=>{
  const KEY='exo-valley-v1';
  const points={
    aman:{x:1714,y:9160,name:'阿满',label:'和阿满说话'},
    box:{x:1854,y:8730,name:'摔开的记录器',label:'打开记录器'},
    nest:{x:2080,y:8390,name:'铜线窝',label:'观察小兽'},
    shelter:{x:2436,y:8160,name:'临时营灯',label:'检查营灯'},
    fish:{x:3010,y:7600,name:'小鱼',label:'和小鱼通话'},
    lin:{x:4195,y:6480,name:'老林',label:'问问老林'}
  };
  const ids=Object.keys(points);
  let readTrail=null;
  function objective(){
    const o=ExoValleyStory.objective(story);
    return story.signal&&!story.signed?{...o,id:'fish',text:'小鱼在营地北面的天线旁等你去签值班簿。'}:o;
  }
  function rainAt(u){
    return .88*Math.max(0,1-Math.hypot(u.x-1800,u.y-9240)/1180);
  }
  let loaded=null;
  try{loaded=JSON.parse(localStorage.getItem(KEY)||'null');}catch{}
  const story=ExoValleyStory.create(loaded);
  const actors=ExoValleyActors.create(points);
  let pulsePoint=null,stamp=-1,repair=0,pulse=0,call=0;
  let dialogue='',changed=false,active=false;
  function activeDialog(){return $('modal')?.open&&$('v-conversation')?dialogue:'';}
  const seen=new Set();
  const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const $=id=>document.getElementById(id);
  const escaped=t=>String(t||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  function save(){
    if(ExoSaveBackup.blocked||ExoSaveBackup.importing)return;
    try{localStorage.setItem(KEY,JSON.stringify(story));return true;}
    catch{ExoFieldStory.cue('AEGIS','本次记录只能保留到关闭游戏。');return false;}
  }
  const surface=u=>!ExoWorld.cave&&!ExoWorld.interior&&!u.flight;
  // The spots below correspond to stacked equipment in exo-valley-scenery.
  // Dimensions include the leg span. Keep movement tangent to a glancing impact.
  const props=[['aman',-41,-15,35],['aman',-25,13,24],['box',-12,-4,32],['nest',0,0,25],
    ['shelter',11,2,25],['shelter',25,-35,37],['fish',33,16,29]]
    .map(([id,x,y,r])=>({x:points[id].x+x,y:points[id].y+y,r}));
  function collide(u,previous){
    if(!surface(u)||u.x>3110||u.y<7490||u.y>9310)return;
    for(const p of props){
      let x=u.x-p.x,y=u.y-p.y,len=Math.hypot(x,y);
      if(len>=p.r)continue;
      if(len<.001){x=previous.x-p.x;y=previous.y-p.y;len=Math.hypot(x,y);if(!len){x=len=1;}}
      const nx=x/len,ny=y/len,into=Math.min(0,u.vx*nx+u.vy*ny);
      u.x=p.x+nx*p.r;u.y=p.y+ny*p.r;
      u.vx-=nx*into;u.vy-=ny*into;
    }
  }
  function near(u){
    if(!surface(u))return null;
    let chosen=null,min=1e9;
    for(const id of ids){
      const anchor=points[id],person=id!=='nest'&&actors[id];
      const point=person&&Number.isFinite(person.x)?person:anchor;
      const r=d(u,point);
      if(r>(id==='lin'?147:158)||r>=min)continue;
      if(id!=='lin'&&!ExoGuidance.clear(u,point,ExoWorld))continue;
      chosen={id,kind:'valley',point,label:anchor.label,detail:anchor.name,d:r};
      min=r;
    }
    return chosen;
  }
  function resolve(u,prior){
    const next=near(u);
    if(!next)return prior;
    if(!prior&&ExoWorld.buildingPortal?.(u))return prior;
    if(prior){
      if(prior.kind!=='lamp'||prior.lamp?.kind!=='waylight')return prior;
      if(next.id!==objective().id&&next.d>=(prior.d??160))return prior;
    }
    return next;
  }
  function history(campaign){
    const c=campaign?.state,records=c?.done||[],stage=ExoFieldStory.state;
    let knocks=false;
    try{knocks=(JSON.parse(localStorage.getItem('exo-opening-v1')||'{}').knocks||0)>=2;}catch{}
    const trail=readTrail?.()||c?.scanned||[];
    return {knocked:knocks||stage.heard.includes('escaped'),lamps:trail.length,trail,
      repaired:ExoLampRepair.broken.filter(l=>ExoLampRepair.level(l)>0).length,
      captain:records.includes('captain')||stage.heard.includes('captain'),
      refuge:records.includes('refuge'),trained:records.includes('model'),
      defended:records.includes('defense'),relay:stage.relayComplete};
  }
  // Dialogue uses an explicit "still here" guard. A closed or replaced modal
  // cannot dispatch a remembered choice (particularly the permanent splice).
  let viewChoices=[],firstTap=null,sequence=0;
  function knock(remote,delay=0){
    const token=sequence,field=$('exo-field');
    const hit=()=>{if(token===sequence&&field&&field===$('exo-field')&&!document.hidden&&typeof ExoAmbience!=='undefined')ExoAmbience.knock(remote);};
    if(delay)setTimeout(hit,delay);else hit();
  }
  function effects(events,choice,tapped=false){
    const say=(who,text)=>ExoFieldStory.cue(who,text,{essential:true,source:'valley',scene:choice==='sign'?'roll':null});
    for(const e of events){
      if(e.type==='line')say(e.speaker,e.text);
      if(e.type==='effect'){
        if(e.id==='knock'){knock(false);if(!tapped)knock(false,610);pulse=1.1;}
        if(e.id==='reply'){knock(true,tapped?560:1170);knock(true,tapped?1250:1860);pulse=2;}
        if(e.id==='call'||e.id==='beacon'){ExoAmbience.lamp?.('light');pulse=1.7;}
      }
    }
    if(events.some(e=>e.type==='reward'))say('AEGIS',ExoValleyStory.objective(story).text);
  }
  function face(speaker){
    const cls=ExoDelivery.portrait(speaker);
    return cls?`<div class="v-face v-${cls}" aria-hidden="true"></div>`:
    `<div class="v-scope" aria-hidden="true">${Array.from({length:17},(_,i)=>`<i style="--n:${i};height:${13+Math.round(31*Math.abs(Math.cos(i*1.42)))}px"></i>`).join('')}</div>`;
  }
  function show(id,info,reply){
    viewChoices=info.choices;
    const controls=info.choices.map((q,i)=>{
      const echo=q.id==='knock';
      const key=echo?'id="v-echo"':'';
      const label=echo?'敲一下舱壁':q.label;
      return `<button ${key} class="v-option" data-act="${q.id}" onclick="ExoValley.select(${i})"><span>${i+1}</span><strong>${escaped(label)}</strong><b aria-hidden="true">${echo?'○ ○':'↗'}</b></button>`;
    }).join('');
    const lead=reply||info;
    const again=reply?`<p class="v-follow"><b>${escaped(info.speaker)}</b>${escaped(info.text)}</p>`:'';
    modal(info.title,`<section class="v-dialog" id="v-conversation" data-person="${id}">
      <div class="v-side">${face(lead.speaker)}</div>
      <div class="v-copy"><div class="v-cap"><i></i>${escaped(info.title)}</div>
        <h2>${escaped(lead.speaker)}</h2><p>${escaped(lead.text)}</p>${again}
        <div class="v-choices">${controls}</div>
        <button class="v-leave" onclick="closeModal()">${controls?'稍后再说':'回到现场'}</button>
      </div></section>`);
    $('modal').scrollTop=0;
    ExoFieldStory.remember(info.speaker,info.text);
  }
  function open(u,campaign,id){
    const item=near(u);if(!item||id&&item.id!==id)return false;
    id=item.id;
    const info=ExoValleyStory.view(story,id,history(campaign));
    if(!info)return false;
    sequence++;firstTap=null;dialogue=id;
    ExoFieldStory.clear('valley');
    ExoValleyActors.interact(actors,id);
    if(id==='box')ExoValleyActors.interact(actors,'recorder');
    show(id,info);return true;
  }
  function select(index){
    if(!activeDialog()||!Number.isInteger(index)||!viewChoices[index])return;
    const choice=viewChoices[index].id;
    if(choice==='knock'){
      const now=performance.now();
      if(firstTap===null){
        firstTap=now;knock(false);ExoValleyActors.interact(actors,'nest','tap');
        const control=$('v-echo');
        if(control){
          control.innerHTML='<span>1</span><strong>等半拍，再敲一下</strong><b aria-hidden="true">● ○</b>';
          control.dataset.beat='one';control.setAttribute('aria-label','等半拍，再敲一下');
        }
        return;
      }
      if(now-firstTap<240)return; // A double click is one knock.
    }
    Exo.valleyChoice(dialogue,choice);
  }
  function choose(u,campaign,id,choice){
    if(!activeDialog()||id!==dialogue||near(u)?.id!==id)return false;
    const context=history(campaign);
    const action=ExoValleyStory.view(story,id,context).choices.find(o=>o.id===choice);
    if(!action)return false;
    const old=story.stage,events=ExoValleyStory.choose(story,id,choice,context);
    const recorded=save(),tapped=firstTap!==null;
    sequence++;firstTap=null;
    ExoValleyActors.interact(actors,id,choice);
    pulsePoint=points[id];pulse=1;
    ExoFieldStory.remember('陆寻 · 选择',action.label);
    if(choice==='ask'||choice==='play'){
      const reply=events.find(e=>e.type==='line');
      if(reply)ExoFieldStory.remember(reply.speaker,reply.text);
      effects(events.filter(e=>e.type==='effect'),choice);
      show(id,ExoValleyStory.view(story,id,context),reply);
      return recorded;
    }
    closeModal();dialogue='';viewChoices=[];
    if(old!==story.stage||choice==='sign'){changed=true;stamp=-1;}
    ExoFieldStory.clear('valley');
    effects(events,choice,tapped);ExoDelivery.follow(id,choice);
    return recorded;
  }
  function journal(campaign){
    const entry=ExoValleyStory.journal(story,history(campaign)),o=objective();
    return `<section class="v-notes"><div class="v-cap"><i></i>青灯林道　/　现场笔记</div>
      <h3>${o.title}</h3>
      ${entry?'<p>'+escaped(entry)+'</p>':''}
      <strong>${escaped(o.text)}</strong>
      ${story.signed?'<p>有空回谷口看看阿满。她还留着那把扳手。</p>':''}
      <button onclick="Exo.storyLog()">沿途记录　N</button>
      <button onclick="Exo.valleyVisit()">${o.id?'前往线索附近':'重访营灯'}　↗</button>
      <button class="v-return" onclick="Exo.trackCampaign()">${campaign?.state.started?'返回主线任务':'开始主线冒险'}</button>
    </section>`;
  }
  function landmarks(canvasCtx,u,scale,guided=false){
    const g=canvasCtx;
    const next=guided?null:objective().id;
    for(const id of ids){
      const pt=points[id],x=(pt.x-u.x)*scale,y=(pt.y-u.y)*scale;
      if(Math.hypot(x,y)>133)continue;
      g.save();g.translate(x,y);
      g.fillStyle=id===next?'#ffb864':id==='shelter'&&story.signal==='public'?'#abff91':'#cbffff';
      g.strokeStyle='#0d303f';g.lineWidth=2;
      const q=id===next?10:6.5;g.beginPath();g.moveTo(0,-q);g.lineTo(q,0);g.lineTo(0,q);g.lineTo(-q,0);g.closePath();g.fill();g.stroke();
      g.restore();
    }
  }
  function tick({unit,combat,dt,boost,firing,enabled,detour,reduced=false}){
    pulse=Math.max(0,pulse-dt);call=Math.max(0,call-dt);
    active=enabled&&surface(unit)&&!combat.down;
    ExoValleyActors.update(actors,{unit,world:ExoWorld,dt,boost,firing,active,story,reduced});
    if(!active||dt<=0)return;
    if(story.signal==='public'&&d(unit,points.shelter)<137){
      const low=combat.hp<100||unit.energy<99;
      combat.hp=Math.min(100,combat.hp+dt*18);unit.energy=Math.min(100,unit.energy+dt*28);
      if(low&&repair<=0){ExoFieldStory.cue('营灯','维修回路已接通。留在青灯下就好。',{source:'valley'});repair=10;}
    }
    repair=Math.max(0,repair-dt);
    const o=objective();
    if(!seen.has('arrival')&&story.stage==='new'&&d(unit,points.aman)<595){
      seen.add('arrival');ExoFieldStory.cue('阿满',detour?'喂，大个子！往青灯旁边看。穿橙外套的，瞧见我了吗？':'刚从舱里出来的那位！我穿橙外套，在青灯旁边。',{source:'valley',replace:true});
    }
    if(!seen.has('nest')&&o.id==='nest'&&d(unit,points.nest)<310){
      seen.add('nest');ExoFieldStory.cue('AEGIS','橙光在动。松开推进器，听。',{source:'valley'});
    }
    if(!seen.has('fish')&&!story.signed&&story.signal&&d(unit,points.fish)<310){
      seen.add('fish');ExoFieldStory.cue('小鱼','天线底下，拿笔的那个。来，把名字留给我。',{source:'valley'});
    }
  }
  function lure(u,b,rocks,angle){
    if(!surface(u)||b.down||b.trial)return;
    const r=ExoSandbox.lure(b,u,rocks,angle,story.signal==='quiet'?4:8);
    if(r.ok){call=1;ExoValleyActors.interact(actors,'recorder');knock(true);}
    feedback=r.message;feedbackEnd=performance.now()+2600;
    return r;
  }
  let feedback='',feedbackEnd=0;
  function updateHUD(u,b,now,current,detour=false,guided=false){
    const row=$('v-thread'),alt=$('v-alt'),sonar=$('v-sonar');
    if(!row||!alt||!sonar)return;
    const hide=!active||ExoFieldStory.panelOpen||$('exo-survey-console')?.isConnected;
    if(hide){row.hidden=alt.hidden=sonar.hidden=true;return;}
    if(now-stamp<95&&!changed)return;
    stamp=now;changed=false;
    const obj=objective(),marker=points[obj.id],neighbour=near(u);
    const complete=detour&&story.signed;
    const visible=complete||marker&&(detour||d(u,marker)<(guided?155:story.stage==='new'?690:1550));
    row.hidden=!visible;
    if(visible){
      const text=complete?'值班簿已签名　·　回看与返程':(detour?'':'支线　')+marker.name+'　'+Math.ceil(d(u,marker)/18)+' m';
      if(row.textContent!==text)row.textContent=text;
    }
    alt.hidden=!neighbour||current?.kind==='valley'||(neighbour?.id==='lin'&&current?.kind==='story'&&['refuge','stabilizer'].includes(current.id));
    if(!alt.hidden)alt.textContent='Y　'+neighbour.label;
    const intent=ExoSandbox.readIntent(b,u);
    const reply=feedbackEnd>now;
    sonar.hidden=!intent&&!reply&&!b.lurePoint;
    if(!sonar.hidden){
      const value=reply?feedback:intent?intent.label+'　'+Math.ceil(intent.distance/18)+' m　·　'+(b.lureCooldown>0?'声饵 '+Math.ceil(b.lureCooldown)+'s':'声饵 L'):'声饵生效中';
      if(sonar.textContent!==value)sonar.textContent=value;
      sonar.dataset.state=intent?.state||'ping';sonar.title=intent?.hint||'向视线前方发出声饵';
    }
  }
  function hud(){
    return `<button id="v-thread" class="v-thread" hidden onclick="Exo.valleyNotes()"></button>
     <button id="v-alt" class="v-alt" hidden onclick="Exo.valleyTalk()"></button>
     <button id="v-sonar" class="v-sonar" hidden onclick="Exo.valleyLure()"></button>`;
  }
  function nameplate(g,u,c,w,h,project){
    if(!active)return;
    const id=objective().id;
    const focus=near(u);
    const candidates=focus?[focus.id]:id?[id]:['fish','lin'];
    for(const key of candidates){
      const v=key==='nest'?points[key]:actors[key]||points[key];
      const range=d(u,v);if(range>425||range<70)continue;
      const p=project(v.x,v.y,ExoWorld.elevation(v.x,v.y)+132-ExoWorld.elevation(c.x,c.y),c,w,h);
      if(p.d<30||p.y<90||p.y>h-160||p.x<56||p.x>w-56)continue;
      g.save();g.textAlign='center';g.font='600 14px system-ui, sans-serif';g.shadowColor='#050f17';g.shadowBlur=5;
      g.lineWidth=3;g.strokeStyle='#142531ab';g.strokeText(points[key].name,p.x,p.y);
      g.fillStyle='#fff3ca';g.fillText(points[key].name,p.x,p.y);g.restore();
    }
  }
  return {KEY,points,actors,story,bindTrail(reader){readTrail=reader;},get dialogue(){return activeDialog();},objective,rainAt,collide,resolve,near,tick,hud,updateHUD,open,choose,journal,landmarks,nameplate,lure,select,
    get active(){return active;},get pulsePoint(){return pulsePoint;},get pulse(){return pulse;},get call(){return call;},
    get next(){return points[objective().id]||points.shelter;}};
})();
