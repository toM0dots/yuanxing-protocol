// Opt-in frame meter. Count completed 3D submissions, never menu ticks.
// Use the game clock so this adds no animation loop, GPU readbacks or uploads.
export function frameSummary(intervals){
 if(!intervals.length)return null;
 const ordered=[...intervals].sort((a,b)=>a-b);
 const elapsed=intervals.reduce((sum,t)=>sum+t,0);
 return {frames:intervals.length,fps:1000*intervals.length/elapsed,p95:ordered[Math.ceil(.95*ordered.length)-1]};
}
export function createFrameMeter(enabled){
 if(!enabled)return null;
 let output,stamp=0,samples=[],last=0,key='';
 function reset(){last=0;samples.length=0;stamp=0;if(output)output.hidden=true;}
 function frame(parent,now,stats){
  const next=stats.width+'×'+stats.height+' '+stats.quality;
  if(!output||output.parentNode!==parent){
   output=document.createElement('div');
   output.id='exo-frame-meter';output.setAttribute('aria-live','off');
   output.style.cssText='position:absolute;z-index:105;left:50%;top:max(3px,env(safe-area-inset-top));transform:translateX(-50%);padding:3px 7px;border-radius:4px;background:#061220d9;color:#dcfaff;white-space:nowrap;font:11px/1.25 ui-monospace,monospace;pointer-events:none';
   parent.append(output);reset();
  }
  if(next!==key||now<=last){key=next;reset();}
  if(last)samples.push(now-last);
  last=now;
  if(samples.length>120)samples.shift();
  if(!samples.length||now-stamp<500)return;
  stamp=now;const {fps,p95}=frameSummary(samples);
  output.textContent=fps.toFixed(1)+' FPS  ·  P95 '+Math.round(p95)+' ms  ·  '+stats.width+'×'+stats.height;
  output.hidden=false;
 }
 return {frame,reset};
}
