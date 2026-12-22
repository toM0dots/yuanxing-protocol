/* Short live scenes and one complete expedition beyond K–09. The radio never
   pauses walking or asks the player to read a chapter before continuing. */
const ExoFieldStory=(()=>{
 const KEY='exo-field-story-v1',relay={x:5200,y:12230,radius:170,name:'断帆山 · 失联中继'},refuge={x:4284,y:6406};
 const bearing=((Math.atan2(refuge.x-relay.x,-(refuge.y-relay.y))*180/Math.PI)+360)%360;
 let state={heard:[],relayYaw:90,relayPower:false,relayBattery:false,relayComplete:false};
 const scenes={
  power:[['AEGIS','备用电源接通。主频道无应答。'],['短波杂音','……咚。咚。']],
  escaped:[['AEGIS','左边检修包里有电池。拿上，沿青灯走。']],
  washout:[['AEGIS','前方塌陷。停在警戒灯旁。']],
  mother:[
   ['陆寻','七岁那年，我踩着爸的工具箱看海，冰棍化了一手。'],
   ['林遥 · 回忆','手这么黏还拉钩？好，三个地球年，妈妈就回来。'],
   ['陆寻','日历只印到年底。妈，这页我留了十五年。']
  ],
  captain:[
   ['沈砚 · 舰队录音','如果下面还有人，把他们带回有光的地方。'],
   ['陆寻','他在外头锁了舱。我只顾着砸门。'],
   ['陆寻','玻璃那头，他还举着手。这回我也抬起了手。']
  ],
  refuge:[['老林','先别熄火。听见没？左臂一抖，瞄准架就偏。'],['老林','接驳口外还有人。跟双排车辙去东南边，先用滑轨靶调好炮口。']],
  model:[['陆寻','AEGIS 听岔了那两下。瞄准辅助怎么验？'],['老林','学过的那几枪不算。开着辅助，近中远各打一发新的，别拿去训练。']],
  defense:[['老林','快进来！……人齐了吧？'],['陆寻','门别关。我听见有人敲了一下。'],['老林','……第二下！来，扶着我。门开着呢。']],
  stabilizer:[['老林','就剩这只轴承了。卡扣响两声才算锁死。抬抬左臂试试。'],['AEGIS','稳定架已接入。能量恢复速度提高 10%。']],
  south:[['老林 · 短波','南线的人找不到桥。过旧桥，上断帆山，把天线转回 K–09。']],
  arrival:[['AEGIS','天线偏离 K–09。先接通电源，再转到接收灯最亮的位置。']],
  linked:[['陆寻','老林，听得见吗？给南线的人留盏灯吧。'],['K–09 · 老林','听见了，陆寻。灯亮着呢。你回来也敲两下。']]
 };
 function scene(id){return Object.hasOwn(scenes,id)?scenes[id].map(row=>[...row]):[];}
 const important=new Set(['mother','captain','refuge','model','defense','stabilizer','linked']);
 const MAX_LOG=96,MAX_QUEUE=24;
 let queue=[],caption=null,root=null,relayPanel=null,lastPanel='',lastTime=null,shown=null;
 const transcript=[];
 const same=(a,b)=>a?.speaker===b.speaker&&a?.text===b.text;
 const copy=line=>({speaker:line.speaker,text:line.text,...(line.scene==='roll'?{scene:'roll'}:{})});
 function line(speaker,text){
  if(typeof speaker!=='string'||typeof text!=='string'||speaker.length>48||text.length>320)return null;
  speaker=speaker.trim();text=text.trim();
  return speaker&&text?{speaker,text}:null;
 }
 function append(row){
  if(!row||same(transcript.at(-1),row))return false;
  transcript.push(copy(row));if(transcript.length>MAX_LOG)transcript.shift();
  return true;
 }
 function loadRows(rows,limit){
  if(!Array.isArray(rows))return;
  for(const row of rows.slice(-limit)){
   const entry=line(row?.speaker,row?.text);
   if(entry&&row.scene==='roll')entry.scene='roll';
   append(entry);
  }
 }
 function save(){
  // Keep the existing save key. If the player exits between two replies,
  // the rest of that scene is available in the log on their next visit.
  const pending=queue.filter(row=>row.essential&&!row.logged).map(copy);
  try{localStorage.setItem(KEY,JSON.stringify({...state,transcript,pending}));}catch{}
 }
 try{
  const v=JSON.parse(localStorage.getItem(KEY)||'null');
  if(v){
   if(Array.isArray(v.heard))state.heard=[...new Set(v.heard.slice(-128).filter(x=>typeof x==='string'&&x.length<80))];
   state.relayYaw=Number.isFinite(v.relayYaw)?((v.relayYaw%360)+360)%360:90;
   for(const k of ['relayPower','relayBattery','relayComplete'])state[k]=v[k]===true;
   loadRows(v.transcript,MAX_LOG);
   loadRows(v.pending,MAX_QUEUE);
  }
 }catch{}
 state.relayPower=state.relayBattery;
 let batteryReader=null,temporaryPower=false;
 const batteryPresent=()=>batteryReader?batteryReader():state.relayBattery;
 const relayPowered=()=>batteryReader?batteryPresent()||temporaryPower:state.relayPower;
 const duration=text=>Math.min(10000,Math.max(3200,1050+text.length*120+(text.match(/[。！？……]/g)||[]).length*160));
 function remember(speaker,text){
  if(!append(line(speaker,text)))return false;
  save();return true;
 }
 function enqueue(row){
  if(!row||same(caption,row)||queue.some(r=>same(r,row)))return false;
  if(queue.length>=MAX_QUEUE){
   const stale=queue.findIndex(r=>!r.essential&&!r.replay);
   if(stale>=0)queue.splice(stale,1);
   else if(!row.essential)return false;
   else{const oldest=queue.shift();if(!oldest.logged)append(oldest);}
  }
  queue.push(row);return true;
 }
 function say(id,once=true){
  if(!Object.hasOwn(scenes,id)||once&&state.heard.includes(id))return false;
  const essential=important.has(id);
  for(const [speaker,text] of scenes[id])enqueue({speaker,text,scene:id,source:'campaign',essential});
  if(once)state.heard.push(id);
  if(once||essential)save();
  return true;
 }
 function cue(speaker,text,options={}){
  const row=line(speaker,text);if(!row)return false;
  const {source='field',replace=false,essential=source==='field'&&!replace&&(speaker==='陆寻'||speaker==='老林')}=options;
  // Optional field callbacks share the campaign's heard list. A repeated
  // trigger must not clear the active exchange or consume a failed enqueue.
  const once=typeof options.once==='string'?'cue:'+options.once.trim():'';
  if(once&&(once==='cue:'||once.length>=80||state.heard.includes(once)))return false;
  if(replace){
   // Holding the same interaction must not restart an identical line.
   if(same(caption,row)&&(!options.source||source===caption.source))return false;
   clear(options.source);
  }
  const added=enqueue({...row,source,scene:options.scene||null,essential});
  if(added&&once)state.heard.push(once);
  if(added&&(essential||once))save();
  return added;
 }
 function hide(){
  lastTime=null;shown=null;
  if(root&&!root.hidden){root.hidden=true;root.classList.remove('is-fading');}
 }
 function removeLines(removes,archive=false){
  let dirty=false,removed=false;
  queue=queue.filter(row=>{
   if(!removes(row))return true;
   removed=true;
   if((archive||row.essential)&&!row.logged){append(row);dirty=true;}
   return false;
  });
  if(caption&&removes(caption)){caption=null;hide();removed=true;}
  if(dirty)save();
  return removed;
 }
 function clear(source,keepEssential=false){
  removeLines(row=>(!source||row.source===source)&&(!keepEssential||!row.essential));
 }
 // Combat can delay the training dialogue until its objective is complete.
 // Archive its remaining lines without interrupting a deliberate journal replay.
 function archiveScene(id){
  return Object.hasOwn(scenes,id)&&removeLines(row=>row.source==='campaign'&&row.scene===id,true);
 }
 const retireHint=id=>removeLines(row=>row.source==='campaign'&&row.scene===id);
 function replay(index){
  if(!Number.isInteger(index)||index<0||index>=transcript.length)return false;
  const row=transcript[index];
  // Interrupt for review, then resume the exchange without logging it twice.
  clear('replay');
  if(caption&&!same(caption,row))queue.unshift(caption);
  caption=null;hide();
  const id=Object.keys(scenes).find(id=>scenes[id].some(([speaker,text])=>row.speaker===speaker&&row.text===text));
  queue.unshift({...row,source:'replay',scene:row.scene||id||null,replay:true,logged:true});
  return true;
 }
 function panelBlocksSpeech(){
  return document.hidden||document.getElementById('modal')?.open||relayPanel?.isConnected||
   document.getElementById('exo-survey-console')?.isConnected||
   (typeof ExoLampWiring!=='undefined'&&ExoLampWiring.open);
 }
 function speaking(){return !!(caption&&shown===caption&&root?.isConnected&&!root.hidden&&!panelBlocksSpeech());}
 function advance(){
  if(!speaking())return false;
  caption=null;hide();return true;
 }
 function mount(){
  const field=document.getElementById('exo-field');if(!field)return false;
  if(root?.isConnected&&root.parentNode===field)return true;
  hide();
  root=document.createElement('aside');root.id='exo-live-radio';
  root.setAttribute('aria-live','polite');root.setAttribute('aria-atomic','true');
  root.setAttribute('aria-label','短波通讯');root.hidden=true;
  root.innerHTML='<span class="live-radio-speaker"></span><p></p><i class="live-radio-wave" aria-hidden="true"></i>';
  field.appendChild(root);return true;
 }
 // The animation loop can stop entirely in a background tab. Break the
 // timestamp chain on visibility changes, even if no paused frame arrives.
 if(typeof document!=='undefined')document.addEventListener?.('visibilitychange',hide);
 function update(dt,{unit,world,finished=false,reducedMotion=false,now=performance.now(),paused=false,loading=false,combat=false}={}){
  if(!mount()){hide();return;}
  const outdoors=world&&unit&&!world.cave&&!world.interior;
  const range=outdoors?Math.hypot(unit.x-relay.x,unit.y-relay.y):Infinity;
  if(relayPanel?.isConnected&&(!outdoors||unit.flight||range>230))closeRelay();
  if(paused||loading||combat||panelBlocksSpeech()){hide();return;}
  if(finished&&!state.relayComplete){
   if(range<350&&!state.heard.includes('arrival'))retireHint('south');
   say(range<350?'arrival':'south');
  }
  // Charge only time on screen. A long frame may finish the visible line,
  // never lines that the player has not had a chance to see yet.
  if(caption){
   if(lastTime===null)caption.left=Math.max(1550,caption.left);
   else caption.left-=Math.max(0,now-lastTime);
   if(caption.left<=0)caption=null;
  }
  lastTime=now;
  if(!caption&&queue.length){
   caption=queue.shift();
   caption.left=Math.max(1550,caption.left??duration(caption.text));
   if(!caption.logged){
    caption.logged=true;
    if(append(caption)||caption.essential)save();
   }
  }
  if(!caption){hide();return;}
  if(shown!==caption){
   root.querySelector('.live-radio-speaker').textContent=caption.speaker;
   root.querySelector('p').textContent=caption.text;
   root.hidden=false;shown=caption;
  }
  root.classList.toggle('is-fading',!reducedMotion&&caption.left<450);
 }
 function objective(){if(state.relayComplete&&typeof ExoEast!=='undefined'&&ExoEast.story.stage<3&&ExoEast.unlocked()&&!ExoSurvey.state.carrying.length)return ExoEast.objective();if(state.relayComplete&&typeof ExoSurvey!=='undefined')return ExoSurvey.objective();return state.relayComplete?{id:'homeward',title:'南线有了回应',instruction:'K–09 已收到你的讯号。可以回维修间，也可以沿支路寻找还没亮起的灯。',action:'explore',label:'回到旅途中',point:null,finished:true}:{id:'relay',title:'让南线听见我们',instruction:'沿旧桥和山路登上断帆山，把失联的天线转回 K–09。危险近路可以先派探测车。',action:'relay',label:'接通山脊中继',point:{...relay},x:relay.x,y:relay.y,radius:relay.radius,finished:false};}
 const signal=()=>Math.max(0,Math.cos((state.relayYaw-bearing)*Math.PI/180));
 function openRelay(){mount();if(!root)return;relayPanel?.remove();relayPanel=document.createElement('section');relayPanel.id='exo-relay-console';relayPanel.setAttribute('aria-label','山脊中继控制台');root.parentNode.appendChild(relayPanel);lastPanel='';drawRelay();}
 function drawRelay(){if(!relayPanel?.isConnected)return;const cells=typeof ExoLampRepair==='undefined'?0:ExoLampRepair.summary().cells,key=[relayPowered(),state.relayComplete,batteryPresent(),cells].join(':');if(key===lastPanel){updateSignal();return;}lastPanel=key;
  relayPanel.innerHTML=`<header><span>南线中继 / 手动检修</span><button onclick="Exo.closeRelay()" aria-label="收起中继控制台">×</button></header><h2>${state.relayComplete?'K–09 已接通':'把天线转向维修间'}</h2><p>${relayPowered()?'慢慢旋转天线，接收灯越亮，方向越接近。':'机甲可以临时供电；留下一块电池，这盏灯就能在你离开后继续亮着。'}</p><div class="relay-power">${batteryPresent()?'<button onclick="Exo.relayPower(\'take\')">取回电池</button>':''}<button ${batteryPresent()||cells<1?'disabled':''} onclick="Exo.relayPower('battery')">留一块电池 · 持续引路</button><button ${relayPowered()?'disabled':''} onclick="Exo.relayPower('mech')">机甲供电 · 45 能量</button></div><label for="relay-bearing">天线朝向 <output id="relay-angle">${Math.round(state.relayYaw)}°</output></label><input id="relay-bearing" type="range" min="0" max="359" step="1" value="${state.relayYaw}" oninput="Exo.relayTurn(+this.value)"><div class="relay-turn"><button onclick="Exo.relayNudge(-5)">向左 5° · Q</button><button onclick="Exo.relayNudge(5)">向右 5° · R</button></div><div class="relay-reception"><i id="relay-signal-bar" style="width:${relayPowered()?signal()*100:0}%"></i></div><p id="relay-signal-text" class="relay-signal" role="status">${!relayPowered()?'未通电':signal()>.97?'K–09 载波稳定，可以呼叫。':signal()>.7?'听见载波了，再慢慢调整。':'只有杂音。维修间在山脊的北偏西方向。'}</p><button id="relay-transmit" class="primary" ${!relayPowered()||signal()<.97||state.relayComplete?'disabled':''} onclick="Exo.relayTransmit()">${state.relayComplete?'呼叫已送达':'呼叫 K–09 · E'}</button><small>${batteryPresent()?'电池将留在这里，给后来的旅人指路。':'临时供电会在你收起控制台后断开。'}</small>`;
 }
 function updateSignal(){if(!relayPanel?.isConnected)return;const find=id=>relayPanel.querySelector('#'+id),input=find('relay-bearing');if(input)input.value=state.relayYaw;find('relay-angle').textContent=Math.round(state.relayYaw)+'°';find('relay-signal-bar').style.width=(relayPowered()?signal()*100:0)+'%';find('relay-signal-text').textContent=!relayPowered()?'未通电':signal()>.97?'K–09 载波稳定，可以呼叫。':signal()>.7?'听见载波了，再慢慢调整。':'只有杂音。维修间在山脊的北偏西方向。';find('relay-transmit').disabled=!relayPowered()||signal()<.97||state.relayComplete;}
 function turn(degrees){if(!Number.isFinite(degrees))return;state.relayYaw=((degrees%360)+360)%360;save();drawRelay();}
 function power(battery=false){temporaryPower=!battery;if(!batteryReader){state.relayPower=true;if(battery)state.relayBattery=true;save();}drawRelay();}
 function transmit(){if(!relayPowered()||signal()<.97||state.relayComplete)return false;state.relayComplete=true;retireHint('south');retireHint('arrival');say('linked');drawRelay();return true;}
 function closeRelay(){relayPanel?.remove();relayPanel=null;temporaryPower=false;if(!batteryReader&&!state.relayBattery){state.relayPower=false;save();}}
 return {relay,bearing,scene,remember,replay,advance,archiveScene,
   get transcript(){return transcript.map(copy);},
   get current(){return speaking()?{...copy(caption),scene:caption.scene,source:caption.source}:null;},
   bindBattery(fn){batteryReader=fn;},say,cue,clear,update,objective,openRelay,closeRelay,drawRelay,turn,power,transmit,signal,get speaking(){return speaking();},get panelOpen(){return !!relayPanel?.isConnected;},get state(){return {...state,relayBattery:batteryPresent(),relayPower:relayPowered(),heard:[...state.heard]};}};
})();
if(typeof module!=='undefined')module.exports=ExoFieldStory;
