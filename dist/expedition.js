/* Standalone expedition lifecycle. In-world tools and game saves belong to EXO. */
const Exo=(()=>{
 const comfort=(()=>{try{return {aimAssist:true,combatCamera:true,zoom:1,...JSON.parse(localStorage.getItem('exo-comfort-v1')||'{}')}}catch{return {aimAssist:true,combatCamera:true,zoom:1}}})();
 const M=ExoMotion;const surfaceCombat=ExoSandbox.create(),caveBattles=new Map(),facilityBattles=new Map(),terrain=ExoTerrainCourse.restore();let combat=surfaceCombat,trialBattle=false;const fireCourse=ExoFireControl.restore();let aimPointer=null,viewPointer=null;let calCooldown=0;let valleyDetour=false,hasSortie=false,hubSection='journey';let firing=false,mode='',raf=0,timer=0,last=0,canvas,ctx,w=0,h=0,camera={x:0,y:0,yaw:0,pitch:.32,distance:760,firstPerson:(()=>{try{return localStorage.getItem('exo-view-v1')==='first'}catch{return false}})()},unit=M.create(),input={x:0,y:0},keys=new Set(),boost=false,verticalInput=0,target=null,scan=null,particles=[],footprints=[],lastFoot=0,found=new Set(),joyId=null,muted=typeof ExoAmbience!=='undefined'?!ExoAmbience.enabled:true,audio=null,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 try{found=new Set(JSON.parse(localStorage.getItem('exo-discoveries-v1')||'[]').filter(x=>Number.isInteger(x)&&x>=0&&x<6))}catch{}
 const armory=window.ExoArmory;
 // Exploration funds mech development: each first-time discovery adds materials.
 function armoryReward(e){const r=armory?.explore(e);if(!r)return;const text='探索补给 · '+[r.energy?'能源晶核 +'+r.energy:'',r.metal?'合金 +'+r.metal:''].filter(Boolean).join(' · ');const radio=document.getElementById('exo-radio');if(radio&&mode==='world')radio.textContent=text;}
 const journey=ExoProgress.create({storage:window.localStorage||localStorage,structures:ExoWorld.structures,sites:M.sites,camps:ExoWorld.surfaceCamps,caves:ExoWorld.caves,label:ExoFacilities.label,onAward:armoryReward});
 armory?.retro(journey.state.earned);
 if(typeof ExoLampRepair!=='undefined')ExoLampRepair.setReader(id=>journey.trailEarned.includes(id));
 const lampNear=()=>typeof ExoLampRepair!=='undefined'&&mode==='world'&&!ExoWorld.cave&&!ExoWorld.interior&&!unit.flight&&!combat.trial?ExoLampRepair.near(unit):null;
 function lampSay(r,lamp){combat.message=r.message;document.getElementById('exo-radio').textContent=r.message;document.getElementById('exo-world')?.focus({preventScroll:true});if(r.sound&&typeof ExoAmbience!=='undefined')ExoAmbience.lamp?.(r.sound,lamp.x,lamp.y);}
 function lampAct(lamp){clearDrive();if(typeof ExoLampWiring!=='undefined'&&ExoLampWiring.open)return;const r=ExoLampRepair.act(lamp);
  // Repairs go through the junction box; the cell is only used once it is wired.
  if(r.wiring&&typeof ExoLampWiring!=='undefined'){ExoLampWiring.start({title:'检修 · '+lamp.name,seed:lamp.id,onDone:()=>{clearDrive();lampSay(ExoLampRepair.repair(lamp),lamp);},onCancel:()=>{clearDrive();lampSay({message:'接线没有完成，电池还在你手里。'},lamp);}});return;}
  if(r.wiring)r.message=ExoLampRepair.repair(lamp).message;lampSay(r,lamp);}
 journey.migrate({found:[...found],facilities:ExoFacilities.progress,fire:!!ExoFireControl.progress(fireCourse).cleared,terrain:terrain.unlocked});
 const campaignState=typeof ExoCampaign!=='undefined'?ExoCampaign.create({storage:window.localStorage||localStorage,fireAPI:ExoFireControl,points:{manifest:typeof ExoStoryRoute!=='undefined'?ExoStoryRoute.manifest:null,bay:typeof ExoStoryRoute!=='undefined'?ExoStoryRoute.bay:null,bypass:ExoTrainingGround.campaign.trench,mother:typeof ExoStoryRoute!=='undefined'?ExoStoryRoute.mother:null,captain:typeof ExoStoryRoute!=='undefined'?ExoStoryRoute.captain:null,spawn:ExoTrainingGround.campaign.start,route:[{...ExoTrainingGround.campaign.caution,name:'断路警戒灯',listen:true,radius:100,instruction:'旧路塌了。靠近断口的橙色警戒灯，调出它截下的短波。'},...ExoTrainingGround.campaign.bypass.map((p,i)=>({...p,name:i?'东侧绕行出口':'东侧绕行路标',radius:100,instruction:'跟着东侧的青色路灯绕过去，避开断裂的旧路。'})),{...ExoTrainingGround.campaign.exit,name:'青灯林道入口',radius:110,instruction:'回到峡谷道路上。沿青色路灯走，前面似乎有人维护。'}],lamps:ExoGreenTrail.records.map(r=>({x:r.x,y:r.y,radius:160})),refuge:{...ExoWorld.structures.find(s=>s.id==='k09-hero-hangar').entrance,radius:140},range:{...ExoTrainingGround.terminals.find(p=>p.id==='fire'),radius:114}}}):null;
 ExoValley.bindTrail(()=>journey.trailEarned);
 const opening=ExoOpening.create({storage:window.localStorage||localStorage,completed:!!campaignState?.state.done.includes('crash'),onKnock:remote=>{try{ExoAmbience.knock(remote);}catch{}}});
 let openingView=camera.firstPerson,replaySnapshot=null;
 let surveyPanel=null,surveySession=null,surveyId=null,surveyVisitAt=0;
 const terrainField=typeof ExoTerrainField!=='undefined'?ExoTerrainField.create():null;
 let campaignPoll=0,checkpointAt=0,campaignTracked=true,campaignGuideTarget='';
 function observeCampaign(){if(!campaignState||valleyDetour)return false;const changed=campaignState.observe({unit,fireCourse,earned:journey.state.earned,enabled:!combat.trial&&!opening.active,interior:ExoWorld.interior,cave:ExoWorld.cave,battle:fireCourse.active?fireCourse.battle:combat});
  if(changed){
    const done=campaignState.state.done;
    for(const beat of ['model','defense'])if(done.includes(beat))ExoFieldStory.say(beat);
    if(done.includes('defense'))ExoFieldStory.archiveScene('model');
  }
  return changed;
 }

 function expeditionActive(){return !fireCourse.active&&!combat.trial&&!opening.active;}
 function syncUpgrades(){if(campaignState?.state.finished)ExoSystems.unlockDepot();const bonus=journey.bonuses(expeditionActive());combat.expeditionBonus=bonus;unit.energyRegenMultiplier=(1+bonus.regen)*(expeditionActive()?(campaignState?.bonuses().stabilizer||1):1);combat.onDefeat=e=>journey.onDefeat(e,expeditionActive());}
 const images={};for(const [k,v] of Object.entries({surface:'exo-surface.webp',mech:'exo-mech.webp'})){images[k]=new Image();images[k].src='assets/'+v}
 function stop(){ExoDelivery.stop();closeSurvey();if(typeof ExoFacilities!=='undefined')ExoFacilities.save();cancelAnimationFrame(raf);document.getElementById("exo-return-sandbox")?.remove();ExoStory.stop();ExoVisuals.stop();clearTimeout(timer);keys.clear();firing=false;aimPointer=null;viewPointer=null;input={x:0,y:0};boost=false;verticalInput=0;target=null;joyId=null;mode='';if(typeof ExoLampWiring!=='undefined')ExoLampWiring.cancel()}
 function frame(content){document.getElementById('app').innerHTML='<main class="exo">'+content+'</main>';window.scrollTo(0,0)}
 function sound(freq=180,duration=.16){if(muted)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(freq*.45,audio.currentTime+duration);g.gain.setValueAtTime(.055,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch{}}
 function intro(){if(ExoSaveBackup.blocked){stop();frame(ExoSaveUI.recovery());return;}if(mode==='world'&&!ExoWorld.cave&&!opening.active&&!valleyDetour)campaignState?.checkpoint(unit);closeModal();stop();document.getElementById('exo-archive-back')?.remove();mode='intro';frame(ExoShell.title({hasSortie:hasSortie&&!valleyDetour,state:journey.state,objective:campaignState?campaignState.objective():journey.objective(),campaign:campaignState?.state}))}
 function resume(){if(ExoSaveBackup.blocked){intro();return;}closeModal();if(mode==='world')return;if(hasSortie&&!valleyDetour)world();else if(campaignState)startCampaign();else Exo.freeExplore();}
 function terminal(section,content,detail=''){
  clearDrive();hubSection=section;
  if(typeof ExoDiary!=='undefined'&&content.includes('class="field-diary"')){modal('残页日记',ExoDiary.frame(content));return;}
  modal('远星协议 / 驾驶日志',ExoShell.panel({section,content,detail,state:journey.state,inWorld:mode==='world',activity:fireCourse.active?'瞄准训练':terrain.active?'沿途地形勘测':combat.trial?'战斗试炼':hasSortie?'自由探索':'准备出发'}));
 }
 function openSiteStory(id){if(!ExoWorld.structures.some(s=>s.id===id)||!journey.siteHTML)return;terminal('archive',journey.siteHTML(id),'随身日记');}
 function followEvidence(id,index=-1){
  const s=ExoWorld.structures.find(s=>s.id===id);if(!s||!Number.isInteger(index)||index < -1||index>6)return;
  if(ExoWorld.interior?.structure.id===id){terminal('map',ExoFacilityUI.atlas(unit,index<0?null:index),'寻找现场记录');return;}
  const name=ExoFacilities.label(s),intro=ExoLore.siteIntro?.(s),floor=index<0?'进入建筑后，先查看随身日记。':index===6?'封存核心位于 B3。进入建筑后，从“随身日记”查看前往核心室的路线。':`记录位于 B${Math.floor(index/2)+1}。进入建筑后，从“随身日记”再次选择这条线索，即可查看室内路线。`;
  const escape=v=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  terminal('map',`<div class="fc-panel"><div class="fc-eyebrow">下一处调查地点</div><h2>${escape(name)}</h2><p>${escape(intro?.question||'到现场看看留下了什么。')}</p><p>${floor}</p>${ExoWorld.cave?'<p>你还在地下。先返回地表，再沿道路前往这座建筑。</p>':'<p>导航会标出地表路线。沿途仍需留意岩壁、河流和建筑入口。</p>'}<div class="fc-buttons">${ExoWorld.interior?`<button class="primary" onclick="Exo.evacuateFacility();Exo.routeEvidence('${id}')">返回地表并标记路线</button>`:ExoWorld.cave?'<button class="primary" onclick="closeModal()">继续探索 · 先返回地表</button>':`<button class="primary" onclick="Exo.routeEvidence('${id}')">${hasSortie?'标记前往入口的路线':'出发并标记路线'}</button>`}<button onclick="Exo.openSiteStory('${id}')">查看随身日记</button></div></div>`,'跟进线索');
 }
 function routeEvidence(id){
  const s=ExoWorld.structures.find(s=>s.id===id);if(!s||ExoWorld.cave)return;if(trialBattle)leaveCave();
  if(!hasSortie)Exo.freeExplore();clearDrive();fireCourse.active=false;terrain.active=false;fireCourse.uiPending=null;terrain.uiPending=null;terrain.probe=null;
  const route=ExoWorld.navigatePoint(unit,{...s.entrance,name:ExoFacilities.label(s)+' · 入口',radius:95});if(!route)return;
  world();combat.message='已标出前往 '+ExoFacilities.label(s)+' 的路线。到入口按 E；进入后可在“随身日记”中查看记录所在的房间。';document.getElementById('exo-radio').textContent=combat.message;
 }
 function hub(section='journey',view='records'){closeSurvey();
  if(!ExoShell.sections.some(s=>s[0]===section))section='journey';
  let content;
  if(section==='map')content=ExoHUD.atlas(hasSortie?unit:campaignState?.state.checkpoint||ExoTrainingGround.campaign.start,terrain,campaignState);
  else if(section==='mech')content=journey.journal('upgrades');
  else if(section==='archive')content=ExoEastUI.banner(true)+(view==='regions'?ExoShell.archiveNav(view):ExoDelivery.link(campaignState))+journey.journal(view==='regions'?'regions':'records')+(view==='regions'?'':ExoValley.journal(campaignState));
  else if(section==='training')content=ExoEastUI.banner()+(typeof ExoTrainingUI!=='undefined'?ExoTrainingUI.summary({fire:fireCourse,terrain}):'')+ExoShell.training({fire:fireCourse.active,terrain:terrain.active,trial:!!combat.trial});
  else if(section==='settings')content=ExoShell.settings({muted,fullCockpit:!!document.getElementById('exo-field')?.classList?.contains('full-cockpit'),inWorld:mode==='world',stats:window.ExoPremium?.stats,comfort});
  else content=campaignState?(valleyDetour?ExoValley.journal(campaignState):campaignState.panel())+ExoDelivery.link(campaignState)+'<details class="campaign-roadmap"><summary>自由探索 · 当前目标</summary>'+journey.journal('journey')+'</details>':journey.journal('journey');
  terminal(section,content);document.getElementById('exo-nav-'+section)?.focus();
 }
 function endTraining(){const kind=terrain.active?'terrain':'fire';ExoFireControl.save(fireCourse);ExoTerrainCourse.save(terrain);if(!fireCourse.active&&!combat.trial){terrain.active=false;terrain.probe=null;terrain.uiPending=null;clearDrive();world();return;}if(typeof ExoTrainingGround==='undefined'){closeModal();Exo.freeExplore();return;}clearDrive();fireCourse.active=false;terrain.active=false;fireCourse.uiPending=null;terrain.uiPending=null;terrain.probe=null;combat=surfaceCombat;M.resetFlight(unit);const p=ExoTrainingGround.terminals.find(p=>p.id===kind);Object.assign(unit,{x:p.x,y:p.y,vx:0,vy:0,energy:100});combat.hp=100;combat.down=0;combat.invulnerable=4;world();}
 function landing(){stop();mode='film';ExoVisuals.begin(()=>{if(campaignState)startCampaign();else{world();Exo.firstMission()}},reduced)}
 function story(){stop();mode='landing';ExoStory.begin(()=>{if(campaignState)startCampaign();else{world();Exo.firstMission()}},reduced)}
 function world(){if(ExoSaveBackup.blocked){intro();return;}closeModal();stop();hasSortie=true;camera.focusHeight=!ExoWorld.cave&&!ExoWorld.interior&&!fireCourse.active&&!terrain.active&&!unit.flight?120:68;setTimeout(()=>{document.getElementById('exo-field')?.classList.toggle('fpv',!!camera.firstPerson);ExoFieldUI.view(camera.firstPerson);},0);if(fireCourse.active||ExoWorld.cave)M.resetFlight(unit);mode='world';frame(ExoHUD.world(fireCourse,terrain,valleyDetour?null:journey,valleyDetour?null:campaignState));journey.mount();opening.draw(document.getElementById('exo-field'));ExoHUD.investigation(journey);syncUpgrades();canvas=document.getElementById('exo-world');ctx=canvas.getContext('2d');document.getElementById('exo-mission-name').textContent=terrain.active?'断脊河谷 · 沿途勘测':fireCourse.active?'EP07–08 · 瞄准训练':'自由探索';document.getElementById('exo-radio').textContent=fireCourse.active?fireCourse.message:terrain.active?terrain.message:combat.message;if(fireCourse.active)courseHud();resize();camera.x=unit.x;camera.y=unit.y;camera.z=ExoWorld.elevation(unit.x,unit.y)+(unit.altitude||0);camera.flight=!!unit.flight;Exo3D.resetOrbit(camera);bindControls();observeCampaign();if(campaignTracked&&!fireCourse.active&&!terrain.active&&!combat.trial&&!ExoWorld.navigation(unit))guideCampaign();last=performance.now();raf=requestAnimationFrame(loop)}
 function enterFacility(structure,level=0,back=false){if(structure.id==='camp-8-0'&&!ExoSystems.things.getFlag('depotOpen')){ExoFieldStory.cue('老林','先把维修间的稳定架装好，再去东侧拿备件。',{replace:true});return;}
  const hp=combat.hp,scrap=combat.scrap;clearDrive();M.resetFlight(unit);ExoWorld.cancelRoute();const a=ExoFacilities.enter(structure,level),key=a.id;
  if(!facilityBattles.has(key))facilityBattles.set(key,ExoFacilities.battle());combat=facilityBattles.get(key);combat.hp=hp;combat.scrap=scrap;combat.down=0;combat.invulnerable=3;combat.bolts=[];combat.hazards=[];ExoSandbox.clearWeapons(combat);
  const p=back?a.deck.end:a.deck.spawn,next=a.deck.rooms[back?10:1];Object.assign(unit,{x:p.x,y:p.y,vx:0,vy:0,angle:Math.atan2(next.x-p.x,-(next.y-p.y)),energy:100});camera.yaw=-unit.angle;camera.pitch=.27;camera.distance=600;world();
 }
 function leaveFacility(){const a=ExoWorld.interior;if(!a)return;const hp=combat.hp,scrap=combat.scrap,exit=a.structure.entrance;ExoFacilities.leave();combat=surfaceCombat;combat.hp=hp;combat.scrap=scrap;combat.down=0;combat.invulnerable=3;combat.bolts=[];ExoSandbox.clearWeapons(combat);M.resetFlight(unit);Object.assign(unit,{x:exit.x,y:exit.y+75,vx:0,vy:0});camera.yaw=0;camera.pitch=.32;camera.distance=760;}
 function facilityInteract(){const a=ExoWorld.interior;clearDrive();const result=ExoFacilities.interact(unit,combat);if(result.event&&expeditionActive())journey.facilityEvent(a.structure,result.event,result.index);if(result.exit){leaveFacility();world();return;}if(Number.isInteger(result.level)){enterFacility(a.structure,result.level,result.back);return;}combat.message=result.message;document.getElementById('exo-radio').textContent=result.message;if(result.clue){journey.dismiss();ExoFieldClues.react(result.clue.id);ExoHUD.observeObject(result.clue);syncUpgrades();}else if(result.log){journey.dismiss();terminal('archive',journey.recordHTML('log:'+a.structure.id+':'+result.index),'随身日记');}}
 function leaveCave(){if(trialBattle){combat=surfaceCombat;trialBattle=false;}if(ExoWorld.interior){leaveFacility();return;}if(!ExoWorld.cave)return;M.resetFlight(unit);const exit=ExoWorld.cave,hp=combat.hp,scrap=combat.scrap;ExoWorld.setCave(null);combat=surfaceCombat;combat.hp=hp;combat.scrap=scrap;combat.bolts=[];ExoSandbox.clearWeapons(combat);Object.assign(unit,{x:exit.x,y:exit.y+135,vx:0,vy:0});if(exit.id==='survey'){unit.angle=Math.PI;camera.yaw=-Math.PI;camera.pitch=.20;camera.distance=760;}}
 function interaction(){if(mode==='world'&&!opening.active&&!fireCourse.active&&!terrain.active&&!combat.down&&!combat.trial){const thing=ExoSystems.interaction(unit,ExoWorld);if(thing)return thing;}const survey=surveyInteraction();if(survey)return survey;if(relayReach())return {kind:'relay',id:'relay',point:ExoFieldStory.relay,label:ExoFieldStory.state.relayComplete?'查看中继电源':'接通山脊中继',detail:'南线中继 · 手动检修',priority:0};const prior=ExoGuidance.resolve({unit,world:ExoWorld,objective:!valleyDetour&&campaignState?.state.started?campaignState.objective():null,disabled:mode!=='world'||fireCourse.active||terrain.active||combat.down||combat.trial,earned:journey.trailEarned});
  return canVisitValley()?ExoValley.resolve(unit,prior):prior;
 }
 function canVisitValley(){
  return mode==='world'&&!opening.active&&!fireCourse.active&&!terrain.active&&!combat.trial&&!combat.down&&!ExoWorld.interior&&!ExoWorld.cave&&!unit.flight&&!ExoFieldStory.panelOpen&&!surveyPanel?.isConnected&&!ExoLampWiring.open;
 }
 function atBeacon(){
  if(valleyDetour||!canVisitValley()||!campaignState?.state.started)return false;
  const o=campaignState.objective();
  return !!(o.id==='route'&&o.point?.listen&&o.action==='listen'&&ExoGuidance.distance(unit,o.point)<=o.radius&&ExoGuidance.clear(unit,o.point,ExoWorld));
 }
 function listenAtBeacon(){
  if(!hasSortie||mode!=='world'||valleyDetour){startCampaign();return;}
  observeCampaign();
  if(!atBeacon()){trackCampaign();return;}
  clearDrive();unit.vx=unit.vy=0;
  ExoCrossing.open();
 }
 function beaconSend(){
  if(!ExoCrossing.active||!atBeacon())return false;
  const choice=ExoCrossing.choice;
  if(!campaignState.handle('listen',choice))return false;
  closeModal();clearDrive();campaignState.checkpoint(unit);
  ExoCrossing.confirm(choice);
  campaignTracked=true;guideCampaign();campaignState.updateHUD();
  return true;
 }
 window.listenAtBeacon=listenAtBeacon;
 function storyLog(){
  if(ExoSaveBackup.blocked)return;
  clearDrive();ExoDelivery.log(campaignState,mode==='world'&&!opening.active&&!fireCourse.active&&!terrain.active&&!combat.trial);
 }
 function storyMemory(id){if(!ExoSaveBackup.blocked)ExoDelivery.exhibit(campaignState,id);}
 function recallLine(index){
  if(mode==='world'&&document.getElementById('modal')?.open&&ExoFieldStory.replay(index))closeModal();
 }
 function nextLine(){
  if(!document.getElementById('modal')?.open&&mode==='world')ExoFieldStory.advance();
  canvas?.focus?.({preventScroll:true});
 }
 function valleyTalk(id){
  if(!canVisitValley()||document.getElementById('modal')?.open)return;
  clearDrive();unit.vx=unit.vy=0;ExoValley.open(unit,campaignState,id);
 }
 function valleyChoice(id,choice){if(canVisitValley())ExoValley.choose(unit,campaignState,id,choice);}
 function valleyLure(){
  if(!canVisitValley()||document.getElementById('modal')?.open)return;
  const result=ExoValley.lure(unit,combat,[...M.rocks,...ExoWorld.rocks(unit.x,unit.y)],-camera.yaw);
  if(result?.ok)sound(580,.26);canvas.focus?.({preventScroll:true});return result;
 }
 function valleyNotes(){
  if(mode==='world'&&!canVisitValley())return;
  clearDrive();modal('再等一声',ExoValley.journal(campaignState));
 }
 function valleyVisit(){
  if(ExoSaveBackup.blocked)return;
  if(opening.active){opening.suspend();replaySnapshot=null;}
  valleyDetour=!!campaignState;
  ExoFieldStory.clear();closeModal();leaveCave();clearDrive();M.resetFlight(unit);
  ExoWorld.cancelRoute();fireCourse.active=false;fireCourse.uiPending=null;
  terrain.active=false;terrain.uiPending=null;terrain.probe=null;combat=surfaceCombat;
  const locations={aman:[1786,9350,-.68],box:[1825,8910,.59],nest:[1962,8554,.84],shelter:[2225,8325,.54],fish:[2880,7750,.48]};
  const next=Object.entries(ExoValley.points).find(([,v])=>v===ExoValley.next)?.[0]||'aman';
  const [x,y,angle]=locations[next]||locations.aman;
  Object.assign(unit,{x,y,angle,vx:0,vy:0,energy:100});Object.assign(camera,{x,y,z:ExoWorld.elevation(x,y),yaw:-angle,pitch:.052,distance:369,firstPerson:false});
  combat.hp=100;combat.down=0;combat.invulnerable=3;combat.target=null;combat.bolts=[];combat.hazards=[];
  ExoSandbox.clearWeapons(combat);campaignTracked=false;
  combat.message='青灯林道 · 走近琥珀色菱标，按 E 或轻触交谈。';
  world();if(next!=='aman')ExoFieldStory.cue('AEGIS',ExoValley.objective().text,{source:'valley'});
 }
 let systemHold=null,systemClickUntil=0;
 function towStart(){if(mode!=='world'||opening.active||fireCourse.active||terrain.active||combat.down||combat.trial||document.getElementById('modal')?.open||ExoLampWiring.open||typeof ExoMapStatus!=='undefined'&&ExoMapStatus.snapshot().blocked)return;ExoSystems.towBegin(unit,ExoWorld,camera);}
 function towEnd(){ExoSystems.towRelease(unit,ExoWorld);}
 function systemPress(){const item=interaction();if(item?.kind!=='system')return false;systemHold={id:item.id,at:performance.now()};return true;}
 function systemRelease(){if(!systemHold)return;const h=systemHold;systemHold=null;ExoSystems.act(h.id,unit,ExoWorld,{held:performance.now()-h.at>=650});systemClickUntil=performance.now()+500;}
 function batteryAction(){if(typeof ExoMapStatus!=='undefined'&&ExoMapStatus.snapshot().blocked)return;if(mode!=='world'||opening.active||fireCourse.active||terrain.active||combat.down||combat.trial||document.getElementById('modal')?.open||ExoLampWiring.open)return;ExoSystems.batteryAction(unit,ExoWorld);document.getElementById('exo-world')?.focus({preventScroll:true});}
 function interact(){if(performance.now()<systemClickUntil)return;if(opening.active){openingAct();return;}if(mode!=='world'||document.getElementById('modal')?.open||ExoLampWiring.open||fireCourse.active||combat.down||combat.trial)return;observeCampaign();const item=interaction();
  if(item){clearDrive();if(item.kind==='listen'){listenAtBeacon();return;}if(item.kind==='valley'){valleyTalk(item.id);return;}if(item.kind==='system'){ExoSystems.act(item.id,unit,ExoWorld);return;}if(item.kind==='thing'){if(typeof ExoMapStatus!=='undefined'&&ExoMapStatus.snapshot().blocked)return;ExoSystems.batteryAction(unit,ExoWorld,item.id);return;}if(item.kind==='survey'){openSurvey(item.id);return;}if(item.kind==='refuge'){openRefuge();return;}if(item.kind==='story'){storyMoment();return;}if(item.kind==='relay'){ExoFieldStory.openRelay();return;}if(item.kind==='lamp'){inspectLamp(item.lamp);return;}if(item.kind==='station'){if(item.station.id==='fire')beginTraining('fire');else visitTraining(item.station.id);return;}if(item.kind==='detour'){const clue=item.clue;const route=ExoWorld.navigation(unit);if(route?.target?.id===clue.id&&campaignState?.state.started&&!valleyDetour){campaignTracked=true;guideCampaign();}journey.award('detour:'+clue.id,{quiet:true});syncUpgrades();ExoHUD.observeObject({id:'detour:'+clue.id,object:clue.object,observation:clue.observation+' 沿小路继续，就会回到'+clue.returnTo+'。'});return;}}
  if(ExoWorld.interior){facilityInteract();return;}if(unit.flight){combat.message='请先按 V 着陆，再进入洞穴或回收矿核。';document.getElementById('exo-radio').textContent=combat.message;return;}const portal=ExoWorld.portal(unit);clearDrive();const facility=ExoWorld.buildingPortal?.(unit);if(!portal&&facility){enterFacility(facility);return;}if(portal?.id==='exit'){leaveCave();world();return}if(portal){const hp=combat.hp,scrap=combat.scrap;ExoWorld.setCave(portal.id);if(!caveBattles.has(portal.id))caveBattles.set(portal.id,ExoSandbox.create(portal));combat=caveBattles.get(portal.id);combat.hp=hp;combat.scrap=scrap;combat.bolts=[];ExoSandbox.clearWeapons(combat);combat.invulnerable=3;Object.assign(unit,{x:ExoWorld.entry.x,y:ExoWorld.entry.y,vx:0,vy:0,energy:100});if(portal.id==='survey'){unit.y=ExoWorld.entry.y-150;const next=ExoWorld.caveData.rooms[1];unit.angle=Math.atan2(next.x-unit.x,-(next.y-unit.y));camera.yaw=-unit.angle;camera.pitch=.35;camera.distance=420;}world();return}if(ExoWorld.cave){const core=ExoWorld.caveData.core,d=Math.hypot(unit.x-core.x,unit.y-core.y);if(d>160)combat.message='矿核藏在洞穴深处。跟着青色灯标走，按 M 查看房间和通道。想离开时，可以回入口的升降台。';else if(combat.enemies.some(e=>e.hp>0&&Math.hypot(e.x-core.x,e.y-core.y)<600))combat.message='矿核旁还有守卫。先击败它们，再来扫描。';else if(combat.core)combat.message='这处矿核已经回收。可从洞口返回地表。';else{combat.core=true;combat.scrap+=8;if(expeditionActive())journey.award('cavecore:'+ExoWorld.cave.id);combat.message='矿核已带回，获得 8 份合金。这个发现已记入旅途记录。'}document.getElementById('exo-radio').textContent=combat.message;}}
 function resize(){if(mode!=='world'||!canvas)return;const r=canvas.getBoundingClientRect();w=r.width;h=r.height;const d=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0)}
 function bindControls(){
  const field=document.getElementById('exo-field'),more=document.getElementById('field-more');
  field.addEventListener('pointerdown',e=>{if(more.open&&!more.contains(e.target))more.open=false;});
  field.addEventListener('click',e=>{
   const button=e.target.closest?.('button');
   if(!button)return;
   if(more.contains(button))more.open=false;
   if(!document.getElementById('modal').open&&canvas.isConnected)canvas.focus({preventScroll:true});
  });
  canvas.onwheel=e=>{if(document.getElementById('modal')?.open)return;e.preventDefault();Exo.setComfort('zoom',Math.max(.65,Math.min(1.35,comfort.zoom+Math.sign(e.deltaY)*.05)),false);};
  const j=document.getElementById('exo-joystick'),knob=document.getElementById('exo-knob');
  function move(e){const r=j.getBoundingClientRect();input=M.stick(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,45);knob.style.transform=`translate(${input.x*40}px,${input.y*40}px)`;target=null}
  j.onpointerdown=e=>{if(joyId!==null)return;joyId=e.pointerId;j.setPointerCapture(e.pointerId);move(e);e.preventDefault()};j.onpointermove=e=>{if(e.pointerId===joyId)move(e)};
  function release(e){if(e.pointerId!==joyId)return;joyId=null;input={x:0,y:0};knob.style.transform='translate(0,0)'}
  j.onpointerup=release;j.onpointercancel=release;j.onlostpointercapture=release;
  const towButton=document.getElementById('hud-tow');if(towButton){let dragX=null;towButton.onpointerdown=e=>{dragX=e.clientX;towButton.setPointerCapture(e.pointerId);towStart();e.preventDefault();};towButton.onpointermove=e=>{if(dragX!==null&&ExoSystems.tow.state.mode==='aiming'){Exo3D.orbitDrag(camera,e.clientX-dragX,0);dragX=e.clientX;}};towButton.onpointerup=()=>{dragX=null;towEnd();};towButton.onpointercancel=towButton.onlostpointercapture=()=>{dragX=null;ExoSystems.tow.cancel();};}
  const contextButton=document.getElementById('hud-context');if(contextButton){contextButton.onpointerdown=e=>{if(systemPress()){contextButton.setPointerCapture(e.pointerId);e.preventDefault();}};contextButton.onpointerup=()=>systemRelease();contextButton.onpointercancel=()=>{systemHold=null;};}
  const b=document.getElementById('exo-boost');b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);boost=true;sound(100,.3);e.preventDefault()};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>boost=false;
  for(const [id,value] of [['exo-rise',1],['exo-descend',-1]]){const button=document.getElementById(id);if(!button)continue;button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);verticalInput=value;e.preventDefault()};button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>verticalInput=0;}
  const fire=document.getElementById('exo-fire');fire.onpointerdown=e=>{if(fireCourse.active&&fireCourse.phase!=='field'){Exo.courseWorkshop();return}fire.setPointerCapture(e.pointerId);firing=true;aimPointer={id:e.pointerId,y:e.clientY,trim:fireCourse.trim};e.preventDefault()};fire.onpointermove=e=>{if(fireCourse.active&&aimPointer?.id===e.pointerId&&Math.abs(e.clientY-aimPointer.y)>6)Exo.courseTrim(aimPointer.trim+(aimPointer.y-e.clientY)*.12)};fire.onpointerup=fire.onpointercancel=fire.onlostpointercapture=()=>{firing=false;aimPointer=null};
  function onGlint(x,y){
   if(!expeditionActive()||terrain.active||combat.down||ExoLampWiring.open||ExoFieldStory.panelOpen||
      document.getElementById('exo-survey-console')?.isConnected||document.getElementById('hud-context')?.hidden)return false;
   return ExoGuidance.hit({unit,c:camera,w,h},interaction(),ExoScene.project,x,y);
  }
  function tap(e){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
   if(onGlint(x,y)){interact();return;}
   if(fireCourse.active){const ground=ExoWorld.elevation(camera.x,camera.y),clicked=fireCourse.battle.enemies.filter(q=>q.hp>0).map(q=>({q,p:ExoScene.project(q.x,q.y,ExoWorld.elevation(q.x,q.y)+45-ground,camera,w,h)})).filter(v=>v.p.d>20&&Math.hypot(v.p.x-x,v.p.y-y)<44).sort((a,b)=>Math.hypot(a.p.x-x,a.p.y-y)-Math.hypot(b.p.x-x,b.p.y-y))[0];if(clicked){fireCourse.battle.target=clicked.q.id;target=null;return}}target=ExoScene.unproject(x,y,camera,w,h);target.x=M.clamp(target.x,110,ExoWorld.width-110);target.y=M.clamp(target.y,110,ExoWorld.height-110)}
  canvas.onpointerdown=e=>{if(viewPointer||(e.button!=null&&e.button!==0))return;viewPointer={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false};canvas.setPointerCapture?.(e.pointerId);canvas.focus();e.preventDefault()};
  canvas.onpointermove=e=>{
   if(!viewPointer&&e.pointerType==='mouse'){
    const r=canvas.getBoundingClientRect();
    canvas.style.cursor=onGlint(e.clientX-r.left,e.clientY-r.top)?'pointer':'';
   }
   if(viewPointer?.id!==e.pointerId)return;const dx=e.clientX-viewPointer.x,dy=e.clientY-viewPointer.y;if(Math.hypot(e.clientX-viewPointer.sx,e.clientY-viewPointer.sy)>7)viewPointer.moved=true;if(viewPointer.moved){Exo3D.orbitDrag(camera,dx,dy);target=null}viewPointer.x=e.clientX;viewPointer.y=e.clientY;e.preventDefault()};
  canvas.onpointerup=e=>{if(viewPointer?.id!==e.pointerId)return;const was=viewPointer;viewPointer=null;if(!was.moved)tap(e);e.preventDefault()};canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(viewPointer?.id===e.pointerId)viewPointer=null};
 }
 function flightToggle(){if(opening.active)return false;
  if(campaignState?.state.started&&campaignState.objective().id==='route'&&(ExoSandbox.openingCorridor?.(unit.x,unit.y,100)||Math.hypot(unit.x-ExoTrainingGround.campaign.caution.x,unit.y-ExoTrainingGround.campaign.caution.y)<900)){combat.message='这段路需要亲自开过去。先跟着青色路灯走完安全的侧道，再起飞吧。';document.getElementById('exo-radio').textContent=combat.message;return false;}
  if(mode!=='world'||fireCourse.active||combat.down||document.getElementById('modal')?.open)return false;
  if(typeof ExoMapStatus!=='undefined'&&!ExoWorld.cave&&ExoCanyonV2.inZone(unit.x,unit.y,20)&&ExoMapStatus.snapshot().blocked)return false;
  const before=!!unit.flight,ok=M.toggleFlight(unit);target=null;
  if(ok&&!before){camera.focusHeight=68;camera.pitch=.28;camera.distance=560;Exo3D.resetOrbit(camera);sound(130,.4);}
  combat.message=unit.flightNotice;document.getElementById('exo-radio').textContent=combat.message;return ok;
 }
 function weapon(kind){if(opening.active)return;
  if(mode!=='world'||fireCourse.active||document.getElementById('modal')?.open)return false;
  if(typeof ExoMapStatus!=='undefined'&&!ExoWorld.cave&&ExoCanyonV2.inZone(unit.x,unit.y,20)&&ExoMapStatus.snapshot().blocked)return false;
  const rocks=[...(ExoWorld.cave?[]:M.rocks),...ExoWorld.rocks(unit.x,unit.y)];
  const stage=kind==='saber'?'saber':'cannon';
  if(armory&&!armory.has(stage)){const s=ExoArmoryLib.STAGES.find(s=>s.id===stage),n=armory.next();combat.message=s.name+'尚未研制。'+(n?'下一项研制：'+n.name+'（晶核 '+n.cost.energy+' · 合金 '+n.cost.metal+'），在 Esc › 机甲与升级 中完成。':'');document.getElementById('exo-radio').textContent=combat.message;return false;}
  const ok=kind==='saber'?ExoSandbox.saber(combat,unit,rocks):kind==='missiles'?ExoSandbox.launchMissiles(combat,unit,rocks):false;
  if(ok)sound(kind==='saber'?750:110,kind==='saber'?.3:.45);
  document.getElementById('exo-radio').textContent=combat.message;return ok;
 }
 let lastPortrait=0;
 function loop(now){
  if(mode!=='world')return;
  const loading=typeof ExoMapStatus!=='undefined'&&(!window.ExoPremium?.ready||(!ExoWorld.cave&&ExoCanyonV2.inZone(unit.x,unit.y,20)&&ExoMapStatus.snapshot().blocked));
  const threat=ExoDelivery.hazard(combat,unit);
  ExoFieldStory.update(0,{unit,world:ExoWorld,now,finished:!valleyDetour&&!!campaignState?.state.finished&&!opening.active&&(!ExoSystems.available||ExoSystems.things.getFlag('depotVisited')||relayReach()),
    reducedMotion:reduced,loading,paused:opening.active||fireCourse.active||terrain.active,combat:threat});
  ExoDelivery.decorate();
  // Keep the loading console responsive. Building the compatibility terrain
  // every frame here competes with downloads/decoding and is immediately
  // discarded once the detailed world is ready.
  if(!document.hidden&&typeof ExoMapStatus!=='undefined'&&!window.ExoPremium?.ready){
   opening.update(unit,false);opening.draw(document.getElementById('exo-field'));last=now;clearDrive();if(ExoMapStatus.snapshot().state!=='error')Exo3D.prepare?.(renderState(now,{speed:0}));ExoHUD.update(fireCourse,terrain,fireCourse.active?fireCourse.battle:combat,unit,now,camera.yaw,valleyDetour?null:campaignState);window.ExoPerf?.suspend?.();raf=requestAnimationFrame(loop);return;
  }
  if(document.hidden||document.getElementById('modal')?.open||ExoLampWiring.open){
   // Run only a bounded presentation pass behind dialogue. No path movement,
   // enemy simulation, campaign updates, recharge, or interaction timers.
   if(!document.hidden&&!loading&&window.ExoPremium?.ready&&ExoValley.dialogue&&now-lastPortrait>=(reduced?125:33)){
    ExoValleyActors.present(ExoValley.actors,unit,Math.min(.06,(now-lastPortrait)/1000),reduced);lastPortrait=now;
    ExoDelivery.pose(now,renderState(now,{moving:false,speed:0}),{paused:true});
   }
   last=now;window.ExoPremium?.suspendClock?.();window.ExoPerf?.suspend?.();raf=requestAnimationFrame(loop);return;}
  window.ExoPerf?.begin(now);
  const mapBlocked=typeof ExoMapStatus!=='undefined'&&!ExoWorld.cave&&ExoCanyonV2.inZone(unit.x,unit.y,20)&&ExoMapStatus.snapshot().blocked;
  const dt=window.ExoPerf?.fixed||document.getElementById('modal')?.open||mapBlocked?0:Math.min(.05,(now-last)/1000);last=now;if(mapBlocked)clearDrive();
  if(opening.update(unit,true))finishOpening();opening.draw(document.getElementById('exo-field'));
  if(!opening.active&&now-surveyVisitAt>1000){surveyVisitAt=now;ExoSurvey.visit(unit,ExoWorld);}
  if(surveyPanel?.isConnected&&!surveyReach(surveyId==='refuge'?ExoSurvey.home:ExoSurvey.sites[surveyId]))closeSurvey();
  if(!valleyDetour&&campaignState?.objective().id==='route'&&Math.hypot(unit.x-ExoTrainingGround.campaign.caution.x,unit.y-ExoTrainingGround.campaign.caution.y)<400)ExoFieldStory.say('washout');
  Exo3D.stepOrbit(camera,dt,reduced);
  const activeBattle=fireCourse.active?fireCourse.battle:combat;
  let drive={...input},cameraRelative=true;
  if(keys.size&&(!activeBattle.drill||!target||['w','a','s','d','arrowup','arrowdown','arrowright','arrowleft'].some(k=>keys.has(k)))){drive.x=+(keys.has('d')||keys.has('arrowright'))-+(keys.has('a')||keys.has('arrowleft'));drive.y=+(keys.has('s')||keys.has('arrowdown'))-+(keys.has('w')||keys.has('arrowup'));target=null}
  else if(target&&joyId===null){cameraRelative=false;const dx=target.x-unit.x,dy=target.y-unit.y,d=Math.hypot(dx,dy);if(d<12)target=null;else drive={x:dx/d*Math.min(1,d/45),y:dy/d*Math.min(1,d/45)}}
  if(cameraRelative){const x=drive.x,y=drive.y,cs=Math.cos(camera.yaw),sn=Math.sin(camera.yaw);drive={x:x*cs+y*sn,y:-x*sn+y*cs}}
  if(opening.locked){drive={x:0,y:0};firing=false;boost=false;keys.clear();}
  if(activeBattle.down||unit.systemStun>0||!unit.flight&&ExoSystems.tow.enabled&&(keys.has('r')||ExoSystems.bracing)&&campaignState?.state.stabilizer||(fireCourse.active&&fireCourse.phase!=='field'))drive={x:0,y:0};
  if(activeBattle.saber&&!unit.flight){drive.x*=.28;drive.y*=.28;}
  const previousPosition={x:unit.x,y:unit.y};
  const boosting=!opening.locked&&(boost||keys.has(' ')||keys.has('shift')),motion=unit.flight?M.stepFlight(unit,drive,dt,boosting,activeBattle.down?0:verticalInput+Number(keys.has('r'))-Number(keys.has('c'))):M.step(unit,drive,dt,boosting),rocks=[...(ExoWorld.cave?[]:M.rocks),...ExoWorld.rocks(unit.x,unit.y)];
   // First person: the body faces where the pilot looks; strafing no longer turns it.
   if(camera.firstPerson&&!unit.flight)unit.angle=-camera.yaw;
   // Head bob: the eye dips a little on every footfall, scaled by walking speed.
   camera.bob=camera.firstPerson&&!unit.flight&&!reduced?-Math.abs(Math.sin((unit.distance||0)*.07))*3.4*Math.min(1,(motion.speed||0)/125):0;
   if(camera.firstPerson&&typeof ExoFPV!=='undefined')ExoFPV.update(camera.yaw,unit,activeBattle);
  if(terrainField&&typeof ExoTerrainWilds!=='undefined'){const result=ExoTerrainField.step(terrainField,{unit,previous:previousPosition,model:terrain,battle:combat,dt,data:ExoTerrainWilds,course:ExoTerrainCourse,context:ExoWorld.cave?.id||null,enabled:expeditionActive()&&!ExoWorld.interior});if(result.braked||result.recovered){target=null;ExoWorld.cancelRoute();}if(result.message){combat.message=result.message;ExoHUD.setText(document.getElementById('exo-radio'),result.message);}}
  if(armory){unit.jetpack=armory.has('jetpack');if(!fireCourse.active){armory.sync(combat);const n=armory.notice();if(n){combat.message=n;ExoHUD.setText(document.getElementById('exo-radio'),n);}}}
  if(!opening.active&&!fireCourse.active&&!combat.trial){ExoValley.collide(unit,previousPosition);ExoSystems.collide(previousPosition,unit,ExoWorld);ExoSystems.update(dt,{unit,world:ExoWorld,battle:combat,campaign:campaignState?.state,camera,brace:keys.has('r')});}
  calCooldown=Math.max(0,calCooldown-dt);try{if(typeof ExoAmbience!=='undefined')ExoAmbience.update({unit,motion,dt,boosting,battle:activeBattle,yaw:camera.yaw})}catch(e){}
  unit.recoil=Math.max(0,(unit.recoil||0)-dt*6);
  if(fireCourse.active){
    if(dt>0&&(firing||keys.has('f'))&&ExoFireControl.fire(fireCourse,unit,rocks)){unit.recoil=1;sound(520,.08)}
    ExoFireControl.tick(fireCourse,unit,dt);
    courseHud();
    const radio=document.getElementById('exo-radio');if(radio.textContent!==fireCourse.message)radio.textContent=fireCourse.message;
  }else{
    if(terrain.active&&dt>0&&(firing||keys.has('f'))&&calCooldown===0){Exo.terrainProbe();calCooldown=.7}
    if(ExoTerrainCourse.tick(terrain,dt))ExoHUD.setText(document.getElementById('exo-radio'),terrain.message);

    combat.aimAssist=comfort.aimAssist;
    if(!opening.active&&!terrain.active&&dt>0&&(firing||keys.has('f'))&&ExoSandbox.fire(combat,unit,rocks)){unit.recoil=1;sound(520,.08)}
    const before=combat.message;{ExoSandbox.tick(combat,unit,dt,rocks);if(ExoWorld.interior)ExoFacilities.tick(unit,dt,combat);}
    if(!terrain.active&&(combat.message!==before||firing||keys.has('f')))ExoHUD.setText(document.getElementById('exo-radio'),combat.message);
    const entry=document.getElementById('exo-first');entry.disabled=combat.down>0;ExoHUD.setText(document.getElementById('field-task-name'),terrain.active?'判断规则':ExoWorld.interior?'随身日记':'当前任务');
    ExoHUD.setText(document.getElementById('cal-field'),'');
    if(terrain.active){const p=ExoTerrainCourse.focus?ExoTerrainCourse.focus(terrain,unit):ExoTerrainCourse.nearest(unit),spot=ExoTerrainCourse.observation(p),distance=Math.round(Math.hypot(spot.x-unit.x,spot.y-unit.y)/18),focus=document.getElementById('terrain-focus'),progress=document.getElementById('terrain-progress');ExoHUD.setText(document.getElementById('cal-field'),`${p.name} · ${distance}m · 承载 ${p.strength.toFixed(2)} / 坡度 ${p.slope.toFixed(2)} / 附着 ${p.grip.toFixed(2)}`);if(ExoWorld.cave){if(focus)focus.textContent=unit.terrainRisk?.name||'洞内地形观察';if(progress)progress.textContent='沿青灯与干岩脊探索 · 地表采样回到地面继续';}else{if(focus)focus.textContent=terrain.phase==='validate'?'独立测试 '+Math.min(4,terrain.validationIndex+1)+'/4':p.name+' · '+distance+' m';if(progress)progress.textContent=terrain.phase==='validate'?'验证路线未参与训练':'沿途记录 '+terrain.rows.length+' / 6';}}
  }
  ExoHUD.setText(document.getElementById('exo-region'),ExoWorld.region(unit.x,unit.y));
  ExoHUD.setText(document.getElementById('exo-hp'),Math.ceil(activeBattle.hp));
  ExoHUD.setText(document.getElementById('exo-combat-stats'),fireCourse.active?`重装猎脊兽 ${activeBattle.mainKills}/3 · 出击 ${fireCourse.attempt}`:`击败 ${combat.kills} · 合金 ${combat.scrap}`);
  const tracking=12;camera.x+=(unit.x-camera.x)*(1-Math.exp(-dt*tracking));camera.y+=(unit.y-camera.y)*(1-Math.exp(-dt*tracking));
  camera.flight=!!unit.flight;const floor=ExoWorld.elevation(unit.x,unit.y)+(unit.altitude||0);camera.z=(camera.z??floor)+(floor-(camera.z??floor))*(1-Math.exp(-dt*12));
  camera.fov=(camera.fov||54)+((unit.flight&&motion.boosting&&!reduced?64:54)-(camera.fov||54))*(1-Math.exp(-dt*4));
  Exo3D.combatCamera(camera,unit,combat,dt,{enabled:!unit.flight&&!fireCourse.active&&!terrain.active&&!ExoWorld.interior&&!ExoWorld.cave,automatic:comfort.combatCamera,zoom:comfort.zoom,reduced});
  if(unit.flight)camera.distance+=((motion.boosting?700:560)-camera.distance)*(1-Math.exp(-dt*3));
  journey.update({now,dt,unit,interior:ExoWorld.interior,cave:ExoWorld.cave,battle:combat,enabled:expeditionActive(),wreck:!ExoWorld.cave&&ExoWreckWorld.influence(unit.x,unit.y)>.1,suppressStory:ExoHUD.observing||!!campaignState?.state.started,blocked:mapBlocked||!!ExoWorld.danger(unit)});
  if(combat.recoveryPosition&&Math.hypot(unit.x-combat.recoveryPosition.x,unit.y-combat.recoveryPosition.y)>80)combat.recoveryPosition=null;
  if(!valleyDetour&&campaignState&&dt>0&&now-campaignPoll>300){campaignPoll=now;const changed=observeCampaign();if(changed||campaignGuideTarget!==campaignLeg(campaignState.objective())){syncUpgrades();if(campaignTracked&&(!ExoWorld.navigation(unit)||ExoWorld.navigation(unit).target.story))guideCampaign();}if(ExoWorld.interior)ExoHUD.investigation(journey);else campaignState.updateHUD();if(expeditionActive()&&!unit.flight&&!ExoWorld.cave&&!combat.down&&!combat.recoveryPosition&&!ExoWorld.danger(unit)&&now-checkpointAt>2000&&!ExoWorld.solidStructure(unit.x,unit.y,ExoWorld.elevation(unit.x,unit.y)+65,28)){checkpointAt=now;campaignState.checkpoint(unit);}}
  window.ExoPerf?.mark('simulation');Exo3D.prepareCamera(camera,dt);window.ExoPerf?.mark('camera collision');

  const danger=ExoWorld.danger(unit);ExoHUD.setText(document.getElementById('exo-boundary'),danger?danger.name+' · 虚空利维坦禁区':'');
  if(!unit.flight&&motion.moving&&unit.distance-lastFoot>23){lastFoot=unit.distance;footprints.push({x:unit.x,y:unit.y,a:unit.angle});if(footprints.length>80)footprints.shift();if(!reduced)particles.push({x:unit.x,y:unit.y,t:1,vx:(Math.random()-.5)*20,vy:(Math.random()-.5)*20})}
  for(const p of particles){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}particles=particles.filter(p=>p.t>0);
  ExoValley.tick({unit,combat,dt,reduced,detour:valleyDetour,boost:boosting,firing:firing||keys.has('f'),enabled:canVisitValley()});
  ExoRescueThread.update({campaign:campaignState,valley:ExoValley,radio:ExoFieldStory,unit,combat,journey,threat,enabled:canVisitValley()&&!valleyDetour,dt});
  draw(window.ExoPerf?.time(now)??now,motion);
  ExoHUD.setText(document.getElementById('exo-speed'),(motion.speed/18).toFixed(1)+' M/S');
  ExoHUD.setText(document.getElementById('exo-energy'),Math.round(unit.energy));
  const energyBar=document.getElementById('exo-energy-bar'),width=unit.energy+'%';if(energyBar.style.width!==width)energyBar.style.width=width;
  ExoHUD.setText(document.getElementById('exo-coords'),`X ${unit.x.toFixed(0)} / Y ${unit.y.toFixed(0)} · EV–04 AEGIS`);
  if(fireCourse.uiPending){const what=fireCourse.uiPending;fireCourse.uiPending=null;clearDrive();if(what==='complete'){observeCampaign();if(ExoFireControl.progress(fireCourse).cleared)journey.award('lesson:1');terminal('training',ExoFireControl.report(fireCourse,!valleyDetour&&campaignState?.objective().id==='stabilizer'));}else{terminal('training',ExoFireControl.panel(fireCourse),'瞄准设置');ExoFireControl.chart(fireCourse)}}
  if(terrain.uiPending){const what=terrain.uiPending;terrain.uiPending=null;clearDrive();if(what==='complete'){journey.award('lesson:2');terminal('training',ExoTerrainCourse.report(terrain));}else{terminal('training',ExoTerrainCourse.panel(terrain));ExoTerrainCourse.refresh(terrain)}}
  window.ExoPerf?.finish({x:unit.x,y:unit.y,paused:!!document.getElementById('modal')?.open,...window.ExoPremium?.stats});
  raf=requestAnimationFrame(loop);
 }
 function clearDrive(){systemHold=null;ExoSystems.tow.cancel();keys.clear();firing=false;aimPointer=null;viewPointer=null;input={x:0,y:0};boost=false;verticalInput=0;target=null;joyId=null;const knob=document.getElementById('exo-knob');if(knob)knob.style.transform='translate(0,0)'}
 function courseHud(){const c=ExoFireControl.coverage(fireCourse),entry=document.getElementById('exo-first');entry.disabled=false;document.getElementById('field-task-name').textContent=c.ready&&!fireCourse.installed?'可以校准了 ↑':'瞄准设置';document.getElementById('cal-field').textContent=ExoFireControl.coverageText(c);const assist=document.getElementById('fc-assist');if(assist){assist.disabled=!fireCourse.installed;assist.textContent=fireCourse.installed?'辅助：'+(fireCourse.assist?'开':'关'):'尚未安装瞄准辅助';assist.setAttribute?.('aria-pressed',String(fireCourse.assist))}}

 function renderState(now,motion){return {resonance:expeditionActive()&&!terrain.active?{detour:valleyDetour,objective:!valleyDetour&&campaignTracked&&campaignState?.state.started?campaignState.objective():null}:null,valley:ExoValley,w,h,c:camera,unit,images,now,motion,footprints,particles,scan,target,found,reduced,rocks:[...(ExoWorld.cave?[]:M.rocks),...ExoWorld.rocks(unit.x,unit.y)],sites:[],combat:fireCourse.active?fireCourse.battle:combat,terrain,fireCourse};}
 function draw(now,motion){
  const state=renderState(now,motion),cut=ExoDelivery.pose(now,state,{interrupted:!!(keys.size||target||viewPointer||aimPointer||joyId!==null||motion.moving||firing||boost||unit.flight||opening.active||ExoDelivery.hazard(combat,unit))});
  const nearby=interaction();
  if(!cut)ExoScene.draw(ctx,state);if(expeditionActive()&&typeof ExoTerrainWildsUI!=='undefined')ExoTerrainWildsUI.overlay(ctx,{unit,c:camera,w,h,project:ExoScene.project,model:terrain});if(expeditionActive())ExoGuidance.draw(ctx,{unit,c:camera,w,h},nearby,!valleyDetour&&campaignState?.state.started?campaignState.objective():null,ExoScene.project);ExoValley.nameplate(ctx,unit,camera,w,h,ExoScene.project);ExoTerrainCourse.overlay(ctx,terrain,unit,camera,w,h,ExoScene.project);ExoFireControl.overlay(ctx,fireCourse,unit,camera,w,h,ExoScene.project);if(scan&&now-scan.time>2000)scan=null;if(!opening.active)drawMini(now);ExoVisuals.update(fireCourse,combat);ExoHUD.update(fireCourse,terrain,fireCourse.active?fireCourse.battle:combat,unit,now,camera.yaw,valleyDetour?null:campaignState,nearby);ExoValley.updateHUD(unit,combat,now,ExoValley.near(unit)?nearby:null,valleyDetour,campaignTracked&&campaignState?.state.started);if(typeof ExoTrainingUI!=='undefined'&&!ExoWorld.cave)ExoTrainingUI.overlay(ctx,{unit,c:camera,w,h,project:ExoScene.project,fire:fireCourse,terrain,premium:!!window.ExoPremium?.ready})}
 function drawMech(now,motion){ctx.save();ctx.translate(unit.x,unit.y);ctx.rotate(unit.angle);ctx.fillStyle='#0009';ctx.beginPath();ctx.ellipse(10,15,43,31,0,0,7);ctx.fill();if(motion.boosting){const len=35+(reduced?0:Math.sin(now*.08)*9),g=ctx.createLinearGradient(0,20,0,65);g.addColorStop(0,'#d4fbff');g.addColorStop(.4,'#79ddeb');g.addColorStop(1,'#3b9bdb00');ctx.fillStyle=g;for(const x of [-19,19]){ctx.beginPath();ctx.moveTo(x-6,20);ctx.lineTo(x,20+len);ctx.lineTo(x+6,20);ctx.fill()}}const bob=motion.moving&&!reduced?Math.sin(unit.distance*.15)*1.5:0;ctx.translate(0,bob);if(images.mech.complete&&images.mech.naturalWidth)ctx.drawImage(images.mech,-65,-65,130,130);else{ctx.fillStyle='#b6c1c6';ctx.fillRect(-22,-30,44,60);ctx.fillStyle='#92eff5';ctx.fillRect(-10,-25,20,5)}ctx.restore()}
 function drawMini(now){
  if(!ExoWorld.cave&&!ExoWorld.interior&&!fireCourse.active&&!terrain.active){
   ExoFieldChart.draw(document.getElementById('exo-mini'),unit,camera.yaw,combat,now,!valleyDetour&&campaignState?.state.started?campaignState.objective():null);
   return;
  }
  if(ExoWorld.interior){ExoFacilityUI.mini(document.getElementById('exo-mini').getContext('2d'),unit);return;}if(fireCourse.active){drawCourseRadar();return}if(terrain.active&&!ExoWorld.cave){drawTerrainRadar();return}const c=document.getElementById('exo-mini'),g=c.getContext('2d');g.clearRect(0,0,150,100);g.fillStyle='#101e27';g.fillRect(0,0,150,100);if(ExoWorld.cave){g.strokeStyle='#366b70';g.lineWidth=4;for(const t of ExoWorld.tunnels){g.beginPath();g.moveTo(t.a.x/ExoWorld.width*150,t.a.y/ExoWorld.height*100);g.lineTo(t.b.x/ExoWorld.width*150,t.b.y/ExoWorld.height*100);g.stroke();}for(const r of ExoWorld.rooms){g.fillStyle='#244b55';g.beginPath();g.ellipse(r.x/ExoWorld.width*150,r.y/ExoWorld.height*100,r.r/ExoWorld.width*150,r.r/ExoWorld.height*100,0,0,7);g.fill();}}g.strokeStyle='#4d7b8544';for(let x=0;x<150;x+=25){g.beginPath();g.moveTo(x,0);g.lineTo(x,100);g.stroke()}combat.enemies.filter(e=>e.hp>0).forEach(e=>{g.fillStyle='#ec9676';g.fillRect(e.x/ExoWorld.width*150-1.5,e.y/ExoWorld.height*100-1.5,3,3)});g.strokeStyle='#a1e4d2';g.strokeRect(ExoSandbox.base.x/ExoWorld.width*150-4,ExoSandbox.base.y/ExoWorld.height*100-4,8,8);ExoWorld.camps.filter((c,i)=>ExoWorld.cave||ExoSurvey.known(i)||ExoSurvey.canReturn(i)).forEach(c=>{g.fillStyle='#99e3cf';g.fillRect(c.x/ExoWorld.width*150-2,c.y/ExoWorld.height*100-2,4,4)});g.fillStyle='#fff';g.beginPath();g.arc(unit.x/ExoWorld.width*150,unit.y/ExoWorld.height*100,3,0,7);g.fill()}
 function drawTerrainRadar(){const c=document.getElementById('exo-mini'),g=c.getContext('2d'),ps=ExoTerrainCourse.patches,minX=typeof ExoTrainingGround!=='undefined'?ExoTrainingGround.terrain.bounds.minX:4880,maxX=typeof ExoTrainingGround!=='undefined'?ExoTrainingGround.terrain.bounds.maxX:5720,minY=typeof ExoTrainingGround!=='undefined'?ExoTrainingGround.terrain.bounds.minY:3220,maxY=typeof ExoTrainingGround!=='undefined'?ExoTrainingGround.terrain.bounds.maxY:4600,x=v=>(v-minX)/(maxX-minX)*142+4,y=v=>(v-minY)/(maxY-minY)*92+4;g.clearRect(0,0,150,100);g.fillStyle='#091a22';g.fillRect(0,0,150,100);g.strokeStyle='#31545d';g.strokeRect(4,4,142,92);if(typeof ExoTerrainWilds!=='undefined'){for(const r of [{points:ExoTerrainWilds.river.points,water:true},...ExoTerrainWilds.paths,...(ExoWorld.navigation(unit)?[{points:ExoWorld.navigation(unit).route.points,active:true}]:[])]){g.strokeStyle=r.water?'#547d8b':r.active?'#edc18a':r.safe===false?'#9b7557':'#799b94';g.lineWidth=r.water?4:r.active?1.8:.7;g.beginPath();r.points.forEach((p,i)=>g[i?'lineTo':'moveTo'](x(p.x),y(p.y)));g.stroke();}}for(const p of ps){const known=terrain.rows.find(r=>r.id===p.id),checked=terrain.checks.find(r=>r.id===p.id);g.fillStyle=checked?(checked.correct?'#8fe3c2':'#ff806d'):known?(known.pass?'#8fe3c2':'#e89e77'):p.test?'#ad8e5b':'#5cb8c4';g.beginPath();g.arc(x(p.x),y(p.y),p.test?3:4,0,7);g.fill()}g.fillStyle='#fff';g.beginPath();g.arc(x(unit.x),y(unit.y),3,0,7);g.fill()}
 function drawCourseRadar(){const g=document.getElementById('exo-mini').getContext('2d'),x=v=>75+(v-unit.x)*.1,y=v=>50+(v-unit.y)*.1;g.fillStyle='#10212a';g.fillRect(0,0,150,100);g.strokeStyle='#527784';g.beginPath();g.arc(75,50,46,0,7);g.stroke();for(const e of fireCourse.battle.enemies){if(e.hp<=0)continue;g.fillStyle=e.alert>0?'#ff977b':e.main?'#edc48e':'#a48578';g.fillRect(x(e.x)-2,y(e.y)-2,4,4)}g.fillStyle='#92e6d0';g.fillRect(x(ExoFireControl.base.x)-3,y(ExoFireControl.base.y)-3,6,6);g.fillStyle='#fff';g.fillRect(73,48,4,4)}

 function storyInteractionNear(){if(valleyDetour||ExoWorld.cave||unit.flight)return false;const o=campaignState?.objective();return !!(o?.action==='acknowledge'&&o.point&&Math.hypot(unit.x-o.x,unit.y-o.y)<(o.point.radius||140))||(typeof ExoStoryRoute!=='undefined'&&ExoStoryRoute.detours.some(p=>Math.hypot(unit.x-p.x,unit.y-p.y)<120));}
 function scanning(){if(opening.active){openingAct();return;}if(relayReach()){clearDrive();ExoFieldStory.openRelay();return;}if(mode!=='world')return;if(terrain.active&&!ExoWorld.portal(unit)&&!ExoWorld.cave){Exo.terrainProbe();return;}if(combat.trial){combat.message='这里是战斗练习区。回到自由探索后，就能扫描地标并保存发现。';document.getElementById('exo-radio').textContent=combat.message;return;}if(fireCourse.active){Exo.courseCycle();return;}if(interaction()||storyInteractionNear()||lampNear()||(typeof ExoTrainingGround!=='undefined'&&!ExoWorld.cave&&ExoTrainingGround.near(unit))||ExoGreenTrail.near(unit)||ExoWorld.portal(unit)||ExoWorld.cave||ExoWorld.buildingPortal?.(unit)){interact();return}if(ExoCanyonV2.inZone(unit.x,unit.y)){document.getElementById('exo-radio').textContent='这里是 K–09 旧河谷。沿青绿灯走向撤离机库；靠近灯箱或路边遗留的物件，按 E 查看。';return;}scan={x:unit.x,y:unit.y,time:performance.now()};sound(720,.6);const near=M.sites.map(s=>({s,d:Math.hypot(s.x-unit.x,s.y-unit.y)})).sort((a,b)=>a.d-b.d)[0];document.getElementById('exo-radio').textContent=near.d<195?'这是旧测绘信标。先帮老林守住维修间，再来接通远行的地图。':'最近的测绘信标：'+near.s.name+'，约 '+Math.round(near.d/18)+' m。打开地图可沿路前往。';}
 function archive(){journal('records');}

 function help(){terminal('settings',ExoShell.controls(fireCourse.active?'fire':terrain.active?'terrain':'explore'),'操控指南')}
 addEventListener('resize',resize);addEventListener('blur',()=>{ExoSystems.tow.cancel();systemHold=null;keys.clear();firing=false;viewPointer=null;input={x:0,y:0};boost=false;verticalInput=0;target=null;joyId=null;const knob=document.getElementById('exo-knob');if(knob)knob.style.transform='translate(0,0)'});document.addEventListener('visibilitychange',()=>{if(document.hidden){ExoSystems.tow.cancel();systemHold=null;keys.clear();firing=false;viewPointer=null;input={x:0,y:0};boost=false;target=null}});addEventListener('keydown',e=>{
  if(ExoCrossing.key(e))return;
  if(ExoValley.dialogue&&(e.key==='1'||e.key==='2')&&!e.metaKey&&!e.altKey&&!e.ctrlKey){
   e.preventDefault();if(!e.repeat)ExoValley.select(Number(e.key)-1);return;
  }
  if(mode!=='world'||document.getElementById('modal')?.open||ExoLampWiring.open)return;const k=e.key.toLowerCase();if(k==='escape'&&document.getElementById('field-more')?.open){e.preventDefault();document.getElementById('field-more').open=false;canvas.focus();return;}if(opening.locked&&k!=='escape'){if(k==='e'&&!e.repeat){e.preventDefault();openingAct();}return;}if(opening.active&&['f','j','k','v'].includes(k))return;if(surveyPanel?.isConnected&&['q','r','e','escape'].includes(k)&&!e.target?.closest?.('input,button')){e.preventDefault();if(!e.repeat){if(k==='escape')closeSurvey();else if(k==='e'){if(surveyId==='refuge')refugeDeliver();else if(surveySession)surveyVerify();else surveySample();}else surveyNudge(k==='q'?-.5:.5);}return;}if(ExoFieldStory.panelOpen&&['q','r','e'].includes(k)&&!e.target?.closest?.('input,button')){e.preventDefault();if(!e.repeat){if(k==='e')relayTransmit();else relayNudge(k==='q'?-5:5);}return;}if(k!=='escape'&&e.target?.closest?.('input,select,textarea,button,summary,[contenteditable="true"]'))return;if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&k==='n'){e.preventDefault();if(!e.repeat)storyLog();return;}
if(k==='enter'&&ExoFieldStory.speaking){e.preventDefault();if(!e.repeat)nextLine();return;}
if(k==='escape'||k==='m'){e.preventDefault();if(!e.repeat)hub(k==='m'?'map':hubSection);return;}if(k==='l'||k==='y'){e.preventDefault();if(!e.repeat){if(k==='l')valleyLure();else valleyTalk();}return;}if(k==='x'){e.preventDefault();if(!e.repeat)towStart();return;}if(k==='z'){e.preventDefault();if(!e.repeat)batteryAction();return;}if(k==='g'){e.preventDefault();if(!e.repeat)Exo.toggleView();return;}if(['q','r','t','w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','e','f','j','k','v','c','shift'].includes(k)){e.preventDefault();if(fireCourse.active&&['q','r','t'].includes(k)){if(k==='t'){if(!e.repeat)Exo.courseCycle()}else Exo.courseTrim(fireCourse.trim+(k==='q'?-1:1));return}if(k==='t'){if(!e.repeat)Exo.cycleTarget();return}else if(k==='v'){if(!e.repeat)flightToggle()}else if(k==='j'||k==='k'){if(!e.repeat)weapon(k==='j'?'saber':'missiles')}else if(k==='e'){if(!e.repeat){if(fireCourse.active&&fireCourse.battle.drill)Exo.courseMove();else if(!systemPress())scanning()}}else keys.add(k)}});addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());if(e.key.toLowerCase()==='e')systemRelease();if(e.key.toLowerCase()==='x')towEnd();});
 function journal(tab='journey'){hub(tab==='upgrades'?'mech':['regions','records'].includes(tab)?'archive':'journey',tab);}
 function trackJourney(){
  const o=journey.objective();if(o.finished){journal('records');return;}
  if(o.action.kind==='lesson'){closeModal();if(o.action.id===1)Exo.firstMission();else Exo.terrainPanel();return;}
  if(ExoWorld.interior&&o.action.kind==='facility'&&ExoWorld.interior.structure.id===o.action.id){Exo.travel();return;}
  const p=journey.targetFor(o.action);if(!p){journal();return;}
  const underground=!!ExoWorld.cave;
  terminal('journey','<div class="exp-journal"><div class="exp-eyebrow">第一卷 / 实地调查</div><h2>'+p.name+'</h2><p>'+o.detail+'</p><p class="exp-hint">X '+Math.round(p.x)+' / Y '+Math.round(p.y)+' · 地表坐标</p><p>'+(underground?'你现在在地下。先打开地图找到出口，回到地表后就能设置路线。':'路线会先带你走上道路。最后一段只指向目的地，需要自己绕过岩壁和建筑；到了开阔处也可以起飞。')+'</p><div class="fc-buttons">'+(!underground?'<button class="primary" onclick="Exo.navigateStory()">沿道路导航</button>':'<button onclick="Exo.travel()">查看地下地图</button>')+(o.action.kind==='facility'?'<button onclick="closeModal();Exo.visitFacility(\''+o.action.id+'\')">直接到达设施入口</button>':'')+'<button onclick="Exo.journal()">返回当前任务</button></div></div>');
 }
 function navigateStory(){if(trialBattle)leaveCave();const p=journey.targetFor(journey.objective().action);if(!p||ExoWorld.cave)return;const route=ExoWorld.navigatePoint(unit,p);if(!route)return;clearDrive();fireCourse.active=false;terrain.active=false;fireCourse.uiPending=null;terrain.uiPending=null;terrain.probe=null;closeModal();world();combat.message='路线已标好：'+p.name+'。最后一段需要自己避开岩壁和建筑。';document.getElementById('exo-radio').textContent=combat.message;}
 function campaign(){observeCampaign();terminal('journey',(valleyDetour?ExoValley.journal(campaignState):campaignState.panel())+ExoDelivery.link(campaignState),'回声之下 · 第一幕');}
 function storyMoment(){
  if(valleyDetour){closeModal();startCampaign();return;}
  if(opening.active){closeModal();if(!hasSortie)startCampaign();else openingAct();return;}
  observeCampaign();const o=campaignState.objective();if(o.action!=='acknowledge'){trackCampaign();return;}
  clearDrive();closeModal();if(campaignState.award(o.event)){
   ExoDelivery.scene(o.id,o.point);syncUpgrades();campaignState.checkpoint(unit);
   if(o.id==='stabilizer'){unit.energy=100;combat.hp=Math.min(100,combat.hp+20);}
   campaignTracked=true;guideCampaign();campaignState.updateHUD();
  }
 }
 const objectEscape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function nearbyLamp(id){
  const item=[...ExoLampRepair.all(),...ExoGuidance.waylights(ExoWorld)].find(p=>p.id===id);
  return mode==='world'&&!combat.down&&!combat.trial&&!fireCourse.active&&!terrain.active&&item&&ExoGuidance.distance(unit,item)<=ExoGuidance.REACH&&ExoGuidance.clear(unit,item,ExoWorld)?item:null;
 }
 function inspectLamp(value,feedback='',confirm=false){
  const lamp=nearbyLamp(typeof value==='string'?value:value?.id);if(!lamp)return;clearDrive();
  const id=lamp.id,isMemory=lamp.kind==='spare',isCache=lamp.kind==='cache',isWay=lamp.kind==='waylight';
  if(isCache){const r=ExoLampRepair.act(lamp,Date.now(),'take');lampSay(r,lamp);ExoFieldStory.cue('AEGIS',r.message,{replace:true});closeModal();return;}
  const firstReading=isMemory&&!journey.trailEarned.includes(id);
  if(isMemory){journey.scanTrail(unit,expeditionActive());journey.dismiss();observeCampaign();syncUpgrades();const nav=ExoWorld.navigation(unit);if(campaignTracked&&(!nav||nav.target?.story))guideCampaign();campaignState.updateHUD();}
  if(firstReading&&!feedback){ExoDelivery.readLamp(id);closeModal();return;}
  const rewired=ExoSystems.things.get(id)?.state.rewired;
  const level=isWay?1:ExoLampRepair.level(lamp),cells=ExoLampRepair.summary().cells,drawn=ExoLampRepair.state.drawn[id]||0;
  const status=isCache?(ExoLampRepair.taken(id)?'补给已取出':'发现应急电池'):level===1?'灯光稳定':level>0?'灯光微弱':'灯已熄灭';
  const copy=isMemory?'灯箱的电池还在供电，取走最后一块，这段路就会暗下来。':isCache?(ExoLampRepair.taken(id)?'检修包空了，电池已经扣在背架上。':'翻倒的检修包里，还有一块能用的电池。'):isWay?lamp.notice||(lamp.side?'旧灯牌指向支路，走过去还能绕回主路。':'灯牌指向前方，沿着青灯继续走。'):level===1?'灯重新亮了，后来的人也能看见这段路。':rewired?'接线完好，装入一块电池就能亮。':cells?'电池仓空了：装入一块电池，把断线接回去。':'电池仓空了，先找路边翻倒的检修包。';
  let actions='';
  if(isCache)actions=ExoLampRepair.taken(id)?'':`<button class="primary" onclick="Exo.lampAction('${id}','take')">取出应急电池</button>`;
  else if(lamp.kind==='broken'&&level===0)actions=`<button class="primary" ${cells?'':'disabled'} onclick="Exo.lampAction('${id}','repair')">${rewired?'装入电池':'打开接线盒 · 使用 1 块电池'}</button>`;
  else if(lamp.kind==='broken'&&level>0)actions=`<button onclick="Exo.lampAction('${id}','take')">取回电池 · 灯将熄灭</button>`;
  else if(isMemory)actions=`<button ${drawn>=2?'disabled':''} onclick="Exo.lampAction('${id}','take')">${confirm?'确认取走最后一块':'取一块备用电池'}</button>${drawn>0&&cells?`<button onclick="Exo.lampAction('${id}','return')">装回一块电池</button>`:''}`;
  modal(lamp.name,`<section class="exo-object-panel exo-lamp-panel"><h2>${objectEscape(lamp.name)}</h2><div class="exo-lamp-status"><i data-power="${level}"></i><strong>${status}</strong><span>背架电池 ${cells}/4</span></div><p class="exo-object-observation" role="status">${objectEscape(feedback||copy)}</p><div class="exo-object-actions">${actions||'<button class="primary" onclick="closeModal()">收起</button>'}</div></section>`);
 }
 function lampAction(id,choice){
  const lamp=nearbyLamp(id);if(!lamp||!['take','return','repair'].includes(choice))return;
  if(choice==='repair'){if(lamp.kind!=='broken')return;closeModal();lampAct(lamp);return;}
  if(lamp.kind!=='spare'&&lamp.kind!=='cache'&&lamp.kind!=='broken')return;
  const r=ExoLampRepair.act(lamp,Date.now(),choice);lampSay(r,lamp);if(lamp.kind==='cache'){ExoFieldStory.cue('AEGIS',r.message,{replace:true});closeModal();}else inspectLamp(lamp,r.message,!!r.confirm);
 }
 function startCampaign(){if(ExoSaveBackup.blocked){intro();return;}
  valleyDetour=false;
  leaveCave();clearDrive();M.resetFlight(unit);ExoWorld.cancelRoute();fireCourse.active=false;terrain.active=false;fireCourse.uiPending=null;terrain.uiPending=null;terrain.probe=null;combat=surfaceCombat;combat.hp=100;combat.down=0;combat.invulnerable=5;combat.bolts=[];combat.hazards=[];ExoSandbox.clearWeapons(combat);
  const p=campaignState.state.checkpoint||ExoTrainingGround.campaign.start;Object.assign(unit,{x:p.x,y:p.y,vx:0,vy:0,angle:p.angle||0,energy:100});camera.yaw=-unit.angle;camera.pitch=.085;camera.distance=400;campaignState.start();campaignTracked=true;if(campaignState.objective().id==='crash'){openingView=camera.firstPerson;if(opening.start(unit)){camera.firstPerson=true;camera.pitch=.08;if(opening.stage==='escape')faceOpeningLamp();ExoFieldStory.clear();}else campaignState.award('crash-read');}world();observeCampaign();guideCampaign();campaignState.updateHUD();
 }
 function faceOpeningLamp(){
  const dx=Math.sin(unit.angle),dy=-Math.cos(unit.angle),lamp=ExoGuidance.waylights(ExoWorld).filter(p=>!p.side&&Math.hypot(p.x-unit.x,p.y-unit.y)>120&&Math.hypot(p.x-unit.x,p.y-unit.y)<800&&((p.x-unit.x)*dx+(p.y-unit.y)*dy)>80).sort((a,b)=>Math.hypot(a.x-unit.x,a.y-unit.y)-Math.hypot(b.x-unit.x,b.y-unit.y))[0]||ExoTrainingGround.campaign.approach[1];
  Object.assign(camera,ExoOpening.exitView(unit,lamp,ExoWorld.elevation));Exo3D.resetOrbit(camera);
 }
 function openingAct(){
  if(!opening.active)return;const result=opening.act();clearDrive();if(result==='power'){ExoFieldStory.clear();}if(result==='release'){ExoFieldStory.clear();faceOpeningLamp();}opening.draw(document.getElementById('exo-field'));document.getElementById('exo-world')?.focus({preventScroll:true});
 }
 function finishOpening(){
  clearDrive();ExoFieldStory.clear();camera.firstPerson=openingView;
  if(replaySnapshot){Object.assign(unit,replaySnapshot.unit);Object.assign(camera,replaySnapshot.camera);combat.hp=replaySnapshot.hp;camera.x=unit.x;camera.y=unit.y;camera.z=ExoWorld.elevation(unit.x,unit.y);checkpointAt=performance.now();replaySnapshot=null;}
  else {
   // Release the hatch in the same direction, then raise the framing for the trail.
   if(!camera.firstPerson){camera.pitch=.085;camera.distance=400;camera.autoDistance=null;}
   campaignState.award('crash-read');campaignState.checkpoint(unit);ExoFieldStory.say('escaped');}
  document.getElementById('exo-field')?.classList.toggle('fpv',camera.firstPerson);ExoFieldUI.view(camera.firstPerson);Exo3D.resetOrbit(camera);syncUpgrades();campaignTracked=true;guideCampaign();campaignState.updateHUD();
 }
 function replayOpening(){
  if(!campaignState.state.done.includes('crash')){startCampaign();return;}
  if(opening.active){closeModal();world();return;}
  ExoFieldStory.clear();
  const p=hasSortie&&!ExoWorld.cave&&!ExoWorld.interior?{...unit}:{...campaignState.state.checkpoint||ExoTrainingGround.campaign.start,energy:100};
  replaySnapshot={unit:p,camera:{...camera},hp:combat.hp};openingView=camera.firstPerson;
  leaveCave();if(ExoWorld.interior)leaveFacility();clearDrive();M.resetFlight(unit);fireCourse.active=false;terrain.active=false;combat=surfaceCombat;combat.invulnerable=60;ExoWorld.cancelRoute();
  Object.assign(unit,{...ExoTrainingGround.campaign.start,vx:0,vy:0,energy:100});camera.firstPerson=true;camera.yaw=-unit.angle;camera.pitch=.08;opening.start(unit,true);world();
 }
 function relayReach(){return mode==='world'&&campaignState.state.finished&&!opening.active&&!combat.down&&!fireCourse.active&&!ExoWorld.cave&&!ExoWorld.interior&&!unit.flight&&Math.hypot(unit.x-ExoFieldStory.relay.x,unit.y-ExoFieldStory.relay.y)<=(ExoFieldStory.panelOpen?230:ExoFieldStory.relay.radius);}
 function relayPower(source){
  if(!relayReach()||!ExoFieldStory.panelOpen)return;const s=ExoFieldStory.state;
  if(source==='take'&&s.relayBattery){ExoSystems.announce(ExoSystems.carry.remove(ExoThingData.relayId),unit);ExoFieldStory.drawRelay();return;}
  if(source==='battery'&&!s.relayBattery){if(!ExoLampRepair.useCell()){ExoFieldStory.cue('AEGIS','没有备用电池。机甲还能临时供电。');return;}ExoFieldStory.power(true);}
  else if(source==='mech'&&!s.relayPower){if(unit.energy<45){ExoFieldStory.cue('AEGIS','能源不足。等机甲恢复到 45，再试一次。');return;}unit.energy-=45;ExoFieldStory.power(false);}
 }
 function relayTurn(value){if(relayReach()&&ExoFieldStory.panelOpen&&Number.isFinite(value))ExoFieldStory.turn(value);}
 function relayNudge(value){relayTurn(ExoFieldStory.state.relayYaw+value);}
 function relayTransmit(){if(relayReach()&&ExoFieldStory.panelOpen&&ExoFieldStory.transmit()){guideCampaign();campaignState.updateHUD();sound(440,.3);}}
 function closeRelay(){ExoFieldStory.closeRelay();document.getElementById('exo-world')?.focus({preventScroll:true});}
 function surveyReach(point){return !!point&&mode==='world'&&campaignState.state.finished&&!opening.active&&!combat.down&&!combat.trial&&!fireCourse.active&&!terrain.active&&ExoSurvey.near(unit,ExoWorld,point);}
 function surveyInteraction(){
  if(surveyReach(ExoSurvey.home))return {kind:'refuge',id:'refuge',point:ExoSurvey.home,label:ExoSurvey.state.carrying.length?'卸下物资，交给老林':'在维修间休整',detail:'K–09 · 停靠与修复',priority:0};
  const s=ExoSurvey.sites.find(p=>surveyReach(p));return s?{kind:'survey',id:s.id,point:s,label:ExoSurvey.calibrated(s.id)?'查看信标与检修柜':'校准'+s.name,detail:'测绘台 · 修正旧地图',priority:0}:null;
 }
 function eastOpen(){
  closeSurvey();clearDrive();
  const onProgress=stage=>{
    if(stage>=1)journey.award('lesson:3',{quiet:true});
    if(stage>=2)journey.award('lesson:4',{quiet:true});
    if(stage>=3)journey.award('lesson:5',{quiet:true});
    if(mode==='world'){guideCampaign();campaignState?.updateHUD();}
  };
  onProgress.tone=sound;ExoEastUI.open(onProgress);
 }
 function drawSurvey(message=''){
  if(!surveyPanel?.isConnected)return;surveyPanel.innerHTML=surveyId==='refuge'?ExoSurveyUI.refugeHTML(message):ExoSurveyUI.consoleHTML(surveyId,surveySession,message)+(ExoEast.unlocked()?ExoEastUI.banner():'');
 }
 function mountSurvey(id){closeSurvey();closeModal();ExoFieldStory.closeRelay();clearDrive();surveyId=id;surveyPanel=document.createElement('aside');surveyPanel.id='exo-survey-console';surveyPanel.setAttribute('aria-label',id==='refuge'?'维修间休整':'测绘信标控制台');document.getElementById('exo-field')?.appendChild(surveyPanel);drawSurvey();}
 function openSurvey(id){if(Number.isInteger(id)&&surveyReach(ExoSurvey.sites[id]))mountSurvey(id);}
 function openRefuge(){if(surveyReach(ExoSurvey.home))mountSurvey('refuge');}
 function closeSurvey(){surveyPanel?.remove();surveyPanel=null;surveyId=null;surveySession=null;}
 function surveySample(){if(!surveyPanel?.isConnected||!surveyReach(ExoSurvey.sites[surveyId])||surveySession)return;surveySession=ExoSurvey.sample(surveyId,unit,ExoWorld);drawSurvey(surveySession?'':'机甲能量不足。等能量恢复到 12，再接入扫描。');}
 function surveyTune(value){if(!surveyPanel?.isConnected||!surveyReach(ExoSurvey.sites[surveyId]))return;if(ExoSurvey.tune(surveySession,value))ExoSurveyUI.update(surveySession);}
 function surveyNudge(delta){if(surveySession&&Number.isFinite(delta))surveyTune(surveySession.trim+delta);}
 function surveyVerify(){
  if(!surveyPanel?.isConnected||!surveyReach(ExoSurvey.sites[surveyId]))return;const s=ExoSurvey.calibrate(surveySession,unit,ExoWorld);if(!s)return;
  journey.award('beacon:'+s.id,{quiet:true});found.add(s.id);try{localStorage.setItem('exo-discoveries-v1',JSON.stringify([...found]));}catch{}
  const error=ExoSurvey.error(surveySession,true).toFixed(1);drawSurvey('独立测点偏差 '+error+' m。'+s.area+'的路灯与入口已补上。');ExoFieldStory.cue('AEGIS','另一处测点核验通过。旧图标高偏差从 '+Math.abs(s.bias/18)+' 米降到 '+error+' 米。');syncUpgrades();guideCampaign();campaignState.updateHUD();sound(420,.24);
 }
 function surveyTake(id){if(surveyId!==id||!surveyPanel?.isConnected||!surveyReach(ExoSurvey.sites[id]))return;const k=ExoSurvey.take(id,unit,ExoWorld);if(!k)return;drawSurvey(ExoSurvey.cargo[k].name+'已放进侧箱。回去交给老林。');ExoFieldStory.cue('陆寻','这个还能用。带回维修间。');guideCampaign();campaignState.updateHUD();}
 function refugeDeliver(){if(surveyId!=='refuge'||!surveyPanel?.isConnected||!surveyReach(ExoSurvey.home))return;const items=ExoSurvey.deliver(unit,ExoWorld);if(!items.length)return;closeSurvey();ExoFieldStory.clear();for(const k of items){try{ExoAmbience.refugeRepair(k);}catch{}ExoFieldStory.cue('老林',k==='filter'?'听，风扇顺了。门口的风带也动起来了。':k==='valve'?'水接上了。门外那几盘苗，总算能活下来。':'床铺好了。以后从外面回来，能在棚下歇一会儿。');}campaignState.checkpoint(unit);guideCampaign();campaignState.updateHUD();document.getElementById('exo-world')?.focus({preventScroll:true});}
 function refugeEnter(){if(surveyId!=='refuge'||!surveyPanel?.isConnected||!surveyReach(ExoSurvey.home))return;const site=ExoWorld.structures.find(p=>p.id==='k09-hero-hangar');closeSurvey();enterFacility(site);}
 function refugeRest(){if(surveyId!=='refuge'||!surveyPanel?.isConnected||!surveyReach(ExoSurvey.home))return;combat.hp=100;combat.down=0;combat.invulnerable=8;unit.energy=100;campaignState.checkpoint(unit);drawSurvey('机甲检修好了，旅途也已保存。再出发时，沿青灯走。');}
 function surveyRoute(target){
  if(!target||ExoWorld.cave||ExoWorld.interior)return null;const junction=ExoSurvey.sites[0],home=target===ExoSurvey.home||target.name===ExoSurvey.home.name;let from=unit,prefix=[];
  if(unit.y>9700&&ExoTerrainWilds.safePathDistance(unit.x,unit.y)<260){const entry=ExoTerrainWilds.spawn;prefix=ExoTerrainWilds.route(unit,entry)||[];from=entry;}
  if(ExoStoryRoute.roadDistance(from.x,from.y)<700){const local=ExoStoryRoute.route(from,home?ExoSurvey.home:junction);if(local){prefix.push(...local);from=home?ExoSurvey.home:junction;if(home||target.id===0)return prefix;}}
  const road=ExoWorld.routeTo(from,home||target.id===0?8:target.camp);if(!road)return null;let points=road.points;
  if(home||target.id===0){const at=points.findIndex(p=>Math.hypot(p.x-junction.x,p.y-junction.y)<1);if(at>=0)points=points.slice(0,at+1);else points.push(...(ExoStoryRoute.route(points.at(-1),junction)||[junction]));if(home)points.push(...ExoStoryRoute.route(junction,ExoSurvey.home));}
  else if(Math.hypot(points.at(-1).x-target.x,points.at(-1).y-target.y)>1)points.push(target);
  return [...prefix,...points];
 }
 function surveyTrack(id){const s=ExoSurvey.sites[id];if(!s||ExoWorld.cave||ExoWorld.interior)return;if(!hasSortie){startCampaign();return;}const points=surveyRoute(s);if(!points)return;closeSurvey();closeModal();clearDrive();campaignTracked=false;fireCourse.active=false;terrain.active=false;ExoWorld.navigatePath(unit,points,{...s,name:s.name,radius:s.radius});world();ExoFieldStory.cue('AEGIS','沿现有灯路前往'+s.name+'。旧图还没复测，路面情况要亲眼看。');}
 function surveyCave(id){const c=ExoWorld.caves.find(p=>p.id===id);if(!c||!ExoSurvey.known(id==='basalt'?5:6)||ExoWorld.cave||ExoWorld.interior)return;closeSurvey();closeModal();clearDrive();campaignTracked=false;ExoWorld.navigatePoint(unit,c);world();}
 function surveyFacility(id){const s=ExoWorld.structures.find(p=>p.id===id);if(!s||!ExoSurvey.known(s.sector)||ExoWorld.cave)return;closeSurvey();closeModal();clearDrive();campaignTracked=false;ExoWorld.navigatePoint(unit,{...s.entrance,name:s.name});world();}
 function campaignLeg(o){return [o.id,o.x,o.y].join('/');}
 function guideCampaign(){
  if(valleyDetour||!campaignState||!campaignState.state.started||ExoWorld.cave||opening.active)return;const o=campaignState.objective();if(!o.point||o.action==='fire'&&Math.hypot(unit.x-o.x,unit.y-o.y)<=o.radius){campaignGuideTarget=campaignLeg(o);ExoWorld.cancelRoute();return;}
  campaignGuideTarget=campaignLeg(o);let points=o.id?.startsWith('depot')?ExoDepotData.route(unit,o.point):o.action==='survey'||o.action==='refuge'?surveyRoute(o.point):o.id==='relay'?wildsRoute(o.point):typeof ExoStoryRoute!=='undefined'?ExoStoryRoute.route(unit,o.point):null;
  if(!points){const road=ExoWorld.routeTo(unit,8),entry=ExoWorld.surfaceCamps[8];points=[...(road?.points||[]),...(typeof ExoStoryRoute!=='undefined'?ExoStoryRoute.route(entry,o.point)||[o.point]:[o.point])];}
  ExoWorld.navigatePath(unit,points,{...o.point,name:ExoGuidance.name(o),story:true,radius:o.radius});
 }
 function trackCampaign(){
  if(valleyDetour){closeModal();startCampaign();return;}
  if(!hasSortie||!campaignState.state.started){startCampaign();return;}observeCampaign();const o=campaignState.objective();
  if(o.action==='east'){eastOpen();return;}
  if(o.action==='listen'&&atBeacon()){listenAtBeacon();return;}
  if(o.action==='acknowledge'){storyMoment();return;}
  if(o.action==='relay'&&relayReach()){closeModal();ExoFieldStory.openRelay();return;}
  if(o.action==='fire'){
   if(fireCourse.active){closeModal();return;}
   if(!ExoWorld.cave&&!ExoWorld.interior&&ExoTrainingGround.near(unit)?.id==='fire'){beginTraining('fire');return;}
  }
  if(o.action==='survey'&&surveyReach(o.point)){closeModal();openSurvey(o.point.id);return;}if(o.action==='refuge'&&surveyReach(ExoSurvey.home)){closeModal();openRefuge();return;}if(o.finished&&o.action!=='refuge'){wildsMap();return;}
  if(ExoWorld.cave){terminal('journey','<p>目的地在地表。先从出口返回地面，再沿道路前往。</p><button onclick="Exo.travel()">查看出口</button>');return;}
  if(fireCourse.active||terrain.active)endTraining();campaignTracked=true;guideCampaign();closeModal();if(mode!=='world')world();campaignState.updateHUD();combat.message=o.instruction;document.getElementById('exo-radio').textContent=o.instruction;
 }
 function campaignAcknowledge(event){
  if(valleyDetour){closeModal();startCampaign();return;}
  if(event==='crash-read'){if(!campaignState.state.started||!hasSortie)startCampaign();else openingAct();return;}
  if(!hasSortie||!campaignState.state.started){startCampaign();}
  observeCampaign();const place=campaignState.objective().point;if(!campaignState.award(event)){campaign();return;}ExoDelivery.scene(campaignState.state.done.at(-1),place||unit);syncUpgrades();campaignState.checkpoint(unit);const o=campaignState.objective();
  if(o.action==='acknowledge'){closeModal();campaignState.updateHUD();}else{closeModal();campaignTracked=true;guideCampaign();campaignState.updateHUD();document.getElementById('exo-radio').textContent=o.instruction;}
 }
 function visitTraining(kind='fire'){
  if(kind==='terrain'&&typeof ExoTerrainWildsUI!=='undefined'){wildsMap();return;}
  if(typeof ExoTrainingUI==='undefined'){if(kind==='fire')Exo.firstMission();else Exo.terrainPanel();return;}
  clearDrive();terminal('training',ExoTrainingUI.panel(kind,unit,{fire:fireCourse,terrain}),kind==='fire'?'K–09 · 瞄准训练场':'K–09 · 沿途地形勘测');
 }
 function beginTraining(kind){
  if(kind==='terrain'){Exo.terrainResume();Exo.terrainTrack();return;}
  const station=ExoTrainingGround.terminals.find(p=>p.id===kind);if(!station)return;
  if(ExoWorld.cave||ExoWorld.interior||unit.flight||Math.hypot(unit.x-station.x,unit.y-station.y)>=station.r){visitTraining(kind);return;}
  if(kind==='fire'&&fireCourse.completed&&!ExoFireControl.progress(fireCourse).cleared){
   terminal('training',ExoFireControl.report(fireCourse,!valleyDetour&&campaignState?.objective().id==='stabilizer'),'接驳口 · 复核射击');return;
  }
  if(kind==='fire'){terminal('training',ExoFireControl.brief(fireCourse),'EP 07 · 老林的瞄准课');}else{Exo.terrainResume();}
 }
 function transferTraining(kind){
  if(kind==='terrain'&&typeof ExoTerrainWilds!=='undefined'){wildsExplore();return;}
  const station=ExoTrainingGround.terminals.find(p=>p.id===kind);if(!station)return;leaveCave();clearDrive();M.resetFlight(unit);ExoWorld.cancelRoute();
  fireCourse.active=false;terrain.active=false;terrain.probe=null;terrain.uiPending=null;fireCourse.uiPending=null;combat=surfaceCombat;combat.hp=100;combat.down=0;combat.invulnerable=4;ExoSandbox.clearWeapons(combat);combat.bolts=[];combat.hazards=[];
  Object.assign(unit,{x:station.x,y:station.y,vx:0,vy:0,energy:100,angle:Math.PI});camera.yaw=Math.PI;camera.pitch=kind==='terrain'?.48:.24;camera.distance=kind==='terrain'?340:620;world();visitTraining(kind);
 }
 function navigateTraining(kind){
  if(kind==='terrain'&&typeof ExoTerrainWilds!=='undefined'){Exo.terrainResume();Exo.terrainTrack();return;}
  const station=ExoTrainingGround.terminals.find(p=>p.id===kind);if(!station||ExoWorld.cave)return;
  clearDrive();fireCourse.active=false;terrain.active=false;terrain.probe=null;fireCourse.uiPending=null;terrain.uiPending=null;
  let points=typeof ExoStoryRoute!=='undefined'?ExoStoryRoute.route(unit,station):null;
  if(!points){const road=ExoWorld.routeTo(unit,8);points=[...(road?.points||[]),...ExoTrainingGround.approach];}
  points.push(station);const storyTarget=kind==='fire'&&!valleyDetour&&campaignState?.objective().action==='fire';if(storyTarget)campaignTracked=true;ExoWorld.navigatePath(unit,points,storyTarget?{...station,story:true,radius:station.r-1}:station);closeModal();world();combat.message='沿标线前往 '+station.name+'，到了以后按 E 开始练习。';document.getElementById('exo-radio').textContent=combat.message;
 }
 function wildsRoute(destination){
  if(ExoTerrainWilds.safePathDistance(unit.x,unit.y)<220)return ExoTerrainWilds.route(unit,destination);
  const entry=ExoTerrainWilds.spawn;let prefix=typeof ExoStoryRoute!=='undefined'?ExoStoryRoute.route(unit,entry):null;
  if(!prefix){const road=ExoWorld.routeTo(unit,8);if(!road)return null;prefix=[...road.points,...ExoStoryRoute.route(ExoWorld.surfaceCamps[8],entry)];}
  return [...prefix,...ExoTerrainWilds.route(entry,destination)];
 }
 function navigateDetour(id){
  const p=typeof ExoStoryRoute!=='undefined'&&ExoStoryRoute.detours.find(p=>p.id===id);if(!p||ExoWorld.cave)return;
  if(!hasSortie)startCampaign();const route=ExoStoryRoute.route(unit,p);if(!route)return;clearDrive();campaignTracked=false;fireCourse.active=false;terrain.active=false;
  ExoWorld.navigatePath(unit,route,{...p,radius:100});world();combat.message='沿琥珀色小灯去'+p.name+'。这条支路会接回'+p.returnTo+'；按 M 可重新标记当前剧情。';document.getElementById('exo-radio').textContent=combat.message;
 }
 function wildsMap(){if(typeof ExoTerrainWildsUI==='undefined')return;terminal('map',ExoTerrainWildsUI.panel(terrain,unit),'K–09 · 断脊河谷');}
 function wildsExplore(){
  if(typeof ExoTerrainWilds==='undefined')return;leaveCave();clearDrive();M.resetFlight(unit);ExoWorld.cancelRoute();
  ExoFireControl.save(fireCourse);ExoTerrainCourse.save(terrain);fireCourse.active=false;terrain.active=false;terrain.probe=null;terrain.uiPending=null;fireCourse.uiPending=null;combat=surfaceCombat;trialBattle=false;combat.hp=100;combat.down=0;combat.invulnerable=4;combat.bolts=[];combat.hazards=[];ExoSandbox.clearWeapons(combat);
  if(terrainField)ExoTerrainField.reset(terrainField);Object.assign(unit,{...ExoTerrainWilds.spawn,vx:0,vy:0,energy:100,angle:Math.PI});camera.yaw=-Math.PI;camera.pitch=.20;camera.distance=760;
  terrain.active=!terrain.unlocked;combat.message=terrain.unlocked?'离开维修间，沿河谷继续探路。地形辅助已启用；仍要留意路面，桥面与青灯道路可安全绕行。':'旧地图记录的是灾前路况。沿河谷边走边核对：机甲留在青灯旁，让探测车先试河岸与山坡。';world();
 }
 function wildsNavigate(id){
  if(typeof ExoTerrainWilds==='undefined'||ExoWorld.cave){wildsMap();return;}const destination=ExoTerrainWilds.landmarks.find(p=>p.id===id)||ExoTerrainWilds.spawn;
  const points=wildsRoute(destination);if(!points?.length)return;clearDrive();fireCourse.active=false;terrain.probe=null;terrain.uiPending=null;fireCourse.uiPending=null;
  ExoWorld.navigatePath(unit,points,destination);world();combat.message='已标出前往'+destination.name+'的青灯路线。陡壁、河水和薄壳地面请绕行。';document.getElementById('exo-radio').textContent=combat.message;
 }
 return {wildsMap,wildsExplore,wildsNavigate,campaign,startCampaign,listenAtBeacon,beaconTune:ExoCrossing.tune,beaconSend,storyLog,storyMemory,recallLine,nextLine,valleyChoice,valleyTalk,valleyLure,valleyNotes,valleyVisit,playtestSnapshot(){return {playing:mode==='world',paused:!!document.getElementById('modal')?.open,opening:opening.stage,story:campaignState?.state.done||[],position:mode==='world'?{x:Math.round(unit.x/100)*100,y:Math.round(unit.y/100)*100,area:ExoWorld.interior?'inside':ExoWorld.cave?'cave':'surface'}:null,batteries:ExoSystems.carry.count,tow:ExoSystems.tow.summary(),depot:!!ExoSystems.things.getFlag('depotVisited')};},saveSnapshot(){if(mode==='world'&&!ExoWorld.cave&&!ExoWorld.interior&&!opening.active)campaignState?.checkpoint(unit);journey.save();ExoFireControl.save(fireCourse);ExoTerrainCourse.save(terrain);ExoFacilities.save();ExoSystems.things.save();return {'exo-things-v1':JSON.stringify(ExoSystems.things.snapshot())};},batteryAction,towStart,towEnd,towCalibrate(){ExoSystems.towCalibrate();},towBrace(){ExoSystems.toggleBrace();},surveyTrack,surveySample,surveyTune,surveyNudge,surveyVerify,surveyTake,surveyFacility,surveyCave,closeSurvey,refugeDeliver,refugeRest,refugeEnter,openingAct,replayOpening,relayPower,relayTurn,relayNudge,relayTransmit,closeRelay,interaction,inspectLamp,lampAction,storyMoment,setGraphics(id){if(ExoGraphics.set(id))hub('settings');},setComfort(key,value,refresh=true){if(!['aimAssist','combatCamera','zoom'].includes(key))return;comfort[key]=key==='zoom'?Math.max(.65,Math.min(1.35,+value||1)):!!value;try{localStorage.setItem('exo-comfort-v1',JSON.stringify(comfort))}catch{}combat.aimAssist=comfort.aimAssist;const out=document.getElementById('exo-zoom-value');if(out)out.textContent=Math.round(comfort.zoom*100)+'%';if(refresh&&document.getElementById('modal')?.open)hub('settings');},cycleTarget(){if(fireCourse.active){Exo.courseCycle();return}const rocks=[...(ExoWorld.cave?[]:M.rocks),...ExoWorld.rocks(unit.x,unit.y)];ExoSandbox.cycleTarget(combat,unit,rocks);},navigateDetour,towDiary(){if(ExoSystems.things.getFlag('towLessonReadout'))terminal('archive',ExoDiary.towLesson(ExoSystems.tow.summary()));},diaryConnections(){terminal('archive',journey.connectionsHTML());},dismissObservation(){ExoHUD.dismissObservation();},followEvidence,openSiteStory,routeEvidence,trackCampaign,campaignAcknowledge,returnToStory(){endTraining();unit.angle=0;Exo.cameraReset();if(campaignState){
   observeCampaign();
   if(campaignState.objective().id==='stabilizer'&&!valleyDetour){
    campaignState.checkpoint(unit);trackCampaign();
   }else campaign();
  }},eastOpen,eastAct:ExoEastUI.act,eastPixel:ExoEastUI.pixel,visitTraining,beginTraining,transferTraining,navigateTraining,hub,resume,endTraining,inspectPoint(x,y,view={}){if(!['localhost','127.0.0.1'].includes(location.hostname)||!new URLSearchParams(location.search).has('profile'))return;closeModal();leaveCave();if(ExoWorld.interior)leaveFacility();clearDrive();M.resetFlight(unit);ExoWorld.cancelRoute();combat=surfaceCombat;combat.invulnerable=60;Object.assign(unit,{x,y,vx:0,vy:0,angle:view.angle??0});camera.yaw=-(view.angle??0)+(view.turn??0);camera.pitch=view.pitch??.3;camera.distance=view.distance??620;world();},inspectFacility(id='k09-hero-hangar',level=0,room=0,view={}){if(!['localhost','127.0.0.1'].includes(location.hostname)||!new URLSearchParams(location.search).has('profile'))return;const s=ExoWorld.structures?.find(p=>p.id===id);if(!s)return;closeModal();leaveCave();if(ExoWorld.interior)leaveFacility();enterFacility(s,level);const r=ExoWorld.interior.deck.rooms[room];if(r)Object.assign(unit,{x:r.x+(view.dx??0),y:r.y+(view.dy??r.d*.3),angle:view.angle??0});combat.invulnerable=60;camera.yaw=-(view.angle??0)+(view.turn??0);camera.pitch=view.pitch??camera.pitch;camera.distance=view.distance??camera.distance;world();},inspectRegion(id){if(!['localhost','127.0.0.1'].includes(location.hostname)||!new URLSearchParams(location.search).has('profile'))return;const p=ExoWorld.landmarks?.find(p=>p.region===id);if(!p){Exo.canyonExplore();return;}leaveCave();clearDrive();M.resetFlight(unit);ExoWorld.cancelRoute();fireCourse.active=false;terrain.active=false;combat=surfaceCombat;combat.invulnerable=30;Object.assign(unit,{x:p.x,y:p.y+550,vx:0,vy:0,angle:0,energy:100});camera.yaw=0;camera.pitch=.12;camera.distance=620;world();},journal,trackJourney,navigateStory,regionArchive(id,view='reference',keepFocus=false){if(!ExoRegionArt.get(id))return;clearDrive();terminal('archive',ExoShell.archiveNav('regions')+ExoRegionArt.dossier(id,view,journey.state.earned,ExoWorld.structures,!!ExoWorld.cave),'地区图册');if(keepFocus)document.getElementById('region-view-'+view)?.focus();},navigateLandmark(id){if(ExoWorld.cave)return;if(trialBattle)leaveCave();const p=ExoWorld.landmarks?.find(p=>p.region===id);if(!p){Exo.navigateRegion(id);return;}const route=ExoWorld.navigatePoint(unit,{x:p.x,y:p.y+550,name:p.name});if(!route)return;clearDrive();fireCourse.active=false;terrain.active=false;closeModal();world();document.getElementById('exo-radio').textContent='目的地：'+p.name+'。沿道路抵达营地后，按方向标穿过最后一段原野。';},navigateRegion(id){if(ExoWorld.cave||!ExoRegionArt.get(id))return;Exo.navigate(id);},readRecord(id){clearDrive();terminal('archive',journey.recordHTML(id),'随身日记');},dismissStory(){journey.dismiss();const el=document.getElementById('exp-transmission');if(el)el.hidden=true;},readTransmission(){const id=journey.current;if(id==='rank')journal('upgrades');else if(id)Exo.readRecord(id);journey.dismiss();},upgrade(key){if(journey.purchase(key))syncUpgrades();journal('upgrades');},develop(id){const s=armory?.build(id);if(s){armory.sync(combat);combat.message=s.name+'研制完成 · 已上线。'+(s.id==='jetpack'?'按 V 起飞，空格推进。':s.id==='saber'?'按 J 挥砍。':'按 K 发射追踪导弹。');document.getElementById('exo-radio').textContent=combat.message;sound(660,.3);}journal('upgrades');},respec(){journey.respec();syncUpgrades();journal('upgrades');},chooseEnding(value){if(journey.finish(value)){journey.dismiss();Exo.readRecord('ending:'+value);}else journal();},combatTrial(){clearDrive();terminal('training','<div class="fc-panel"><h2>想练习对付哪种异兽？</h2><p>在旧货运线的检修弯道练习武器与闪避。这里也能从原野走到。F 脉冲炮 · J 光束军刀 · K 追踪导弹 · 空格推进。可随时重新选择目标。</p><div class="fc-buttons">'+ExoSandbox.ranks.map((r,i)=>'<button onclick="closeModal();Exo.deployTrial('+(i+1)+')">Lv.'+(i+1)+' '+r.species+'</button>').join('')+'<button onclick="closeModal();Exo.deployTrial(5)">虚空利维坦 · 禁区观测</button></div><p>观测点位于安全区域。请留在红线以内；越过红线后，机甲会立即无法行动。</p></div>');},deployTrial(level=1){leaveCave();clearDrive();M.resetFlight(unit);ExoWorld.cancelRoute();fireCourse.active=false;terrain.active=false;fireCourse.uiPending=null;terrain.uiPending=null;terrain.probe=null;combat=ExoSandbox.create();trialBattle=true;combat.trial=true;combat.invulnerable=2;combat.enemies=level===5?[]:[ExoSandbox.enemy(90001,ExoRoadsideEncounter.enemy.x,ExoRoadsideEncounter.enemy.y-(level===3?120:0),Math.max(1,Math.min(4,level)))];Object.assign(unit,{x:level===5?1100:ExoRoadsideEncounter.spawn.x,y:level===5?6500:ExoRoadsideEncounter.spawn.y,vx:0,vy:0,angle:level===5?-Math.PI/2:0,energy:100});camera.yaw=-unit.angle+.42;camera.pitch=.22;camera.distance=level===5?900:560;combat.message=level===5?'虚空利维坦观测点。红线之外是致命禁区。':'检修弯道 · '+ExoSandbox.ranks[level-1].species+'。观察蓄力，侧向推进；F / J / K 使用武器。';world();},wreckExplore(){leaveCave();clearDrive();M.resetFlight(unit);ExoWorld.cancelRoute();fireCourse.active=false;terrain.active=false;fireCourse.uiPending=null;terrain.uiPending=null;terrain.probe=null;combat=surfaceCombat;combat.hp=100;combat.down=0;combat.invulnerable=4;combat.bolts=[];combat.hazards=[];ExoSandbox.clearWeapons(combat);Object.assign(unit,{...ExoWreckWorld.spawn,vx:0,vy:0,angle:Math.PI,energy:100});camera.yaw=Math.PI;camera.pitch=.20;camera.distance=820;combat.message='ORPHEUS–7 坠舰荒原。沿入口坡道走入破损舰体'+([['jetpack','V 起飞'],['saber','J 光束军刀'],['cannon','K 导弹']].filter(([id])=>!armory||armory.has(id)).map(([,t])=>t).join('，').replace(/^(.)/,'；$1')||'')+'。';world();},flagship(){Exo.visitFacility("camp-0-0");},graphics(){hub('settings')},flightToggle,weapon,interact,evacuateFacility(){if(!ExoWorld.interior||combat.down)return;clearDrive();leaveFacility();world();},visitFacility(id){const s=ExoWorld.structures.find(s=>s.id===id);if(!s)return;leaveCave();clearDrive();M.resetFlight(unit);ExoWorld.cancelRoute();fireCourse.active=false;terrain.active=false;terrain.probe=null;terrain.uiPending=null;fireCourse.uiPending=null;combat=surfaceCombat;combat.hp=100;combat.down=0;combat.invulnerable=3;combat.bolts=[];combat.hazards=[];ExoSandbox.clearWeapons(combat);Object.assign(unit,{x:s.entrance.x,y:s.entrance.y+60,vx:0,vy:0,angle:0,energy:100});camera.yaw=0;camera.pitch=.2;camera.distance=700;combat.message=ExoFacilities.label(s)+' · 三层地下设施。靠近青色接驳舱按 E 进入，可以慢慢探索，没有时间限制。';world();},canyonExplore(){M.resetFlight(unit);ExoWorld.cancelRoute();clearDrive();leaveCave();fireCourse.active=false;fireCourse.uiPending=null;terrain.active=false;terrain.probe=null;terrain.uiPending=null;const p=ExoCanyonV2.spawn;Object.assign(unit,{x:p.x,y:p.y,vx:0,vy:0,angle:0,energy:100});camera.yaw=0;camera.pitch=.2;camera.distance=460;combat.hp=100;combat.down=0;combat.invulnerable=3;combat.target=null;combat.bolts=[];ExoSandbox.clearWeapons(combat);combat.message='K–09 · 留灯的人。沿青灯林道向西北，靠近遗物按 E；琥珀色灯旁是会绕回主路的支路。按 M 查看归路。';world()},menu(){hub(fireCourse.active||terrain.active||combat.trial?'training':hubSection)},toggleView(force){camera.firstPerson=typeof force==='boolean'?force:!camera.firstPerson;try{localStorage.setItem('exo-view-v1',camera.firstPerson?'first':'third')}catch{}if(camera.firstPerson){camera.pitch=.35;camera.yaw=-unit.angle;}else Exo.cameraReset();Exo3D.resetOrbit(camera);document.getElementById('exo-field')?.classList.toggle('fpv',camera.firstPerson);ExoFieldUI.view(camera.firstPerson);combat.message=camera.firstPerson?'第一人称视角 · 拖动环视，G 切回机甲身后。':'第三人称视角。';document.getElementById('exo-radio').textContent=combat.message;},toggleCockpit(){document.getElementById('exo-field')?.classList.toggle('full-cockpit');if(document.getElementById('modal')?.open)hub('settings')},cameraReset(){camera.autoDistance=null;camera.combatHold=0;camera.combatMix=0;camera.shoulder=0;camera.focusHeight=!ExoWorld.cave&&!ExoWorld.interior&&!fireCourse.active&&!terrain.active&&!unit.flight?120:68;camera.yaw=-unit.angle;const canyon=!ExoWorld.cave&&ExoCanyonV2.inZone(unit.x,unit.y,20);camera.pitch=ExoWorld.interior?.27:unit.flight?.28:terrain.active?.48:fireCourse.active?(fireCourse.battle.drill?.46:.30):ExoWorld.cave?.32:.16;camera.distance=ExoWorld.interior?600:unit.flight?560:terrain.active?340:fireCourse.active?(fireCourse.battle.drill?420:360):canyon?460:ExoWorld.cave?760:465;Exo3D.resetOrbit(camera);target=null},visualArchive(){clearDrive();terminal('archive',ExoShell.archiveNav('visual')+ExoVisuals.gallery(),'远星画册')},freeExplore(){Exo.canyonExplore()},courseDeploy(mode){clearDrive();ExoSandbox.clearWeapons(combat);leaveCave();terrain.active=false;terrain.probe=null;ExoFireControl.deploy(fireCourse,unit,mode);if(typeof ExoTrainingGround!=='undefined')unit.angle=Math.PI;Exo.cameraReset();world()},courseWorkshop(){clearDrive();if(!fireCourse.active){ExoSandbox.clearWeapons(combat);leaveCave();terrain.active=false;fireCourse.active=true;fireCourse.phase='workshop';unit.x=ExoFireControl.base.x;unit.y=ExoFireControl.base.y;Exo.cameraReset();world()}else if(fireCourse.phase==='field')ExoFireControl.withdraw(fireCourse,unit);terminal('training',ExoFireControl.panel(fireCourse),'瞄准设置');ExoFireControl.chart(fireCourse)},courseSet(k,v){ExoFireControl.set(fireCourse,k,v);ExoFireControl.chart(fireCourse)},courseTrain(n){const ok=ExoFireControl.train(fireCourse,n);ExoFireControl.chart(fireCourse);document.getElementById('fc-panel-status').textContent=ok?'已根据射击记录调整距离、磁场、横移、高差和零位补偿。点击“安装瞄准辅助并出发”后，新设置就会用于射击。':'先记录至少 5 发射击，并换几个距离试试，再回来自动校准。'},courseInstall(){if(!ExoFireControl.install(fireCourse)){const status=document.getElementById('fc-panel-status');if(status)status.textContent='还不能安装：至少记录 8 发，近、中、远距离各 2 发；还需要不同磁场位置和移动目标的记录。校准后，均方误差（MSE）需要小于 1。';ExoFireControl.chart(fireCourse);return}observeCampaign();fireCourse.message='瞄准辅助已开启！它会根据距离、磁场、目标横移和高差修正瞄准。接下来的射击只用于独立测试，不会参与训练。';closeModal();Exo.courseDeploy(fireCourse.completed&&!ExoFireControl.progress(fireCourse).cleared?'drill':undefined)},courseImport(){ExoFireControl.importTests(fireCourse);fireCourse.message='已把这轮测试记录加入训练。重新校准后，再用新的射击记录做独立测试。';Exo.courseWorkshop()},courseTrim(v){if(!Number.isFinite(v))return;fireCourse.trim=Math.max(-28,Math.min(28,v));const slider=document.getElementById('fc-trim'),label=document.getElementById('fc-trim-value');if(slider)slider.value=fireCourse.trim;if(label)label.textContent=fireCourse.trim.toFixed(1)+'°'},courseMove(){const b=fireCourse.battle;if(!fireCourse.active||fireCourse.phase!=='field'||!b.drill||!b.pad||b.finishAt)return;target={...b.pad};document.getElementById('exo-world')?.focus?.({preventScroll:true})},courseCycle(){ExoFireControl.cycle(fireCourse,unit);sound(300,.06)},courseAssist(){if(fireCourse.installed)fireCourse.assist=!fireCourse.assist;courseHud()},courseExit(){endTraining();unit.angle=0;Exo.cameraReset();combat.message='记录已保存。可在接驳坪终端继续练习。';document.getElementById('exo-radio').textContent=combat.message},terrainPanel(){keys.clear();firing=false;boost=false;input={x:0,y:0};target=null;terminal('training',ExoTerrainCourse.panel(terrain),'地形判断规则');ExoTerrainCourse.refresh(terrain)},terrainResume(){ExoFireControl.save(fireCourse);fireCourse.active=false;terrain.active=true;terrain.probe=null;terrain.validationDelay=0;terrain.uiPending=null;clearDrive();world();document.getElementById('exo-radio').textContent=terrain.rows.length?'沿河谷继续勘测。到观察点按 E 或点击派车，让探测车试走真实地形。':'先走到青灯旁的稳固观察点，再按 E 或点击派车。机甲留在安全路面，让探测车先试。'},terrainTrack(){if(typeof ExoTerrainWilds==='undefined')return;if(ExoWorld.cave){wildsMap();return;}if(terrain.rows.length===6&&terrain.phase!=='validate'&&!terrain.unlocked){Exo.terrainPanel();return;}const p=ExoTerrainCourse.focus(terrain,unit),point=ExoTerrainCourse.observation(p),route=wildsRoute(point);if(!route?.length)return;terrain.active=true;fireCourse.active=false;clearDrive();ExoWorld.navigatePath(unit,route,{...point,name:p.name+' · 观察点',radius:70});world();combat.message='沿青灯前往 '+p.name+' 的观察点。到达后按 E 或点击派车，机甲不用驶入危险地面。';document.getElementById('exo-radio').textContent=combat.message;},terrainSet(k,v){ExoTerrainCourse.set(terrain,k,v);ExoTerrainCourse.save(terrain);ExoTerrainCourse.refresh(terrain)},terrainTrain(){const ok=ExoTerrainCourse.train(terrain);ExoTerrainCourse.save(terrain);ExoTerrainCourse.refresh(terrain);document.getElementById('terrain-status').textContent=ok?'已根据采样结果选好三个判断门槛。你可以手动微调，或用 4 段未参与训练的新路线做独立测试。':'先采集至少 4 种地形的数据，再让系统寻找合适的判断门槛。'},terrainValidate(){if(!ExoTerrainCourse.startValidation(terrain,unit)){const status=document.getElementById('terrain-status');if(status)status.textContent='先记录六处沿途地形，再用四段新路线检验规则。';return}closeModal();world();Exo.terrainTrack()},terrainProbe(){if(ExoWorld.cave&&typeof ExoTerrainWilds!=='undefined'){const risk=ExoTerrainWilds.sample(unit.x,unit.y,ExoWorld.cave.id,280);document.getElementById('exo-radio').textContent=risk?'洞内观察：'+risk.name+'。'+(terrain.unlocked?ExoTerrainCourse.classify(terrain,risk).reason+'。':'')+risk.warning:'附近是灯标之间的稳固通道。留意湿滑侧壁和开裂岩壳；地表采样回到地面后继续。';return;}if(unit.flight){document.getElementById('exo-radio').textContent='先在稳固路面降落，再派探测车勘测。';return;}ExoTerrainCourse.launch(terrain,unit);document.getElementById('exo-radio').textContent=terrain.message},terrainExit(){terrain.active=false;terrain.probe=null;terrain.validationDelay=0;terrain.uiPending=null;keys.clear();firing=false;world()},navigate(i){if(ExoWorld.cave)return;if(trialBattle)leaveCave();const route=ExoWorld.navigateTo(unit,i);if(!route)return;clearDrive();fireCourse.active=false;fireCourse.uiPending=null;terrain.active=false;terrain.probe=null;terrain.uiPending=null;closeModal();world();document.getElementById('exo-radio').textContent='路线已标好。跟着浅色道路和青色路灯出发吧。'},cancelNavigation(){campaignTracked=false;ExoWorld.cancelRoute()},travel(){hub('map')},jump(i){if(!ExoSurvey.canReturn(i))return;closeSurvey();M.resetFlight(unit);ExoWorld.cancelRoute();clearDrive();leaveCave();fireCourse.active=false;fireCourse.uiPending=null;terrain.active=false;terrain.probe=null;const camp=i===8?ExoSurvey.home:ExoWorld.camps[i];if(!camp)return;unit.x=camp.x;unit.y=camp.y;unit.vx=unit.vy=0;camera.x=unit.x;camera.y=unit.y;combat.hp=100;combat.down=0;combat.bolts=[];ExoSandbox.clearWeapons(combat);combat.invulnerable=3;Exo.cameraReset();world()},repair(){ExoSandbox.repair(combat);document.getElementById("exo-radio").textContent=combat.message},firstMission(){clearDrive();if(typeof ExoTrainingGround!=='undefined'&&!fireCourse.active&&(ExoWorld.cave||unit.flight||Math.hypot(unit.x-ExoTrainingGround.fire.base.x,unit.y-ExoTrainingGround.fire.base.y)>180)){visitTraining('fire');return;}if(fireCourse.active){Exo.courseWorkshop();return}terminal('training',ExoFireControl.brief(fireCourse),'瞄准设置')},intro,landing,story,world,archive,help,home(){intro()},scan:scanning,audioToggle(){muted=!muted;if(typeof ExoAmbience!=='undefined')ExoAmbience.setEnabled(!muted);if(document.getElementById('modal')?.open)hub('settings');sound(440)},stop};
})();
Exo.intro();
