/* Same terrain as the mini-map. Map pins select a route for inspection.
   Only the explicit follow button can change the current destination. */
const ExoStoryMap=(()=>{
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function choose(el,key){
  const area=el.closest('.story-field-map');
  for(const button of area.querySelectorAll('[data-trail]')){
   button.setAttribute('aria-pressed',String(button.dataset.trail===key));
  }
  for(const item of area.querySelectorAll('[data-route-detail]'))item.hidden=item.dataset.routeDetail!==key;
  for(const line of area.querySelectorAll('[data-route-line]'))line.classList.toggle('selected',line.dataset.routeLine===key);
 }
 function panel(u,campaign){
  if(typeof ExoStoryRoute==='undefined')return '';
  const S=ExoStoryRoute,o=campaign?.objective();
  if(!o)return '';
  const sx=x=>(x-1430)/5330*700,sy=y=>(y-4910)/5630*680;
  const pct=(p)=>`left:${sx(p.x)/7}%;top:${sy(p.y)/6.8}%`;
  const path=ps=>ps.map(p=>sx(p.x).toFixed(1)+','+sy(p.y).toFixed(1)).join(' ');
  const active=o.id==='crash'?0:o.id==='route'?1:o.id==='lamps'?2:['mother','captain'].includes(o.id)?3:o.id==='refuge'||o.id==='stabilizer'&&!o.point?.hoist?4:['model','defense'].includes(o.id)?5:o.id==='stabilizer'?6:o.id.startsWith('depot')?7:8;
  const mapped=typeof ExoSurvey!=='undefined'&&ExoSurvey.known(8),knownStop=i=>mapped||i<=active;
  const onMap=u.x>=1430&&u.x<=6760&&u.y>=4910&&u.y<=10540;
  const nav=ExoWorld.navigation(u);
  const selected=S.detours.find(d=>d.id===nav?.target?.id)?.id||'main';
  const choices=[{id:'main',name:'青灯主路'},...S.detours];
  const tab=(p,pin=false)=>`<button class="${pin?'trail-pin':'trail-choice'}" data-trail="${p.id}"
    aria-pressed="${selected===p.id}" aria-label="${p.name}" onclick="ExoStoryMap.choose(this,'${p.id}')"
    ${pin?'style="'+pct(p)+'"':''}>${pin?'<i></i>':p.name}</button>`;
  const route=nav?.target?.story&&nav.ahead?nav.ahead:o.point?S.route(u,o.point):[u];
  const detail=p=>{
   const main=p.id==='main',leg=main?route:S.route(u,p);
   const meters=leg&&Math.round(leg.reduce((sum,b,i)=>i?sum+Math.hypot(b.x-leg[i-1].x,b.y-leg[i-1].y):0,0)/18);
   const unavailable=!main&&(o.id==='crash'||!leg);
   const copy=main?o.instruction:unavailable?(o.id==='crash'?'先离开驾驶舱，再沿路探索。':'回到青灯主路附近，再选择这条支路。'):`绕行约 ${p.seconds} 秒，沿途可查看${p.object}，再接回${p.returnTo}。`;
   return `<div class="route-detail" data-route-detail="${p.id}" ${p.id===selected?'':'hidden'}>
     <h4>${esc(main?o.title:p.name)}${meters>0&&!unavailable?`<span>${meters} m</span>`:''}</h4>
     <p>${esc(copy)}</p>
     <button class="primary" ${unavailable?'disabled':''} onclick="${main?'Exo.trackCampaign()':`Exo.navigateDetour('${p.id}')`}">${main?esc(o.label):'沿支路导航'}</button>
    </div>`;
  };
  return `<section class="story-field-map">
    <div class="trail-atlas">
      <div class="trail-plot">
        <svg viewBox="0 0 700 680" role="img" aria-label="从迫降谷经青灯林道到维修间的实测地形与三条支路">
          <image href="assets/ui/field-relief.png" x="${sx(0)}" y="${sy(0)}" width="${sx(20000)-sx(0)}" height="${sy(13330)-sy(0)}" preserveAspectRatio="none" opacity=".76"/>
          ${S.paths.map(p=>`<polyline class="trail-base" points="${path(p.points)}"/><polyline class="${p.kind==='side'?'branch':'road'}" opacity=".44" points="${path(p.points)}"/>`).join('')}
          ${choices.map(p=>{const leg=p.id==='main'?route:S.route(u,p);return leg?.length>1?`<polyline data-route-line="${p.id}" class="${p.id==='main'?'road':'branch'} ${p.id===selected?'selected':''}" points="${path(leg)}"/>`:''}).join('')}
          ${S.stops.map((p,i)=>`<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="10" fill="#133450" stroke="#fff6d4" stroke-width="4"/>`).join('')}
          ${[[0,25,10],[1,33,28],[2,25,-8],[3,0,-26],[4,27,6],[5,-112,53],[active===6?6:7,-92,-34],[8,16,14]].map(([i,dx,dy])=>knownStop(i)?`<text x="${sx(S.stops[i].x)+dx}" y="${sy(S.stops[i].y)+dy}">${S.stops[i].name}</text>`:'').join('')}
          ${o.point?`<circle cx="${sx(o.point.x)}" cy="${sy(o.point.y)}" r="22" stroke="#ffdf88" stroke-width="5" fill="none" stroke-dasharray="6 4"/>`:''}
        </svg>
        ${S.detours.map(p=>tab(p,true)).join('')}
        ${onMap?`<span class="trail-you" title="当前位置" style="${pct(u)}"></span>`:''}
        <span class="trail-pole">N</span>
      </div>
      <section class="trail-legend">
        <span class="campaign-kicker">K–09</span>
        <h3>青灯路线图</h3>
        <p>${mapped?'信标已复测这一带。':'铅笔线是旧行路记录。'}${onMap?'白点是你的位置，亮线只指向当前目的地。':'你在图外，可展开远方的旧图查看位置。'}</p>
        <div class="trail-choices">${choices.map(p=>tab(p)).join('')}</div>
        <div aria-live="polite">${choices.map(detail).join('')}</div>
      </section>
    </div>
    <details><summary>沿途站点</summary><ol class="story-route-order">${S.stops.map((p,i)=>`<li class="${i===active?'is-current':''}"><span>${i+1}</span><div><strong>${knownStop(i)?p.name:'前方 · 旧图待核实'}</strong><small>${knownStop(i)?p.note:'沿当前青灯继续，走到后再补记。'}</small></div></li>`).join('')}</ol></details>
  </section>`;
 }
 return {panel,choose};
})();
if(typeof module!=='undefined')module.exports=ExoStoryMap;
