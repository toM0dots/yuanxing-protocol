/* The exchange runs from a real clock. Every visible stroke corresponds to
   a knock that happened, even if audio is muted or the frame rate drops. */
const ExoOpening=(()=>{
  const KEY='exo-opening-v1';
  const stages=['power','listen','knock','reply','release','escape','done'];
  const icons={
    power:'M12 2v10M7.5 5.5a8.7 8.7 0 1 0 9 0',
    knock:'M3 4v16M8 5v14M13 12h8M16 8l-4 4 4 4',
    release:'M5 3v8a7 7 0 0 0 14 0V3M12 18v4M8 8h8M12 8v6M9 11l3 3 3-3'
  };
  const icon=key=>'<svg width="24" height="24" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>';

  // Preserve the first stroke at rest. Only a newly arrived stroke flashes.
  function trace(count,current,local,reply=false){
    const shape=local?'M0 16h5l2-5 2 12 2-20 3 26 2-19 3 9 3-5 3 3 5-1h6':
      'M0 16h4l2 2 3-6 2 9 3-16 2 21 2-16 3 10 3-6 3 3 5-1h4';
    let strokes='';
    for(let i=0;i<count;i++){
      const live=current===i+1;
      const position=reply?2+i*63:12+i*42;
      strokes+='<path class="rx-stroke'+(live?' rx-fresh':'')+'" d="'+shape+'" transform="translate('+position+' 0)"/>';
    }
    const label=local?'舱壁':'短波';
    return '<div class="rx-line '+(local?'rx-local':'rx-remote')+'" data-count="'+count+'" role="img" aria-label="'+label+'敲击 '+count+' 次">'+
      '<span>'+label+'</span><svg viewBox="0 0 103 32" aria-hidden="true" fill="none" stroke="currentColor">'+
      '<path class="rx-zero" d="M0 16h103M4 11v10M99 11v10"/>'+strokes+'</svg></div>';
  }
  function glass(ready){
    return '<div class="opening-glass" aria-hidden="true"><i></i><i></i>'+
      '<svg class="rx-fracture" viewBox="0 0 340 254" fill="none" stroke="currentColor">'+
      '<path d="M55 0l12 39 51 62 19 29 52 19 33 31 89 22M117 99l-2-31-13-26 6-42M118 101l36-4 29-26 49-24 19-47M155 97l36 4 35-11 86 14M116 101l-55 10-23-7L0 115M118 101l-7 34-38 47-16 51"/>'+
      '<path d="M114 80l12 6 29 11-18 33-21-13-20-14 1-26 17 3M89 162l3 18-12 25M99 103l-11-17-38-13M66 39l-6-18-6-5M220 180l-29 2-23-19-33-6-24-22" opacity=".55"/></svg>'+
      '<b>EV–04 <em></em> 陆寻</b><span class="opening-signal">'+(ready?'舰队主频失联':'舰队主频失联 · 视野恢复中')+'</span></div>'+
      '<div class="opening-breath" aria-hidden="true"></div>';
  }
  function create({storage,completed=false,clock=()=>performance.now(),onKnock=()=>{}}={}){
    let stage=completed?'done':'power',knocks=0,replay=false,running=false,ready=false;
    let root=null,shown='',origin=null,phaseAt=0,sounded=0,lastKnock=-Infinity,moved=false,skipping=false;
    if(!completed)try{
      const saved=JSON.parse(storage?.getItem(KEY)||'null');
      if(stages.includes(saved?.stage)){
        stage=saved.stage;
        // A pending answer can contain only its first tap. A complete pair
        // must survive subsequent writes at reply, hatch release and exit.
        const max=stage==='power'||stage==='listen'?0:stage==='knock'?1:2;
        knocks=Math.min(max,Math.max(0,saved.knocks|0));
      }
    }catch{}
    function save(){
      if(!replay)try{storage?.setItem(KEY,JSON.stringify({stage,knocks}));}catch{}
    }
    function phase(next){stage=next;phaseAt=clock();sounded=0;save();}
    function tap(remote){try{onKnock(remote);}catch{}}
    function cue(beat){
      try{if(typeof ExoAmbience!=='undefined')ExoAmbience.cockpit?.(beat);}catch{}
    }
    function start(point,asReplay=false){
      running=true;replay=asReplay;origin={x:point.x,y:point.y};
      if(asReplay){stage='power';knocks=0;}
      phaseAt=clock();sounded=0;lastKnock=-Infinity;ready=false;shown='';moved=false;skipping=false;
      return stage!=='done';
    }
    function act(){
      if(!running||skipping)return null;
      if(stage==='power'){phase('listen');cue('power');return 'power';}
      if(stage==='knock'&&clock()-lastKnock>=220){
        lastKnock=clock();knocks++;tap(false);
        if(knocks===2)phase('reply');else save();
        return 'knock';
      }
      if(stage==='release'&&ready){phase('escape');cue('hatch');return 'release';}
      return null;
    }
    // Only replays own a saved camera/position snapshot. Returning true from
    // update lets the normal completion path restore it at a safe frame.
    function skipReplay(){
      if(!replay||!running||stage==='done'||skipping)return false;
      skipping=true;
      return true;
    }
    function update(unit,isReady){
      ready=!!isReady;if(!running||stage==='done')return false;
      if(skipping){if(!ready)return false;phase('done');return true;}
      if(stage==='listen'||stage==='reply'){
        if(typeof document!=='undefined'&&(document.hidden||document.getElementById?.('modal')?.open))return false;
        const elapsed=clock()-phaseAt;
        // The recording in the valley identifies the extra half-beat:
        // 550 → 930 ms on first contact, 360 → 930 ms on the answer.
        // A stall still leaves at least 380 ms between distinct knocks.
        const first=stage==='listen'?550:360;
        if(sounded===0&&elapsed>=first){tap(true);sounded=1;phaseAt=clock()-Math.min(550,elapsed);}
        else if(sounded===1&&elapsed>=930){tap(true);sounded=2;phaseAt=clock()-930;}
        else if(sounded===2&&elapsed>=1500)phase(stage==='listen'?'knock':'release');
      }
      if(stage==='escape'&&ready&&origin){
        const distance=Math.hypot(unit.x-origin.x,unit.y-origin.y);
        if(distance>18)moved=true;
        if(distance>=235&&!unit.flight){phase('done');return true;}
      }
      return false;
    }
    function mount(parent){
      if(root?.isConnected&&root.parentNode===parent)return;
      root=document.createElement('section');root.id='exo-opening';
      root.setAttribute('aria-label','迫降驾驶舱 · 驾驶员陆寻');
      root.addEventListener('click',event=>{
        if(event.target.closest?.('[data-opening-skip]')&&skipReplay())draw(parent);
      });
      parent.appendChild(root);shown='';
    }
    function draw(parent){
      if(!running||stage==='done'){
        root?.remove();root=null;parent?.classList.remove('in-opening','opening-locked');return;
      }
      if(!parent)return;
      mount(parent);
      parent.classList.add('in-opening');parent.classList.toggle('opening-locked',stage!=='escape');
      const key=[stage,ready,knocks,sounded,moved,skipping,replay].join('|');
      if(key===shown)return;
      shown=key;root.dataset.stage=stage;
      root.classList.toggle('is-ready',ready);root.classList.toggle('is-moving',moved);
      const skip=replay?'<button type="button" class="rx-skip" data-opening-skip>结束回放</button>':'';
      if(skipping){
        root.innerHTML='<section class="opening-console opening-compact"><p role="status">正在返回原来的位置…</p></section>';
        return;
      }
      if(stage==='escape'&&moved){
        root.innerHTML=skip+'<section class="opening-console opening-compact"><p role="status">沿青灯前进　·　按住 W 或上推摇杆</p></section>';
        return;
      }
      const listening=stage==='listen',waiting=listening||stage==='reply',locked=stage==='release'&&!ready;
      const heard=sounded===0?'短波里只有沙沙声。':sounded===1?'咚。':listening?'咚。　咚。':'咚。……咚。';
      const lines={
        power:['迫降谷　/　陆寻','沈队，听得见吗？','舱盖卡住了。短波机……连灯都不亮。','接通备用电源'],
        listen:['接收　/　未知呼号','短波里有动静',heard],
        knock:['发信　/　陆寻','我在这儿。',knocks?'一下。再敲一下。':'敲两下舱壁，让对方知道你还活着。',knocks?'再敲一下':'敲击舱壁'],
        reply:['接收　/　未知呼号','听见了吗？',sounded?heard:'两下都发出去了。'],
        release:['定位　/　谷口','有人在回我。','AEGIS 说是回声。可第二下慢了半拍。',ready?'扳下紧急释放杆':'液压泵正在恢复压力…'],
        escape:['EV–04　/　手动驾驶','舱盖已打开','沿青灯走出残骸。短波别关。']
      };
      const [channel,title,line,action]=lines[stage];
      const signals=stage==='power'||stage==='escape'?'':'<div class="rx-pair">'+
        trace(waiting?sounded:2,waiting?sounded:0,false,stage==='reply'||stage==='release')+
        trace(knocks,stage==='knock'?knocks:stage==='reply'&&sounded===0?2:0,true)+'</div>';
      let control='',hint='';
      if(stage==='escape'){
        control='<div class="opening-move">按住 <kbd>W</kbd> 前进　或上推左侧摇杆</div>';
        hint='拖动画面环顾四周　·　按 G 切换视角';
      }else if(waiting){
        control='<div class="rx-receive"><span></span>'+(sounded?'短波收到 '+sounded+' 声':'正在接收…')+'</div>';
      }else{
        control='<button type="button" class="opening-switch" aria-keyshortcuts="E" '+(locked?'disabled':'')+
          ' onclick="Exo.openingAct()">'+icon(stage)+'<span>'+action+'</span>'+(locked?'':'<kbd>E</kbd>')+'</button>';
        hint=locked?'恢复视野后才能开舱。':stage==='knock'?'每按一次 E 或点击一次，就敲一下。':'点击上方开关，或按 E。';
      }
      root.innerHTML=glass(ready)+skip+'<section class="opening-console">'+
        '<span class="opening-overline">'+channel+'</span><h1>'+title+'</h1>'+
        '<p role="status" aria-live="polite" aria-atomic="true">'+line+'</p>'+
        signals+control+'<small>'+hint+'</small></section>';
    }
    function finish(){stage='done';save();}
    function suspend(){
      running=false;root?.remove?.();root=null;shown='';skipping=false;
      if(replay){stage='done';replay=false;}
    }
    return {start,act,update,draw,finish,suspend,skipReplay,
      get active(){return running&&stage!=='done';},
      get locked(){return running&&!['escape','done'].includes(stage);},
      get stage(){return stage;},get replay(){return replay;}};
  }
  function exitView(unit,target,elevation){
    const dx=target.x-unit.x,dy=target.y-unit.y,d=Math.max(1,Math.hypot(dx,dy)-17);
    const drop=elevation(unit.x,unit.y)+108-(elevation(target.x,target.y)+55);
    return {yaw:-Math.atan2(dx,-dy),pitch:Math.max(.12,Math.min(1.05,.35+Math.atan2(drop,d)))};
  }
  return {create,exitView};
})();
if(typeof module!=='undefined')module.exports=ExoOpening;
