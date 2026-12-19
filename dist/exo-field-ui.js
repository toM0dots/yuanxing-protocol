/* ECHO–9 field instruments. All controls use the existing expedition actions. */
const ExoFieldUI=(()=>{
  const paths={
    star:'M12 1 14.6 9.4 23 12 14.6 14.6 12 23 9.4 14.6 1 12 9.4 9.4Z M12 7V17M7 12H17',
    compass:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 1v3M12 20v3M1 12h3M20 12h3M16.5 7.5l-6.2 2.8-2.8 6.2 6.2-2.8zM10.3 10.3l3.4 3.4',
    map:'M2 5l6-2 8 2 6-2v16l-6 2-8-2-6 2zM8 3v16M16 5v16',
    diary:'M11.8 6C9.2 3.7 6 3.3 2 4v15c3.1-.7 7-.3 9.8 1.6C14.6 18.7 18 18 22 19V4c-4-.7-7.6-.2-10.2 2Zm0 0v14.4M5 8h2l2 1m-4 3h2l2 1M17 4v7l1.4-1.3 1.4 1.3V4',
    lab:'M8 2h8m-6 0v7L4 18a2.5 2.5 0 0 0 2.2 4h11.6a2.5 2.5 0 0 0 2.2-4l-6-9V2M8 13c4-2 5 2 9 0M11 17h.1M15 19h.1',
    replay:'M3 10a9 9 0 1 1 1.4 7M3 4v6h6M10 8l6 4-6 4Z',
    gear:'M10 2h4l.7 2.6 2 .9 2.4-1.2 2.5 3.6-1.8 2 .2 2.5 2.2 1.6-1.6 4-2.8-.3-1.8 1.5-.3 2.6H10l-.7-2.5-2-.9L5 19.6 2.4 16l1.8-2-.2-2.5L1.8 10l1.6-4 2.8.3L8 4.8z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    quest:'M5 4h13a2 2 0 0 1 2 2v11l-3 4H5l2-4V6a2 2 0 0 0-4 0v3h4M7 17h13M13.5 7.5l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z',
    mech:'M4 10 2 5l5 2 5-4 5 4 5-2-2 5v6l-4 2-1 3H9l-1-3-4-2zM4 10l8 3 8-3M8 11l1 4 3 1 3-1 1-4M12 3v5',
    pause:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 8v8m6-8v8',
    view:'M2 12C5 6.3 8.8 5 12 5s7 1.3 10 7c-3 5.7-6.8 7-10 7s-7-1.3-10-7ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
    center:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5m9-8 1.5 3.5L17 12l-3.5 1.5L12 17l-1.5-3.5L7 12l3.5-1.5z',
    pack:'M4 9a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v10l-2 2H6l-2-2zM4 10h16m-11 0v3h6v-3m-7 6h8M9 3V1h6v2',
    wind:'M1 10h14a3.5 3.5 0 1 0-3.5-3.5M4 14h15a3 3 0 1 0-3-3M2 18h9a2.5 2.5 0 1 1-2.5 2.5',
    pulse:'M18 4a10 10 0 1 1-12 0M12 1l2.2 8.8L20 12l-5.8 2.2L12 20l-2.2-5.8L4 12l5.8-2.2Z',
    shield:'M12 2 3.5 5.5V11c0 4.8 3.8 8.2 8.5 11 4.7-2.8 8.5-6.2 8.5-11V5.5Z M12 6v11m-4-6 4 3 4-3',
    energy:'M14 1 4 14h7l-1 9 10-14h-7z',
    cell:'M6 5h12v16H6zM10 2h4m-2 7-2 4h4l-2 4',
    next:'M3 12h17m-7-7 7 7-7 7',
    more:'M5 11h.1v2H5z M12 11h.1v2H12z M19 11h.1v2H19z',
    fold:'M6 9l6 6 6-6'
  };
  const glyph=id=>`<svg aria-hidden="true" class="field-icon i-${id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[id]}"/></svg>`;
  const sigil=`<svg class="field-sigil" viewBox="0 0 80 80" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="40" cy="40" r="24" stroke-width="1.8" stroke-dasharray="30 8" transform="rotate(-12 40 40)"/>
    <path d="M40 1 45 34 56 40 45 46 40 79 35 46 24 40 35 34Z" fill="currentColor" stroke="none"/>
    <ellipse cx="40" cy="40" rx="40" ry="8" transform="rotate(-28 40 40)" stroke-width="1.8"/>
    <circle cx="66" cy="19" r="3" fill="currentColor"/><circle cx="13" cy="60" r="2" fill="currentColor"/>
  </svg>`;
  function shortcut(icon,name,action,key='',extra=''){
    return `<button class="field-shortcut" aria-label="${name}" data-hint="${name}${key?' · '+key:''}" onclick="${action}" ${extra}>${glyph(icon)}${key?'<kbd>'+key+'</kbd>':''}</button>`;
  }
  const titleNav=[
    ['lab','沿途工具',"Exo.hub('training')"],['diary','随身日记',"Exo.hub('archive')"],
    ['replay','重温迫降','Exo.replayOpening()'],['gear','设置',"Exo.hub('settings')"]
  ];
  function title({hasSortie,state,objective,campaign},esc) {
    const resume=hasSortie||campaign?.started;
    const depot=typeof window!=='undefined'&&window.ExoSystemsPlaytest;
    const dust=Array.from({length:26},(_,i)=>`<i style="left:${(i*37+11)%98}%;top:${(i*17+38)%65+34}%;animation-delay:-${(i*7.9)%15}s;animation-duration:${9+i%8}s"></i>`).join('');
    return `<section class="valley-title" aria-labelledby="valley-name">
      <div class="valley-dust" aria-hidden="true">${dust}</div>
      <nav aria-label="标题菜单" class="valley-nav">${(depot?titleNav.slice(-1):titleNav).map(([icon,name,action])=>`<button onclick="${action}">${glyph(icon)}<span>${name}</span></button>`).join('')}</nav>
      <div class="valley-main">
        <div class="valley-wordmark">${sigil}<span>ECHO<b>–</b>9</span><i></i></div>
        <h1 id="valley-name">远星协议</h1>
        <p class="valley-lead">${depot?'老林把钥匙和卷索留给了你。<br>带上电池，看看这座旧库房还能怎样运转。':resume?esc(objective.title):'我敲了两下舱壁。<br>雾里，有人多等了半拍才敲回来。'}</p>
        <div class="valley-options">
          <button class="valley-start" onclick="Exo.resume()">${glyph('star')}<span>${depot?'进入备件库':resume?'继续冒险':'开始冒险'}</span>${glyph('next')}</button>
          ${depot?'<a href="./">回到故事旅程 ↗</a>':`<button class="valley-roam" onclick="Exo.valleyVisit()">${glyph('compass')}<span>自由探索<small>再等一声</small></span></button>`}
        </div>
        ${depot?'<p class="valley-save">从 EP09 之后开始，试玩进度单独保存。</p>':resume?`<button class="valley-save" onclick="Exo.hub('journey')">${glyph('quest')}驾驶员 Lv.${state.rank}　·　查看当前任务 ${glyph('next')}</button>`:''}
      </div>
      <footer class="valley-footer"><span>${glyph('star')}${depot?'备件库试玩':'第一幕　回声之下'}</span><span>EV–04　/　游隼</span></footer>
    </section>`;
  }
  function menu(task,label){
    return `<header class="field-menu">
      <nav aria-label="游戏菜单">
        <button class="field-shortcut" id="exo-first" onclick="${task}">${glyph('quest')}<span id="field-task-name">${label}</span></button>
        ${shortcut('diary','随身日记',"Exo.hub('archive')")}
        ${shortcut('mech','我的机甲',"Exo.hub('mech')")}
        ${shortcut('gear','设置',"Exo.hub('settings')")}
        ${shortcut('pause','暂停并打开菜单','Exo.menu()','Esc','id="field-pause"')}
      </nav>
    </header>`;
  }
  function radar(special){
    return `<div class="field-chart ${special?'is-local':''}">
      <button class="chart-map" aria-label="打开地图 M" onclick="Exo.travel()">
        <canvas id="exo-mini" width="${special?150:320}" height="${special?100:320}" aria-hidden="true"></canvas>
        ${special?'':'<span class="chart-north">N</span><span class="chart-rim"></span>'}<kbd>M</kbd>
      </button>
      <span id="hud-location">ECHO–9</span>
      ${special?'':`<button class="chart-zoom" aria-label="缩小小地图" aria-pressed="false" onclick="ExoFieldUI.zoom(this)"><span></span></button>`}
    </div>`;
  }
  function meters(){
    return `<div class="field-status">
      <button class="field-health" onclick="Exo.hub('mech')" aria-label="查看机甲与升级">
        <span class="field-identity">${glyph('mech')}EV–04</span>
        <span class="field-bars">
          <span class="field-stat">${glyph('shield')}<span>装甲</span><i><em id="field-armor-bar"></em></i><b id="exo-hp">100</b></span>
          <span class="field-stat">${glyph('energy')}<span>能量</span><i><em id="exo-energy-bar"></em></i><b id="exo-energy">100</b></span>
        </span>
      </button>
      <div class="field-cargo">
        <span id="exo-hand" hidden></span>
        <span id="exo-cells" hidden>${glyph('cell')}<b id="exo-cells-n">0</b><small id="exo-cells-max">/4</small></span>
        <span class="field-resource">晶核 <b id="exo-cores-n">0</b></span>
        <span class="field-resource">合金 <b id="exo-alloy-n">0</b></span>
      </div>
    </div>`;
  }
  function view(first) {
    const el=document.getElementById('hud-view-toggle');
    if(!el)return;
    const next=(first?'第三人称':'第一人称')+' · G';
    el.dataset.hint=next;
    el.setAttribute('aria-label','切换到'+next);
    el.setAttribute('aria-pressed',String(!!first));
  }
  function zoom(button){
    const wide=button.getAttribute('aria-pressed')!=='true';
    button.setAttribute('aria-pressed',String(wide));
    button.setAttribute('aria-label',wide?'放大小地图':'缩小小地图');
    const map=document.getElementById('exo-mini');
    map.dataset.wide=wide?'yes':'no';
    map.focus?.({preventScroll:true});
  }
  return {glyph,sigil,shortcut,title,menu,radar,meters,view,zoom};
})();
