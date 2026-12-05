/* Opt-in reports for the two v111 links only. No network requests, account
   identifiers, user agent, raw saves, or recording outside those links. */
const ExoPlaytestReportLib=(()=>{
 const KEY='exo-playtest-report-v111',BUILD='playability111';
 function create({storage,mode,clock=()=>performance.now()}){
  let data;try{data=JSON.parse(storage.getItem(KEY)||'null');}catch{}
  if(data?.version!==1||data?.mode!==mode||!Array.isArray(data.samples)||!data.feedback||!data.actions||!data.milestones||!Number.isFinite(data.elapsedSeconds)||!Number.isFinite(data.activeSeconds))data={version:1,build:BUILD,mode,elapsedSeconds:0,activeSeconds:0,milestones:{},actions:{},samples:[],feedback:{clarity:'',enjoyment:'',lost:'',moment:'',notes:''}};
  const base=data.elapsedSeconds,start=clock();let previous=start,lastSample=-Infinity,lastSave=start;
  const elapsed=()=>Math.round(base+(clock()-start)/1000);
  const mark=name=>{if(data.milestones[name]===undefined)data.milestones[name]=elapsed();};
  function action(name){if(!['interact','battery','tow','brace','fire','move','settings'].includes(name))return;data.actions[name]=Math.min(100000,(data.actions[name]||0)+1);}
  function tick(state,stats,quality,visible=true){const now=clock(),dt=Math.min(6,Math.max(0,(now-previous)/1000));previous=now;if(!visible)return;
   if(state.playing){mark('entered-world');if(!state.paused)data.activeSeconds+=dt;mark('opening:'+state.opening);if(state.batteries>0)mark('battery-on-rack');for(const beat of state.story||[])mark('story:'+beat);if(state.depot)mark('entered-depot');if(state.tow?.train>0)mark('first-tow-record');if(state.tow?.installed)mark('correction-installed');if(state.tow?.test>0)mark('held-out-throw');}
   if(state.playing&&!state.paused&&stats&&now-lastSample>=5000){lastSample=now;data.samples.push({second:elapsed(),quality,fps:stats.fps,width:stats.width,height:stats.height,resolution:stats.resolution,draws:stats.draws,position:state.position});if(data.samples.length>360)data.samples.shift();}
   data.latest={opening:state.opening,story:[...(state.story||[])],batteries:state.batteries,depot:state.depot,tow:state.tow?{train:state.tow.train,test:state.tow.test,before:state.tow.before,after:state.tow.after,installed:state.tow.installed}:null};
   if(now-lastSave>=15000){save();lastSave=now;}
  }
  function feedback(values){for(const k of ['clarity','enjoyment','lost','moment','notes'])if(typeof values[k]==='string')data.feedback[k]=values[k].slice(0,2000);save();}
  function report(){return JSON.parse(JSON.stringify({...data,format:'yuanxing-playtest-report',elapsedSeconds:elapsed(),activeSeconds:Math.round(data.activeSeconds)}));}
  function save(){try{storage.setItem(KEY,JSON.stringify(report()));}catch{}}
  return {action,tick,feedback,report,save,mark};
 }
 return {create,KEY,BUILD};
})();
const ExoPlaytestReport=(()=>{
 if(typeof window==='undefined'||!['firstlook111','depot111'].includes(new URLSearchParams(location.search).get('playtest')))return {panel:()=>''};
 const model=ExoPlaytestReportLib.create({storage:localStorage,mode:window.ExoPlaytestMode});
 const esc=v=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function sample(){if(typeof Exo==='undefined')return;model.tick(Exo.playtestSnapshot(),window.ExoPremium?.stats,ExoGraphics.current.id,!document.hidden);}
 setInterval(sample,1000);
 addEventListener('pagehide',()=>model.save());
 addEventListener('keydown',e=>{if(e.repeat||e.target?.closest?.('input,textarea,select')||document.getElementById('modal')?.open)return;const k=e.key.toLowerCase(),a={e:'interact',z:'battery',x:'tow',r:'brace',f:'fire',w:'move',a:'move',s:'move',d:'move'}[k];if(a)model.action(a);});
 document.addEventListener('click',e=>{const command=e.target?.closest?.('button')?.getAttribute('onclick')||'';if(command.includes("hub('settings')"))model.action('settings');else if(/Exo\.(interact|openingAct)\(/.test(command))model.action('interact');else if(command.includes('batteryAction'))model.action('battery');});
 function panel(){const f=model.report().feedback,scale=(id,label)=>`<label>${label}<select id="exo-report-${id}" onchange="ExoPlaytestReport.remember()"><option value="">还没想好</option>${[1,2,3,4,5].map(n=>`<option value="${n}" ${f[id]===String(n)?'selected':''}>${n}${n===1?' · 很低':n===5?' · 很高':''}</option>`).join('')}</select></label>`;return `<section class="exo-shell-settings"><div><h3>试玩反馈 · ${window.ExoPlaytestMode==='firstlook'?'迫降开场':'备件库'}</h3><p>这条试玩链接把进度单独保存。报告只留在本浏览器，点击下载后由你决定是否分享；不会自动上传。</p><div class="exo-report-form">${scale('clarity','知道下一步该做什么（1–5）')}${scale('enjoyment','还想继续玩（1–5）')}<label>在哪里迷路或卡住？<textarea id="exo-report-lost" maxlength="2000" onchange="ExoPlaytestReport.remember()">${esc(f.lost)}</textarea></label><label>哪个时刻最想继续，或最想退出？<textarea id="exo-report-moment" maxlength="2000" onchange="ExoPlaytestReport.remember()">${esc(f.moment)}</textarea></label><label>其他感受（画质、操控、卡顿等）<textarea id="exo-report-notes" maxlength="2000" onchange="ExoPlaytestReport.remember()">${esc(f.notes)}</textarea></label></div><button class="primary" onclick="ExoPlaytestReport.download()">下载试玩报告</button><p id="exo-report-status" role="status"></p><small>报告包括游玩时长、完成的步骤、按键次数、约略位置和画面流畅度，不含姓名或原始存档。</small></div></section>`;}
 function remember(){const values={};for(const k of ['clarity','enjoyment','lost','moment','notes'])values[k]=document.getElementById('exo-report-'+k)?.value||'';model.feedback(values);}
 function download(){sample();remember();ExoSaveUI.download(model.report(),'yuanxing-playtest-'+window.ExoPlaytestMode+'-'+new Date().toISOString().slice(0,10)+'.json');const status=document.getElementById('exo-report-status');if(status)status.textContent='报告已下载。请把这个 JSON 文件交回组织试玩的人。';}
 return {panel,download,remember};
})();
if(typeof module!=='undefined')module.exports=ExoPlaytestReportLib;
