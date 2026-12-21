/* The first roadblock uses the timing of the pod's returning knocks.
   The range selects the end of a captured recording, not a reaction timer. */
const ExoCrossing=(()=>{
  const FIRST=360,SECOND=930,DEFAULT=800,END=1200;
  const $=id=>document.getElementById(id);
  let cutoff=DEFAULT;
  const active=()=>!!($('modal')?.open&&$('beacon-receiver'));
  const seconds=t=>(t/1000).toFixed(2);
  const heard=()=>cutoff>=SECOND;
  const knock=remote=>{try{ExoAmbience.knock(remote);}catch{}};

  // The grid, the trim control and both peaks share one time axis.
  function stroke(ms){
    const t=ms/3;
    let path='';
    for(let x=-4;x<46;x++){
      const pulse=x<0?0:Math.exp(-x/10)*Math.sin((x+1)*1.67);
      const y=50-40*pulse;
      path+=(x===-4?'M':'L')+(t+x)+' '+y.toFixed(1);
    }
    return path;
  }
  function plot(){
    let noise='M0 50';
    for(let x=1;x<=400;x++)noise+='L'+x+' '+(50+Math.sin(x*173)*Math.cos(x*.062)*3).toFixed(1);
    return `<div class="bc-chart">
      <svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true" fill="none">
        <defs><pattern id="bc-grid" width="33.333" height="25" patternUnits="userSpaceOnUse">
          <path stroke="#59959e" stroke-opacity=".35" d="M33.333 0H0V25"/></pattern></defs>
        <rect width="400" height="100" fill="url(#bc-grid)"/>
        <rect id="bc-window" y="0" x="0" height="100" width="266.67" fill="#74f2ed" fill-opacity=".08"/>
        <path d="${noise}" stroke="#8ed2d4" stroke-width="1.2" opacity=".63"/>
        <path d="${stroke(FIRST)}" stroke="#ffcd88" stroke-width="2"/>
        <path id="bc-echo" d="${stroke(SECOND)}" stroke="#81fff3" stroke-width="2" opacity=".12"/>
        <path d="M266.67 0V100" stroke="#ffe4ae" stroke-dasharray="3 4" opacity=".56"/>
        <path id="bc-cursor" d="M0 0V100" transform="translate(266.67)" stroke="#b6fffb" stroke-width="2"/>
      </svg>
      <div class="bc-times" aria-hidden="true"><span>0</span><span>0.40</span><span>0.80</span><span>1.20 s</span></div>
    </div>`;
  }
  function open(){
    cutoff=DEFAULT;
    modal('断路警戒灯',`<section id="beacon-receiver">
      <header><span><i></i> K–09　/　断路警戒灯</span><button type="button" aria-label="暂时离开警戒灯" onclick="closeModal()">×</button></header>
      <h2 id="bc-heading">刚才只有一声吗？</h2>
      <p id="bc-line" aria-live="polite"></p>
      <div class="bc-meter"><span>截听时长</span><output id="bc-duration" for="bc-slider"></output></div>
      ${plot()}
      <input id="bc-slider" aria-label="截听时长" type="range" min="400" max="${END}" step="10" value="${DEFAULT}" oninput="Exo.beaconTune(this.valueAsNumber)">
      <div class="bc-status"><span id="bc-count"></span><span id="bc-help"></span></div>
      <footer><button type="button" id="bc-skip" onclick="Exo.beaconSend()">记下一声，先绕行</button>
        <button type="button" id="bc-act" autofocus onclick="ExoCrossing.step()"></button>
      </footer>
    </section>`);
    tune(DEFAULT);$('modal').scrollTop=0;$('bc-act').focus({preventScroll:true});
    knock(true);
  }
  function tune(ms){
    if(!active()||!Number.isFinite(ms))return false;
    const before=heard();
    cutoff=Math.max(400,Math.min(END,Math.round(ms/10)*10));
    const found=heard(),time=seconds(cutoff);
    $('bc-slider').value=cutoff;
    $('bc-slider').setAttribute('aria-valuetext',time+' 秒，'+(found?'两声':'一声'));
    $('bc-duration').textContent=time+' s';
    $('bc-cursor').setAttribute('transform','translate('+cutoff/3+')');
    $('bc-window').setAttribute('width',cutoff/3);
    $('bc-echo').setAttribute('opacity',found?1:.12);
    $('bc-heading').textContent=found?'第二声，来自断口对面。':'刚才只有一声吗？';
    $('bc-line').textContent=found?'周师傅　“别走中间！东边的灯是我架的。听见了，敲两下。”':'AEGIS　“只录到一下。像是金属碰撞。要结束收听吗？”';
    $('bc-count').textContent=found?'两声　0.36 s · 0.93 s':'一声　0.36 s';
    $('bc-help').textContent=found?'间隔 0.57 秒':'向右拖，听听后半段';
    $('bc-skip').hidden=found;
    const button=$('bc-act'),copy=found?'敲两下，回应他':'再听一会儿';
    if(button.dataset.copy!==copy){
      button.dataset.copy=copy;button.innerHTML='<kbd>E</kbd>'+copy;
    }
    if(found&&!before)knock(true);
    return true;
  }
  function confirm(choice){
    ExoFieldStory.clear('campaign',true);
    if(choice==='reply'){
      knock(false);
      setTimeout(()=>{if(!document.hidden&&$('exo-field')&&!$('modal')?.open)knock(false);},380);
      ExoFieldStory.cue('周师傅','听见了。跟着东边的青灯绕，到门口见。',{essential:true});
    }else{
      ExoFieldStory.cue('陆寻','只收到一声。先往东绕，等过了断口再听。',{essential:true});
    }
  }
  function entry(choice){
    if(!['single','reply'].includes(choice))return '';
    const reply=choice==='reply';
    return `<details class="bc-note"><summary>断路警戒灯　·　${reply?'周师傅的两声回应':'留在录音里的那一声'}</summary>
      <p>${reply?'AEGIS 在 0.80 秒停止收听。多听了 0.13 秒，我听见周师傅敲的第二下。他说东边的灯是他架的。我也敲了两下。':'我记下第一声，先往东绕。录音停在半截，我不知道对面还有没有人。'}</p>
    </details>`;
  }
  function step(){if(active())return heard()?Exo.beaconSend():tune(END);}
  function key(e){
    if(!active()||e.altKey||e.ctrlKey||e.metaKey||e.key?.toLowerCase()!=='e')return false;
    e.preventDefault();if(!e.repeat)step();return true;
  }
  return {open,tune,step,entry,key,confirm,get active(){return active();},get choice(){return heard()?'reply':'single';}};
})();
