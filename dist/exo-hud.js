/* Compact driving HUD. Detailed telemetry is opened deliberately, not layered over the map. */
const ExoHUD=(()=>{
 let lastMessage='',messageAt=0,noticeDuration=4000,observation=null,observationAt=0,offRouteSince=0;
 function world(s,t,journey,campaign){
 observation=null;
 const unlocked=id=>typeof ExoArmory!=='undefined'&&ExoArmory.has(id);
 const optional=[['J','军刀','saber'],['K','导弹','cannon'],['V','飞行','jetpack']].map(([k,l,id])=>'<span data-stage="'+id+'" '+(unlocked(id)?'':'hidden')+'><kbd>'+k+'</kbd> '+l+'</span>').join('');
 const keyboard=t.active?'<span><kbd>E / F</kbd> 派车</span>'+optional:s.active&&s.battle?.drill?'<span><kbd>F</kbd> 开火</span><span><kbd>E</kbd> 换射位</span>':s.active?'<span><kbd>F</kbd> 开火</span><span><kbd>T</kbd> 换目标</span><span><kbd>Q / R</kbd> 修正</span>':'<span><kbd>F</kbd> 脉冲炮</span>'+optional;
 const local=ExoWorld.interior?.structure,task=t.active?'Exo.terrainPanel()':s.active?'Exo.firstMission()':local?`Exo.openSiteStory('${local.id}')`:'Exo.campaign()';
 const label=t.active?'判断规则':s.active?'瞄准设置':local?'随身日记':'当前任务';
 const {glyph,shortcut}=ExoFieldUI;
 return `${ExoFieldUI.menu(task,label)}<section id="exo-field" class="exo-world-wrap visual-v13 hud-clean ${s.active?'fc-mode':''} ${t.active?'terrain-mode':''} ${ExoWorld.interior?'facility-mode':ExoWorld.cave?'cave-mode':''}">
 <canvas id="exo-gl" aria-hidden="true"></canvas><canvas class="exo-world" id="exo-world" tabindex="0" aria-label="外星探索。WASD 移动，拖动画面转动镜头，F 开火，空格推进，E 交互。触屏使用摇杆和动作按钮。"></canvas>${ExoVisuals.cockpit()}
 <div id="exo-map-gate" class="exo-map-gate" hidden><section aria-label="地形加载状态"><span class="exo-map-kicker">ECHO–9 / K–09</span><h2 id="exo-map-title"></h2><p id="exo-map-detail" role="status"></p><progress id="exo-map-progress" max="100" value="0" aria-label="地图资源加载进度"></progress><div><button id="exo-map-retry" onclick="location.reload()" hidden>重新加载</button><button onclick="Exo.intro()">返回标题</button></div><small>地图准备好之前，机甲会留在安全处等待。</small></section></div>
 ${ExoFieldUI.meters()}
 <aside class="hud-stack" aria-label="当前任务">
 ${s.active?'<section class="hud-course fire-progress"><span class="hud-eyebrow" id="hud-course-stage">东侧接驳坪</span><div class="hud-samples" id="hud-samples" role="status"></div><small id="hud-course-next"></small><button id="hud-course-move" hidden onclick="Exo.courseMove()"></button></section>':t.active?'<section class="hud-terrain hud-course"><span class="hud-eyebrow">断脊河谷 / 沿途勘测</span><b id="terrain-focus">寻找稳固的观察点</b><small id="terrain-progress">沿途记录 0 / 6</small></section>':local?`<button class="campaign-hud" id="site-investigation" onclick="Exo.openSiteStory('${local.id}')" aria-label="查看随身日记"><span id="site-investigation-floor">现场调查</span><strong id="site-investigation-question"></strong><small id="site-investigation-next">查看已找到的证据与下一条线索</small></button>`:campaign?campaign.hud():journey?journey.hud():''}
 <section class="hud-navigation" id="hud-navigation" hidden><span id="hud-nav-arrow" aria-hidden="true">↑</span><div><b id="hud-nav-name"></b><small id="hud-nav-distance"></small></div><button onclick="Exo.cancelNavigation()" aria-label="取消路线导航">×</button></section><button class="hud-story-recall" id="hud-story-recall" onclick="Exo.trackCampaign()" hidden>重新指路 · 当前主线</button>${typeof ExoValley!=='undefined'?ExoValley.hud():''}<div class="hud-facility" id="hud-facility"  role="status" hidden></div></aside>
 <div class="hud-danger" id="hud-danger" role="status" hidden></div><div class="hud-target" id="hud-target"></div>
 ${ExoFieldUI.radar(s.active||t.active||ExoWorld.interior||ExoWorld.cave)}
 ${!s.active&&!ExoWorld.interior?'<section class="hud-flight" hidden aria-label="飞行控制"><button id="exo-flight" onclick="Exo.flightToggle()">起飞 · V</button><div class="hud-flight-alt"><button id="exo-rise" aria-label="按住上升 R">↑ R</button><button id="exo-descend" aria-label="按住下降 C">↓ C</button></div><small id="flight-readout">地面模式</small><small id="flight-mode">空格 / Shift 推进</small></section>':''}
 <div class="exo-joystick" id="exo-joystick" role="group" aria-label="拖动移动"><span class="exo-stick-ring"></span><span class="exo-stick-knob" id="exo-knob"></span><small>移动</small></div>
 ${!s.active?'<div class="hud-weapons" aria-label="机甲武器"><button id="exo-saber" hidden onclick="Exo.weapon(&quot;saber&quot;)" aria-label="光束军刀 J"><span>╱</span><b>军刀</b><small id="saber-status">J · 12 能量</small></button><button id="exo-missiles" hidden onclick="Exo.weapon(&quot;missiles&quot;)" aria-label="追踪导弹 K"><span>⋮</span><b>导弹</b><small id="missile-status">K · 30 能量</small></button></div>':''}
 <div class="exo-drive-actions"><button id="exo-fire" aria-label="${t.active?'派出探测车':s.active?'按住开火，上下拖动微调瞄准':'按住发射脉冲炮'}">${glyph(t.active?'lab':'pulse')}<span>${t.active?(ExoWorld.cave?'看地形':'派车'):s.active?'开火':'脉冲炮'}</span><kbd>F</kbd></button><button id="exo-boost" aria-label="推进 · 空格">${glyph('wind')}<span>推进</span><kbd>⇧</kbd></button></div>
 <div class="hud-keyboard" aria-label="键盘操控"><span><kbd>WASD</kbd> 移动</span><span><kbd>Space</kbd> 推进</span>${keyboard}<span class="hud-look-hint">拖动 · 环视</span></div>
 <div class="field-utilities">
   ${!s.active&&!t.active?shortcut('cell','取放电池','Exo.batteryAction()','Z','id="hud-battery" hidden'):''}
   ${shortcut('view','切换视角','Exo.toggleView()','G','id="hud-view-toggle"')}
   ${shortcut('center','镜头归位','Exo.cameraReset()','','id="field-center"')}
   <details class="field-more" id="field-more">
    <summary aria-label="更多操作" data-hint="更多操作">${glyph('more')}</summary>
    <div class="field-popover">${!s.active&&!t.active&&!ExoWorld.cave&&!ExoWorld.interior?'<button onclick="Exo.valleyNotes()">再等一声 · 现场笔记</button><button onclick="Exo.valleyLure()">投放声饵 · L</button>':''}${s.active?(s.battle?.drill?'<button onclick="Exo.courseMove()">移入射位</button>':'<button onclick="Exo.courseCycle()">换目标</button>')+'<details class="hud-trim"><summary>瞄准修正</summary><div class="fc-aim-controls"><button id="fc-assist" onclick="Exo.courseAssist()">尚未安装瞄准辅助</button><label for="fc-trim">手动微调 <output id="fc-trim-value">0.0°</output></label><input id="fc-trim" type="range" min="-28" max="28" step=".2" value="0" oninput="Exo.courseTrim(+this.value)"><small>Q / R 调整 · 也可拖动开火键</small></div></details>':t.active?'':'<button id="exo-scan" onclick="Exo.scan()">扫描</button><button class="hud-target-cycle" onclick="Exo.cycleTarget()" aria-label="切换战斗目标 T">换目标 T</button><button class="hud-repair" onclick="Exo.repair()">修复</button>'}<button onclick="Exo.help()">操控指南</button></div></details></div>
 <div class="hud-system-tools" id="hud-system-tools" aria-label="牵引与搬运" hidden><button id="hud-tow" aria-label="按住瞄准牵引索，松开发射">牵引索 X</button><button id="tow-brace" onclick="Exo.towBrace()" aria-label="撑稳稳定架" aria-pressed="false">撑稳 R</button><button id="tow-calibrate" onclick="Exo.towCalibrate()" hidden>拟合修正</button><output id="tow-readout"></output></div>
 <button class="hud-context" id="hud-context" onclick="Exo.interact()" hidden></button><div class="hud-notice" id="hud-notice" role="status"></div><div id="exo-render-warning" role="status"></div>${journey?journey.transmission():''}<div class="field-cue" id="field-cue" hidden></div><aside class="field-observation" id="field-observation" hidden aria-label="眼前的发现"><small>眼前的发现</small><button class="field-observation-close" onclick="Exo.dismissObservation()" aria-label="收起这条发现">×</button><strong id="field-observation-title"></strong><p id="field-observation-copy" role="status" aria-live="polite"></p><button id="field-observation-read">已记在日记里 · 翻看 ↗</button></aside>
 <div hidden><h3 id="exo-mission-name"></h3><p id="exo-objective-copy"></p><span id="exo-combat-stats"></span><span id="cal-field"></span><span id="exo-region"></span><span id="exo-speed"></span><span id="exo-coords"></span><span id="exo-boundary"></span><span id="exo-radio"></span><span id="exo-count"></span></div></section>`;
 }
 function investigation(journey){
  const a=ExoWorld.interior,c=a&&journey?.siteCase?.(a.structure.id);if(!c)return;
  for(const [id,text] of [['site-investigation-floor',`B${a.level+1} · ${c.name}`],['site-investigation-question','留意设备旁的物件'],['site-investigation-next',c.count?'记下了 '+c.count+' 处发现 · 翻开日记':'走近物件按 E，看看留下了什么']]){const node=document.getElementById(id);if(node&&node.textContent!==text)node.textContent=text;}
 }
 function setText(node,value){if(!node)return;value=String(value);if(node.textContent!==value)node.textContent=value;}
 // Repeated writes to reflected properties (hidden, disabled, data-*) can
 // invalidate style even when their values have not changed.
 const q=id=>document.getElementById(id);
 function set(node,key,value){if(node&&node[key]!==value)node[key]=value;}
 function hide(node,value){set(node,'hidden',!!value);}
 function attribute(node,key,value){
  if(node&&node.getAttribute?.(key)!==String(value))node.setAttribute?.(key,String(value));
 }
 const stageKeys=new WeakMap();
 const weapons=[
  {button:'exo-saber',status:'saber-status',stage:'saber',timer:'saberCooldown',cost:12,key:'J'},
  {button:'exo-missiles',status:'missile-status',stage:'cannon',timer:'missileCooldown',cost:30,key:'K'}
 ];
 let lampRevision,lampSummary;
 function update(s,t,b,u,now,yaw=0,campaign=null,interaction){
  const field=q('exo-field'),training=s.active||t.active;
  const systems=typeof ExoSystems!=='undefined'?ExoSystems:null;
  const tool=q('hud-system-tools');
  if(tool&&systems){
   const tow=systems.tow;
   hide(tool,!tow.enabled||training);
   field?.classList.toggle('has-tow',!tool.hidden);
   if(!tool.hidden){
    const button=q('hud-tow'),mode=tow.state.mode;
    setText(button,mode==='aiming'?'松开发射':mode==='attached'?'按住收索':'牵引索 X');
    attribute(button,'aria-label',mode==='attached'?'按住收索，轻按松开':'按住瞄准牵引索，松开发射');
    setText(q('tow-readout'),systems.towHUD());
    attribute(q('tow-brace'),'aria-pressed',systems.bracing||tow.state.braced);
    const cal=q('tow-calibrate');
    if(cal){
     const summary=tow.summary();
     hide(cal,!summary.ready||summary.installed);
     setText(cal,summary.proposed?'安装修正':'拟合修正');
    }
   }
  }
  const hand=q('exo-hand'),held=systems?.carry.hand();
  hide(hand,!held);
  if(held)setText(hand,"手持 "+held.name);
  if(typeof ExoFacilityUI!=='undefined')ExoFacilityUI.status(u);
  dangerStatus(u,b);
  flightStatus(s,t,b,u);
  mapStatus(u);
  const nav=ExoWorld.navigation(u);
  routeStatus(u,training,yaw,campaign,nav);
  const e=b.enemies.find(e=>e.id===b.target&&e.hp>0);
  if(field?.dataset)set(field.dataset,'scene',ExoWorld.scene(u.x,u.y));
  setText(q('hud-location'),ExoWorld.region(u.x,u.y));
  const target=q('hud-target');
  if(e){const distance=!s.active&&Number.isFinite(b.targetInfo?.distance)?b.targetInfo.distance:Math.hypot(e.x-u.x,e.y-u.y),d=Math.round(distance),band=distance<80?'过近 · 请退后':distance<=220?'近距':distance<=450?'中距':'远距',f=s.active?ExoFireControl.features(u,e):null,motion=f&&Math.abs(f.lead)>.08?'横移 '+(f.lead>0?'→':'←'):'静止';setText(target,`${e.sled?'0'+(e.id+1)+' 号标靶':ExoSandbox.name(e)} · ${s.active?ExoFireControl.metres(distance):Math.round(distance/18)} m${e.action?.phase==='windup'?' · '+({charge:'冲锋蓄力 · 侧向闪避',pounce:'扑击准备',mortar:'孢子锁定 · 离开圆圈',shockwave:'冲击波蓄力 · 远离',volley:'弹幕蓄力',spit:'酸液蓄力'}[e.action.kind]||'蓄力'):''}${s.active?' · '+band+' · '+motion:' · '+({fireable:b.aimAssist===false?'射程内 · 前向射击':'可射击',blocked:'有遮挡',detected:'已发现 · 超出炮程'}[b.targetInfo?.kind]||'已发现')}`);
   set(target.dataset,'rank',String(e.level||1));
   set(target.dataset,'lock',s.active?'training':b.targetInfo?.kind||'detected');
  }else setText(target,'');
  if(!s.active)for(const weapon of weapons){
   const el=q(weapon.button),status=q(weapon.status);
   if(!el||!status)continue;
   const {timer,cost,key,stage}=weapon,cool=b[timer]||0;
   const locked=typeof ExoArmory!=='undefined'&&!ExoArmory.has(stage);
   const unavailable=locked||b.down>0||cool>0||u.energy<cost;
   hide(el,locked);
   set(el,'disabled',unavailable);
   set(el.dataset,'ready',String(!unavailable));
   set(el.dataset,'locked',String(locked));
   setText(status,locked?'未研制':b.down>0?'暂时无法行动':cool>0?cool.toFixed(1)+'s':u.energy<cost?'能量不足':key+' · '+cost+' 能量');
  }
  if(typeof ExoArmory!=='undefined'){
   setText(q('exo-cores-n'),ExoArmory.energy);
   setText(q('exo-alloy-n'),ExoArmory.metal);
   if(field){
    if(!stageKeys.has(field))stageKeys.set(field,document.querySelectorAll?.('.hud-keyboard [data-stage]')||[]);
    for(const node of stageKeys.get(field))hide(node,!ExoArmory.has(node.dataset.stage));
   }
  }
  if(s.active){
    const stage=q('hud-course-stage'),last=s.logs.at(-1);
    const key=[last?.id,s.attempt,s.battle.mainKills,s.completed,!!s.installed,s.assist,s.steps].join('|');
    if(s.battle.drill&&stage){
      const cue=ExoFireControl.instruction(s.battle,u),button=q('hud-course-move');
      setText(stage,cue.heading);
      setText(q('hud-samples'),cue.summary);
      setText(q('hud-course-next'),cue.move?'':cue.hint);
      if(button){hide(button,!cue.move);setText(button,cue.hint);}
    }else if(stage&&stage.dataset.progress!==key){
      const progress=ExoFireControl.progress(s);
      stage.dataset.progress=key;
      setText(stage,progress.heading);
      setText(q('hud-samples'),progress.summary);
      setText(q('hud-course-next'),progress.hint);
    }
  }
  const armor=q('field-armor-bar');
  if(armor){
   const hp=Math.max(0,Math.min(100,Math.ceil(b.hp)));
   if(armor.dataset.value!==String(hp)){armor.style.width=hp+'%';armor.dataset.value=String(hp);armor.classList.toggle('low',hp<35);}
  }
  const context=q('hud-context');
  const item=interaction!==undefined?interaction:typeof Exo!=='undefined'?Exo.interaction():null;
  const node=ExoWorld.interior?ExoFacilities.near(u):null;
  let fallback='';
  if(!item?.label){
   const core=ExoWorld.caveData?.core,nearCore=core&&Math.hypot(u.x-core.x,u.y-core.y)<160;
   const p=ExoWorld.portal(u),facility=ExoWorld.buildingPortal?.(u);
   fallback=node?node.clue?(ExoFacilities.done(node)?'再看一遍':node.clue.verb):(ExoFacilities.done(node)?'已完成 · ':'')+node.name:p?(p.id==='exit'?'返回地表':'进入'+p.name):facility?'进入 '+ExoFacilities.label(facility):nearCore?'扫描矿核':'';
  }
  const consoleOpen=!!q('exo-survey-console')?.isConnected||!!ExoFieldStory.panelOpen;
  hide(context,consoleOpen||training||b.down>0||u.flight||b.trial||(!item&&!fallback));
  const batteryButton=q('hud-battery');
  if(batteryButton)hide(batteryButton,training||!(held||systems?.carry.count||item?.kind==='thing'||item?.lamp?.kind==='cache'||item?.kind==='system'));
  const label=item?.label||fallback,detail=item?.detail||(node?'现场物件 · 走近查看':'接驳口');
  field?.classList.toggle('interaction-open',consoleOpen);
  field?.classList.toggle('has-radio',ExoFieldStory.speaking);
  const key=label+'|'+detail;if(context.dataset.prompt!==key){context.dataset.prompt=key;context.dataset.kind=item?.kind||'facility';context.setAttribute('aria-label',label+'，按 E 或点击');context.innerHTML='<span class="hud-context-key">E</span><strong>'+label+'</strong>';}
  const recall=q('hud-story-recall'),goal=campaign?.state.started?campaign.objective():null,lost=goal&&!goal.finished&&!['listen','acknowledge'].includes(goal.action)&&!(item?.kind==='station'&&goal.action==='fire')&&(!nav||nav.offRoad||!nav.target.story);if(!lost)offRouteSince=0;else if(!offRouteSince)offRouteSince=now;hide(recall,training||b.trial||ExoWorld.cave||consoleOpen||!lost||now-offRouteSince<2500);

  const cells=q('exo-cells');
  if(cells&&typeof ExoLampRepair!=='undefined'){
   // Modern inventory changes (including repairs) advance this revision.
   // Keep reading the legacy save directly when there is no revision.
   const revision=systems?.available?systems.things?.revision:undefined;
   if(revision===undefined||lampRevision!==revision){
    lampRevision=revision;
    lampSummary=ExoLampRepair.summary();
   }
   hide(cells,training);
   setText(q('exo-cells-n'),lampSummary.cells);
   hide(q('exo-cells-max'),systems&&!systems.available);
   set(cells,'title','已修好的灯 '+lampSummary.fixed+' / '+lampSummary.total);
  }
  const raw=q('exo-radio').textContent;if(raw!==lastMessage){lastMessage=raw;messageAt=now;const shot=s.logs.at(-1);noticeDuration=s.active&&/已记录/.test(raw)?1500:4000;setText(q('hud-notice'),s.active&&/已记录/.test(raw)&&shot?`样本 #${shot.id} · ${ExoFireControl.metres(shot.distance)} m · 磁 ${shot.wind>=0?'+':''}${shot.wind.toFixed(1)} · 横移 ${Math.abs(shot.lead)>.08?(shot.lead>0?'→':'←'):'静止'}`:raw);}
  set(q('hud-notice').style,'opacity',!observation&&!ExoFieldStory.speaking&&!consoleOpen&&now-messageAt<noticeDuration?'1':'0');
  fieldObservation(u,b,now);
 }
 function observeObject(clue){observation={...clue,remaining:16};observationAt=performance.now();const q=id=>document.getElementById(id),el=q('field-observation');if(!el)return;el.hidden=false;setText(q('field-observation-title'),clue.object);setText(q('field-observation-copy'),clue.observation);q('field-observation-read').setAttribute('onclick',"Exo.readRecord('"+clue.id+"')");const other=q('exp-transmission');if(other)other.hidden=true;}
 function dismissObservation(){observation=null;const el=document.getElementById('field-observation');if(el)el.hidden=true;}
 function fieldObservation(u,b,now){const q=id=>document.getElementById(id),panel=q('field-observation'),cue=q('field-cue');if(!panel||!cue)return;const danger=b.down>0||b.bolts?.some(b=>b.enemy)||b.hazards?.length||b.enemies?.some(e=>e.hp>0&&Math.hypot(e.x-u.x,e.y-u.y)<650),paused=q('modal')?.open;
  if(observation){if(!danger&&!paused)observation.remaining-=Math.max(0,Math.min(.1,(now-observationAt)/1000));if(observation.remaining<=0)dismissObservation();}observationAt=now;hide(panel,!observation||danger||paused);
  const near=!observation&&!danger&&!paused&&typeof ExoFieldClues!=='undefined'?ExoFieldClues.nearby(ExoWorld.interior,u,ExoFacilities.done):null;
  // Let the room be seen before describing it. A short object name appears
  // only at inspection distance; interpretation still follows a chosen action.
  hide(cue,!near||Math.hypot(u.x-near.node.x,u.y-near.node.y)>250);if(near&&!cue.hidden&&cue.textContent!==near.object)cue.textContent=near.object;
 }
 function dangerStatus(u,b){const el=document.getElementById('hud-danger');if(!el)return;const d=ExoWorld.danger(u),r=u.terrainRisk;hide(el,!d&&!r);if(el.hidden)return;const text=d?(d.fatal?'闯入禁区 · 机甲无法行动 · '+Math.ceil(b.down)+' 秒后返回营地':d.name+' · 距危险边界 '+Math.max(0,Math.round((d.distance-320)/18))+' m · 请立即返回'):r.name+' · '+(r.trained?(r.pass?'模型建议低速通过 · 留意路面':'模型建议绕行 · 风险制动已开启'):'先观察路面 · 地形判断尚未学会');if(el.textContent!==text)el.textContent=text;set(el.dataset,'fatal',String(!!d?.fatal));}
 function caveAtlas(u){const data=ExoWorld.caveData,sx=x=>x/data.width*700,sy=y=>y/data.height*470;return `<div class="fc-panel"><div class="fc-eyebrow">SUBSURFACE / CONNECTED CAVERNS</div><h2>${ExoWorld.cave.name}</h2>${ExoWorld.cave.id==='survey'?'<button onclick="Exo.wildsMap()">查看河谷与洞口路线 ↗</button>':`<button onclick="Exo.regionArchive(${ExoWorld.cave.id==='basalt'?5:6},'interior')">查看洞穴图册 ↗</button>`}<p>${data.rooms.length} 座岩厅 · 连通隧道 · 青色灯标引路</p><svg class="exo-atlas" viewBox="0 0 700 470" role="img" aria-label="相连岩厅、入口与矿核的地下地图"><rect width="700" height="470" fill="#071822"/>${data.tunnels.map(t=>`<path d="M${sx(t.a.x)} ${sy(t.a.y)} L${sx(t.b.x)} ${sy(t.b.y)}" stroke="#477477" stroke-width="${t.r/data.width*700*2}" fill="none" stroke-linecap="round"/>`).join('')}${data.rooms.map(r=>`<ellipse cx="${sx(r.x)}" cy="${sy(r.y)}" rx="${r.r/data.width*700}" ry="${r.r/data.height*470}" fill="${r===data.core?'#67412c':'#163c45'}" stroke="#70c4be"/><text x="${sx(r.x)}" y="${sy(r.y)}" text-anchor="middle" fill="#d7f5ef" font-size="10">${r.id+1}</text>`).join('')}<circle cx="${sx(ExoWorld.entry.x)}" cy="${sy(ExoWorld.entry.y)}" r="6" fill="#8cffe0"/><text x="${sx(ExoWorld.entry.x)+10}" y="${sy(ExoWorld.entry.y)+4}" fill="#b6ffe8" font-size="11">升降台 / 返回地表</text><circle cx="${sx(data.core.x)}" cy="${sy(data.core.y)}" r="6" fill="#ffc27a"/><circle cx="${sx(u.x)}" cy="${sy(u.y)}" r="5" fill="white" stroke="#04121a" stroke-width="2"/></svg><div class="cave-room-index">${data.rooms.map(r=>`<span>${String(r.id+1).padStart(2,'0')} · ${r.name}</span>`).join('')}</div><p>白点是你，青点是入口，橙点是矿核。${ExoWorld.cave.id==='survey'?'这处勘测洞没有守卫。青灯标记稳固路面，避开橙灯旁的薄壳地面，到深处按 E 回收勘测核心。':'跟着灯标深入洞穴，击败矿核附近的守卫后按 E 扫描。'}地下无法起飞，可以按空格加速前进。</p><button class="primary" onclick="closeModal()">继续探索</button></div>`;}
 function flightStatus(s,t,b,u){
  if(s.active)return;
  const button=q('exo-flight');
  if(!button)return;
  const f=u.flight,jetLocked=typeof ExoArmory!=='undefined'&&!ExoArmory.has('jetpack');
  const host=button.closest?.('.hud-flight');
  if(host)hide(host,jetLocked&&!f);
  setText(button,f?(f.mode==='landing'?'取消降落 · V':'降落 · V'):jetLocked?'喷气背包未研制':'起飞 · V');
  set(button,'disabled',b.down>0||!!ExoWorld.cave||jetLocked&&!f);
  attribute(button,'aria-pressed',!!f);
  const rise=q('exo-rise'),descend=q('exo-descend');
  hide(rise,!f);
  hide(descend,!f);
  set(rise,'disabled',!f||b.down>0);
  set(descend,'disabled',!f||b.down>0);
  setText(q('flight-readout'),f?Math.round(f.clearance/18)+' m 高度 · '+Math.round(Math.hypot(u.vx,u.vy)/18*3.6)+' km/h':'地面模式');
  setText(q('flight-mode'),f?(f.mode==='landing'?'请移到空地 · 自动降落':f.obstructed?'正在上升避开地形':f.boostLock?'能量恢复中':u.flightNotice==='高速推进'?'高速推进 · 松开方向键悬停':'R ↑ / C ↓ · 空格推进'):ExoWorld.cave?'地表可起飞':jetLocked?'空格 / Shift 小跑':'空格 / Shift 推进');
  set(q('exo-field').dataset,'flying',String(!!f));
 }
 function routeStatus(u,paused,yaw,campaign,nav){const panel=document.getElementById('hud-navigation');if(!panel)return;const objective=document.getElementById('campaign-hud'),shared=!!campaign?.state.started&&(!nav||nav.target.story);hide(objective,paused||!shared);setText(document.getElementById('campaign-hud-distance'),nav&&shared&&!nav.arrived?Math.max(1,Math.round(nav.remaining/18))+' m':'');hide(panel,paused||!nav||shared);if(panel.hidden)return;
  setText(document.getElementById('hud-nav-name'),nav.target.name);
  setText(document.getElementById('hud-nav-distance'),nav.arrived?(nav.target.story?'已到达 · 按 E 查看':'已到达'):(nav.offRoad?'偏离主路 · 跟随方向返回 · ':'沿路 ')+Math.max(1,Math.round(nav.remaining/18))+' m');
  const angle=Math.atan2(nav.next.x-u.x,-(nav.next.y-u.y))+yaw,arrow=document.getElementById('hud-nav-arrow');setText(arrow,nav.arrived?'✓':'↑');set(arrow.style,'transform',nav.arrived?'none':`rotate(${angle}rad)`);
 }
 function mapStatus(u){if(typeof ExoMapStatus==='undefined')return;const q=id=>document.getElementById(id),gate=q('exo-map-gate');if(!gate)return;const status=ExoMapStatus.snapshot(),inside=!ExoWorld.cave&&ExoCanyonV2.inZone(u.x,u.y,20);hide(gate,(!inside&&!status.initializing)||!status.blocked);if(gate.hidden)return;setText(q('exo-map-title'),status.title);setText(q('exo-map-detail'),status.detail);set(q('exo-map-progress'),'value',status.percent);hide(q('exo-map-progress'),status.state==='error');hide(q('exo-map-retry'),status.state!=='error');set(gate.dataset,'state',status.state);}
 function menu(s,b){return `<div class="fc-panel"><div class="fc-eyebrow">EXPEDITION / CONTROL</div><h2>任务与机甲</h2><div class="fc-buttons"><button onclick="Exo.campaign()">当前任务与旅途记录</button><button onclick="Exo.journal('regions')">地区图册 · 36 张风景与设定图</button><button onclick="Exo.journal('upgrades')">我的等级与机甲升级</button></div><p>${ExoWorld.interior?'三层可探索设施：恢复供电、搜集档案、回收物资和核心。打开地图查看当前层，接驳大厅可修复装甲。':ExoWorld.cave?ExoWorld.cave.desc:'九个地区包含机库、精炼厂、观测站与前哨建筑，并由勘探道路相连。地下入口通向相连的岩厅与旧勘测通道。外缘红色禁区有无法交战的虚空利维坦，越界后机甲会立即无法行动。打开世界地图设定目的地，沿路标驾驶即可到达，无需切换地图。K–09 洞穴可直接走入。'}</p><div class="fc-buttons"><button onclick="closeModal();Exo.firstMission()">维修间 · 校准瞄准</button><button onclick="Exo.wildsMap()">河谷 · 沿途勘测</button><button onclick="closeModal();Exo.canyonExplore()">探索 K–09 层岩峡谷</button><button onclick="Exo.travel()">世界地图</button><button onclick="Exo.combatTrial()">异兽与武器试炼</button><button onclick="Exo.help()">操控说明</button><button onclick="closeModal();Exo.flagship()">HELIOS 旗舰机库</button><button onclick="Exo.graphics()">画面设置</button><button onclick="Exo.visualArchive()">远星画册</button><button onclick="Exo.audioToggle()" id="exo-sound">切换声音</button><button onclick="closeModal();Exo.toggleCockpit()">切换完整驾驶舱 / 开阔视野</button></div><p>装甲 ${Math.ceil(b.hp)} · 击败 ${b.kills} · 合金 ${b.scrap}。射击记录可以在瞄准设置中查看。</p><details><summary>AEGIS · 飞行系统</summary><p><b>V / 起飞与降落</b> · 开阔地表启动飞行，松开方向键自动悬停。再次按 V 平稳着陆。</p><p><b>R / C</b> · 上升 / 下降；手机按住左侧 ↑ / ↓ 按钮。</p><p><b>空格 / Shift / 推进按钮</b> · 高速飞行。起飞消耗 10 能量，推进持续耗能；巡航与悬停恢复能量。</p><p>峡谷岩壁会触发自动爬升。岩顶、陡坡与岩石上方无法降落；洞室与维修靶场使用地面驾驶。</p></details><details><summary>AEGIS · 武器配置</summary><p><b>F / 脉冲炮</b> · 按住连射，自动锁定近处目标。</p><p><b>J / 光束军刀</b> · 近距前方扇形斩击；12 能量，0.85 秒冷却。</p><p><b>K / 追踪导弹</b> · 三联追踪齐射与范围爆炸；30 能量，5.5 秒冷却。射程比脉冲炮更远，岩石可以阻挡导弹。</p><p>推进与特殊武器共用能量。开启勘测工具后，F 用来派出探测车；J、K 仍可使用武器。</p></details><details><summary>异星生物 · 攻击与应对</summary>${ExoSandbox.ranks.map((r,i)=>`<p><b>Lv.${i+1} ${r.species}</b> · 装甲 ${r.hp}<br>${r.tactic}</p>`).join('')}</details><button onclick="closeModal();Exo.intro()">返回标题</button><button class="primary" onclick="closeModal()">继续驾驶</button></div>`}
 function atlas(u,terrainState={},campaign=null){if(ExoWorld.interior)return ExoFacilityUI.atlas(u);if(ExoWorld.cave)return caveAtlas(u);if(typeof ExoSurveyUI!=='undefined')return ExoSurveyUI.atlas(u,campaign);const W=ExoWorld.surfaceWidth,H=ExoWorld.surfaceHeight,sx=x=>x/W*700,sy=y=>y/H*450,nav=ExoWorld.navigation(u),line=points=>points.map(p=>`${sx(p.x)},${sy(p.y)}`).join(' ');
  let marks='<path d="M18 90V450H700V0H175" fill="none" stroke="#e05279" stroke-width="15" opacity=".35"/><text x="495" y="440" fill="#ff8da5" font-size="11">外缘禁区 · 虚空利维坦</text>';for(const f of ExoWorld.features){for(const scale of [.6,1,1.4])marks+=`<ellipse cx="${sx(f.x)}" cy="${sy(f.y)}" rx="${f.rx/W*700*scale}" ry="${f.ry/H*450*scale}" fill="${f.kind==='peak'?'#97856b18':'#63cdd418'}" stroke="${f.kind==='peak'?'#d8b18366':'#83dce488'}"/>`;marks+=`<text x="${sx(f.x)}" y="${sy(f.y)-15}" fill="#b2b5a9" font-size="10">${f.name}</text>`}
  for(const r of ExoWorld.roads)marks+=`<polyline points="${line(r.points)}" fill="none" stroke="#080f16" stroke-width="6"/><polyline points="${line(r.points)}" fill="none" stroke="#7baea5" stroke-width="2" stroke-linejoin="round"/>`;
  if(typeof ExoTerrainWilds!=='undefined'){const d=ExoTerrainWilds,b=d.bounds;marks+=`<a href="#" onclick="event.preventDefault();Exo.wildsMap()" aria-label="打开断脊河谷勘测地图"><rect x="${sx(b.minX)}" y="${sy(b.minY)}" width="${sx(b.maxX-b.minX)}" height="${sy(b.maxY-b.minY)}" fill="#8ac5b313" stroke="#9bc9b1" stroke-width="1.4" stroke-dasharray="4 3"/><polyline points="${line(d.river.points)}" fill="none" stroke="#80b8c7" stroke-width="3"/><circle cx="${sx(d.spawn.x)}" cy="${sy(d.spawn.y)}" r="4" fill="#d5d6b1"/><text x="${sx(b.minX)+3}" y="${sy(b.maxY)-5}" fill="#d6e7cb" font-size="10">断脊河谷 ↗</text></a>`;}
  if(nav)marks+=`<polyline points="${line(nav.ahead||nav.route.points)}" fill="none" stroke="#ffcd83" stroke-width="3" stroke-linejoin="round"/>`;
  marks+=`<rect x="${sx(2340)}" y="${sy(4660)}" width="${sx(2520)}" height="${sy(2520)}" fill="#83d8ce0d" stroke="#9ceee070" stroke-dasharray="5 3"/><text x="${sx(2340)}" y="${sy(4660)-8}" fill="#c8fff2" font-size="10">K–09 · 层岩峡谷</text>`;
  for(const c of ExoWorld.caves)marks+=`<circle cx="${sx(c.x)}" cy="${sy(c.y)}" r="4" fill="#e8a16b"/>`;
  for(const [i,c] of ExoWorld.surfaceCamps.entries())marks+=`<a href="#" onclick="event.preventDefault();Exo.navigate(${i})" aria-label="沿道路前往${c.name}"><circle cx="${sx(c.x)}" cy="${sy(c.y)}" r="10" fill="#122e33" stroke="#a0e8d8"/><text x="${sx(c.x)}" y="${sy(c.y)+4}" text-anchor="middle" fill="#d7fff2" font-size="11">${i+1}</text><title>${c.name}</title></a>`;
  if(typeof ExoTrainingGround!=='undefined'){for(const site of ExoTrainingGround.terminals)marks+=`<circle cx="${sx(site.x)}" cy="${sy(site.y)}" r="5" fill="#e9c680"/><text x="${sx(site.x)+12}" y="${sy(site.y)+4}" fill="#e9c680" font-size="10">${site.id==='fire'?'K–09 靶场':'南谷路口'}</text>`;}
  const player=ExoWorld.cave?ExoWorld.cave:u;
  return `<div class="fc-panel atlas-connected"><div class="fc-eyebrow">ECHO–9 / ONE CONTINUOUS WORLD</div><h2>世界地图</h2><p class="atlas-lead">主路按故事顺序向前，琥珀色支路带你看看周围，再接回青灯。远方地区收在总览中。</p>${campaign?`<section class="campaign-active"><span class="campaign-step-number">${campaign.objective().finished?'✓':String(campaign.objective().episode).padStart(2,'0')}</span><div><span class="campaign-kicker">旅途中的下一步</span><h3>${campaign.objective().title}</h3><p>${campaign.objective().instruction}</p><button onclick="Exo.trackCampaign()">${campaign.objective().label} →</button></div></section>`:''}${typeof ExoStoryMap!=='undefined'?ExoStoryMap.panel(u,campaign):''}${typeof ExoTerrainWildsUI!=='undefined'?ExoTerrainWildsUI.teaser(terrainState):''}<details class="atlas-fast-travel story-world-overview"><summary>九境总览 · 远行与返程道路</summary><svg class="exo-atlas" viewBox="-15 -15 730 480" role="img" aria-label="九个地区由连续道路连接的世界地图"><defs><pattern id="atlas-grid" width="35" height="30" patternUnits="userSpaceOnUse"><path d="M35 0H0V30" fill="none" stroke="#45606b" stroke-opacity=".18"/></pattern></defs><rect width="700" height="450" rx="5" fill="#102028"/><rect width="700" height="450" fill="url(#atlas-grid)"/>${marks}<circle cx="${sx(player.x)}" cy="${sy(player.y)}" r="4" fill="white" stroke="#09121b" stroke-width="2"/></svg><div class="atlas-legend"><span>━ 勘探道路</span><span>● 营地 / 地区</span><span>○ 当前位置${ExoWorld.cave?'（地表洞口）':''}</span><span>● 地下入口</span><span style="color:#ff91ab">━ 致命外缘禁区</span></div><p>${ExoWorld.cave?'你在地下洞室。请从入口返回地表，再设定陆路导航。':'选一个想去的地方，地图会为你标出路线。跟着浅色道路和青色路灯前进，就能到达。想省去路程，也可以展开下方的“快速旅行”。'}${nav?' 当前目的地：'+nav.target.name+'。':''}</p></details><details class="atlas-fast-travel"><summary>远方的地区 · 选择道路目的地</summary>${ExoRegionArt.atlasCards(ExoWorld.surfaceCamps,nav?.route.destination)}</details>${nav?'<button onclick="Exo.cancelNavigation();Exo.travel()">取消这条路线</button>':''}<details class="atlas-fast-travel"><summary>快速旅行 · 直接到达营地</summary><p>想马上到达？选择营地即可跳过路程。</p><div class="atlas-camps">${ExoWorld.surfaceCamps.map((c,i)=>`<button onclick="closeModal();Exo.jump(${i})">快速旅行 · ${c.name}</button>`).join('')}</div></details>${typeof ExoFacilityUI!=='undefined'?'<details class="atlas-fast-travel"><summary>已标注的设施与入口</summary>'+ExoFacilityUI.directory()+'</details>':''}<p class="atlas-note">青灯主路连接当前故事。沿南行路抵达河谷后，洞口按 E 进入；沿路勘测可以随时停下或继续。</p><button class="primary" onclick="closeModal()">继续驾驶</button></div>`;
 }
 return {setText,world,update,investigation,menu,atlas,observeObject,dismissObservation,get observing(){return !!observation;}};
})();
if(typeof module!=='undefined')module.exports=ExoHUD;
