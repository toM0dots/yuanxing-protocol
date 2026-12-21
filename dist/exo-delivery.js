/* Playable field memories. Navigation, combat and story saves are authoritative.
   This layer just photographs the action, presents dialogue and recalls evidence. */
const ExoDelivery=(()=>{
 const $=id=>document.getElementById(id);
 const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const portrait=s=>s.includes('陆寻')?'pilot':s.includes('老林')?'lin':s.includes('小鱼')?'fish':s.includes('阿满')?'aman':'';
 const memory={
   mother:{label:'海堤上的合影',stamp:'2174　/　地球 · 夏',alt:'海堤边，七岁的陆寻踩在红色工具箱上，手里举着冰棍。林遥正低头对他笑。',detail:'那年日历只印到十二月。我在背面写下“以后”，画了个圈。'},
   captain:{label:'舱门合上以前',stamp:'2189　/　逃生舱 · 末帧',alt:'隔着逃生舱的玻璃，沈砚望向舱内，抬起一只手。',detail:'我把最后这一帧留了下来。舱门合上时，他的手还没放下。'}
 };
 const crew=(who)=>portrait(who)?`<i aria-hidden="true" class="v-face v-${portrait(who)}"></i>`:'<i class="story-carrier" aria-hidden="true"></i>';
 const card=id=>`<span role="img" aria-label="${memory[id].alt}" class="story-still story-${id}"></span>`;
 const signature=()=>'<span class="story-name" aria-label="点名簿上有了陆寻的名字，下面还有一个空格。"><small>谷口值班簿</small><b>陆 寻</b><i></i></span>';
 const textFor=(id)=>ExoFieldStory.scene(id).map(([who,line])=>`<p><b>${esc(who)}</b>${esc(line)}</p>`).join('');
 function unlocked(campaign,id){return Object.hasOwn(memory,id)&&campaign?.state.done.includes(id);}
 function exhibit(campaign,id){
   if(!unlocked(campaign,id))return false;
   const item=memory[id],photo=id==='mother';
   modal(item.label,`<section class="story-exhibit">
      <div class="story-object">${card(id)}<small>${item.stamp}</small>
      <details><summary>${photo?'翻开照片背后的日历纸':'查看封存备注'}</summary>
        <div>${photo?'<i>以后</i>':''}${item.detail}</div></details></div>
      <div class="story-caption"><div class="v-cap"><i></i>陆寻的侧袋</div>
      <h2>${item.label}</h2>${textFor(id)}
      <div class="story-actions"><button onclick="Exo.storyLog()">翻看沿途记录</button>
      <button onclick="closeModal()">${$('exo-field')?'回到现场':'收起'}　↗</button></div></div>
   </section>`);
   const dialog=$('modal');if(dialog)dialog.scrollTop=0;
   return true;
 }
 function link(campaign){
   const last=ExoFieldStory.transcript.at(-1);
   const label=last?esc(last.speaker)+'　'+esc(last.text):'收到的短波和沿途的对话，会记在这里。';
   return `<button class="story-link" onclick="Exo.storyLog()"><strong>沿途记录　<kbd>N</kbd></strong><small>${label}</small><b>↗</b></button>`;
 }
 function log(campaign,inField){
   const entries=ExoFieldStory.transcript;
   const memories=Object.keys(memory).filter(id=>unlocked(campaign,id));
   const pocket=memories.map(id=>`<button onclick="Exo.storyMemory('${id}')">${card(id)}<span>${memory[id].label}　↗</span></button>`).join('');
   const signed=ExoValley.story.signed;
   const transcript=entries.map(({speaker,text},index)=>`<li><div class="story-icon">${crew(speaker)}</div>
      <div><b>${esc(speaker)}</b><p>${esc(text)}</p></div>
      ${inField?`<button aria-label="重放${esc(speaker)}的这句话" onclick="Exo.recallLine(${index})">重放</button>`:''}</li>`).reverse().join('');
   modal('沿途记录',`<section class="story-log">
      <header><div class="v-cap"><i></i>EV–04　/　驾驶员　陆寻</div>
      <h2>沿途记录</h2><button onclick="closeModal()">${inField?'回到现场':'收起'}　↗</button></header>
      ${pocket||signed?`<div class="story-pocket">${pocket}${signed?`<button onclick="Exo.valleyNotes()">${signature()}<span>给下一个人　↗</span></button>`:''}</div>`:''}
      ${typeof ExoCrossing!=='undefined'?ExoCrossing.entry(campaign?.state.beacon):''}
      <div class="story-hinge"><b>通讯与对话</b><small>最近在前　·　${entries.length} 条</small></div>
      ${transcript?`<ol>${transcript}</ol>`:'<p>还没有收到短波。有人回应时，我会把它记下来。</p>'}
   </section>`);
   const dialog=$('modal');if(dialog)dialog.scrollTop=0;
 }
 let tray=null,holder=null,lastLine=null;
 function decorate(){
   const radio=$('exo-live-radio'),line=ExoFieldStory.current;
   if(!radio||!line){lastLine=null;return;}
   if(radio!==holder){
     tray=document.createElement('div');tray.className='story-channel';
     radio.appendChild(tray);holder=radio;lastLine=null;
   }
   if(lastLine&&lastLine.text===line.text&&lastLine.speaker===line.speaker&&lastLine.scene===line.scene)return;
   lastLine=line;
   const id=line.scene,photo=Object.hasOwn(memory,id);
   const signed=id==='roll'&&ExoValley.story.signed;
   const readout=photo?card(id):signed?signature():crew(line.speaker);
   const label=photo?memory[id].label:signed?'值班簿':'沿途记录';
   radio.dataset.illustrated=photo?'still':signed?'paper':'voice';
   const action=photo?`Exo.storyMemory('${id}')`:signed?'Exo.valleyNotes()':'Exo.storyLog()';
   tray.innerHTML=`<button class="story-tile" aria-label="查看${label}" onclick="${action}">${readout}</button>
     <div class="story-tools"><button onclick="Exo.storyLog()" aria-label="暂停阅读沿途记录，快捷键 N">记录</button>
     <button onclick="Exo.nextLine()" aria-label="结束本句，快捷键回车">下一句 <span aria-hidden="true">›</span></button></div>`;
 }
 // Restore a live memory of the material before giving it a mechanical label.
 const lamps={
   'trail:k09:1':['转运单 · 手写改动','“设备优先”被油污划掉了。底下写着，孩子、伤员、不能自己走的人。'],
   'trail:k09:2':['旧路值守器 · 录音','阿遥，你的红围巾在座位底下。我去给那两盏灯换电池。到了驿站，帮我把水烧上。'],
   'trail:k09:3':['补给箱 · 纸条','灯已经换好。壶也烧过了。我们没能一直等在原地。如果你回来，请继续往有灯的地方走。']
 };
 function readLamp(id){
   if(!Object.hasOwn(lamps,id))return;
   ExoFieldStory.clear(null,true);
   ExoFieldStory.cue(...lamps[id],{essential:true});
   if(id==='trail:k09:2')ExoFieldStory.cue('陆寻','两盏灯都修好了。签完工单，末班车已经走了十九分钟。',{essential:true});
 }
 function scene(id,place){
   if(id==='lamps'){readLamp('trail:k09:1');return;}
   ExoFieldStory.clear(null,true);
   ExoFieldStory.say(id);
   // At the refuge, Lin is the person doing the work, not a second radio call.
   if(id==='refuge'||id==='stabilizer'&&(!place||Math.hypot(place.x-4195,place.y-6480)<400)){
     ExoValleyActors.interact(ExoValley.actors,'lin');
     follow('lin');
   }
 }
 function hazard(combat,u){
   return !!(combat.down||combat.trial||combat.enemies?.some(e=>e.hp>0&&(
     e.action||e.sense?.state==='chase'||e.state==='chase'&&(!u||Math.hypot(e.x-u.x,e.y-u.y)<900))));

 }
 // Choose an insert camera on the player's side of the actor. A separate camera
 // object is vital here: entering a conversation must never write the orbit,
 // aiming direction, zoom or the pilot's first-person comfort preference.
 const pieces={box:[-12,-4,25,.49,105,-.19],shelter:[11,6,40,.19,146,-.32]};
 function shot(v,u,id,aspect=1.6,live=false){
   const anchor=v.points[id],actor=v.actors[id];
   const obj=id==='fish'&&live&&signing?[22,19,28,.30,51,-.82]:pieces[id],animal=id==='nest';
   if(!anchor||(!obj&&!actor))return null;
   const fit=Math.min(1.48,Math.max(1,.77/aspect));
   const x=obj?anchor.x+obj[0]:animal?actor.x*.67+anchor.x*.33:actor.x;
   const y=obj?anchor.y+obj[1]:animal?actor.y*.67+anchor.y*.33:actor.y;
   const bearing=Math.atan2(u.x-x,u.y-y);
   const blocked=id==='fish'&&bearing>.55&&bearing<1.01||id==='aman'&&bearing>=-2.10&&bearing<=-1.78;
   const offset=id==='lin'?-.18:blocked?-.32:.21;
   const yaw=obj?obj[5]:bearing+offset;
   const pitch=obj?obj[3]:animal?.35:.12;
   const distance=fit*(obj?obj[4]:animal?Math.max(92,Math.hypot(actor.x-anchor.x,actor.y-anchor.y)*1.63):id==='lin'?106:84);
   const height=obj?obj[2]:id==='lin'?38:animal?15:40;
   const focal=height-(live?.074:.135)*distance;
   return {x,y,z:ExoWorld.elevation(x,y),yaw,pitch,distance,focusHeight:Math.max(4.5,focal),
    fov:43,firstPerson:false,storyFrame:id,flight:false,lift:0,shoulder:0};
 }
 let held='',until=0,signing=false;
 function follow(id,choice){
   held=id;signing=choice==='sign';until=performance.now()+(choice==='sign'||choice==='knock'||choice==='wait'?2750:2250);
 }
 function stop(){held='';until=0;}
 function pose(now,o,{paused=false,interrupted=false}={}){
   const field=$('exo-field'),v=o.valley;
   if(interrupted||now>until)stop();
   const id=paused?v.dialogue:held;
   if(!id||!window.ExoPremium?.ready||ExoWorld.cave||ExoWorld.interior||o.unit.flight){
     field?.classList.remove('story-framed');return false;
   }
   const c=shot(v,o.unit,id,o.w/o.h,!paused);if(!c)return false;
   const ok=Exo3D.render({...o,c});
   field?.classList.toggle('story-framed',!!ok);
   return !!ok;
 }
 return {portrait,link,log,exhibit,readLamp,scene,hazard,decorate,shot,pose,follow,stop};
})();
