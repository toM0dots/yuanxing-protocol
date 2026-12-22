/* The remote console intentionally uses the game's own modal pause and audio. */
const ExoEastUI=(()=>{
 const E=ExoEast,seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const cmd=(id,caption,opt={})=>`<button type="button" class="${opt.main?'east-main':''}" onclick="Exo.eastAct('${id}')" ${opt.disabled?'disabled':''} ${opt.pressed===undefined?'':'aria-pressed="'+!!opt.pressed+'"'}>${caption}</button>`;
 const pair=(k,v)=>`<div class="east-meter"><span>${k}</span><b>${v}</b></div>`;
 let s,cam,paper,cb,practice,notice,frame,axis,cell,score,rover,trial,bits,reply,confirmReset,volatile,focusCell;
 const labels=['竖轨','横栅'],syms=['↑','→','↓','←'],names=['图像 · 16–20','探车 · 21–24','回声 · 25'];
 function banner(archive=false){
   const ready=E.unlocked(),t=ready?E.story:E.load(true);
   if(archive&&(!ready||t.stage===0))return '';
   return `<div class="east-launch"><div><small>${ready?'东支井  /  远程接入':'后续课程  /  独立演练'}</small><strong>第二道风门</strong><span>${t.stage===3?ending(t):'旧站取电 · 训练探车 · 井下应答'}</span></div><button onclick="Exo.eastOpen()">${t.stage===3?'查看回执':ready?'接入东支井':t.stage||t.labels.some(x=>x>=0)?'继续演练':'试玩东支井'} →</button></div>`;
 }
 function open(fn,forcePractice=false){
   practice=forcePractice||!E.unlocked();s=practice?E.load(true):E.story;cb=fn;
   paper=null;cam=E.camera(s.seed);axis=s.seen===2?1:0;cell=58;
   frame=Math.max(0,s.labels.indexOf(-1));score=s.verified?E.validate(cam,s.labels,s.aug):null;
   resetRover();bits='';reply=null;notice='';confirmReset=false;volatile=false;
   modal('东支井　/　第二道风门','<section id="east-console"></section>');draw();
 }
 function resetRover(){rover={p:E.start,open:false};trial=null;focusCell=E.start;}
 function ending(t){return t.choice==='air'?'风管先行 · 井下收到下一班供气表':'航线先行 · 回栖号收到改航坐标';}

 // Lateral view down the access bore. Each arch has its own pair of service lamps.
 function bore(phase){
   const aired=s.stage>1,light=aired?'#83f3de':'#fac16e';
   return `<svg class="east-bore" viewBox="0 0 600 220" role="img" aria-label="探车和第二道风门，${aired?'气阀已开':'等待通电'}">
    <defs>
     <linearGradient id="eb-floor" x2="0" y2="1"><stop stop-color="#09171e"/><stop offset="1" stop-color="#244351"/></linearGradient>
     <radialGradient id="eb-glow"><stop stop-color="${light}" stop-opacity=".62"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>
     <linearGradient id="eb-lamp"><stop stop-color="#fff4bf" stop-opacity=".63"/><stop offset="1" stop-color="#ffc779" stop-opacity="0"/></linearGradient>
    </defs>
    <rect width="600" height="220" fill="#08131e"/>
    <circle cx="407" cy="104" r="110" fill="url(#eb-glow)"/>
    <path fill="url(#eb-floor)" d="M395 115L0 168V220H600V176L445 115Z"/>
    ${seq(9,i=>`<g transform="translate(401 111) scale(${.19+i*i*.021})">
      <path d="M-302 54V-46L-233-112H72L127-46V51" stroke="#121e2a" stroke-width="19" fill="none"/>
      <path d="M-302 54V-46L-233-112H72L127-46V51" stroke="#33505c" stroke-width="3" fill="none"/>
      <path d="M-289-60L-252-96M85-96L115-60M-265 45H-224" stroke="${light}" opacity=".76" stroke-width="4"/>
      <path d="M-302 54H127" stroke="#678286" opacity=".5"/>
    </g>`)}
    <path d="M0 53L394 102M0 87L394 106M600 8L432 98" stroke="#315460" stroke-width="7"/>
    <path d="M0 53L394 102M600 8L432 98" stroke="#89abb5" stroke-width="1.5"/>
    <path d="M0 215L397 117M600 217L427 117" stroke="#8aabb3" stroke-width="2"/>
    <path d="M0 194L390 118M600 203L430 118" stroke="#d99750" stroke-dasharray="9 6" stroke-width="3"/>
    <g transform="translate(383 79)"><path fill="#1c3740" stroke="${light}" d="M0 44V8L8 0H35L43 8V44Z"/>
    <path d="M21 1V44" stroke="#071923" stroke-width="3"/><text x="10" y="26" font-size="18" font-weight="bold" fill="#a0cdce">02</text>
    <circle class="east-flash" cx="21" cy="1" r="5" fill="${light}"/></g>
    ${seq(70,i=>`<circle cx="${i*97%600}" cy="${i**2*3%178}" r="${.3+i%3*.33}" fill="#b7cccc" opacity=".45"/>`)}
    <g transform="translate(${phase?118:62} 159)">
     <path d="M134-30L301-70V0L134-20" fill="url(#eb-lamp)"/>
     <ellipse rx="92" ry="11" cx="69" cy="6" fill="#040b10"/>
     <path d="M-10-19V-41H101L135-29V-9H4Z" fill="#bf7234" stroke="#ffda8c" stroke-width="2"/>
     <path d="M-8-31H110M8-24H63M17-36H71" stroke="#533e35" stroke-width="3"/>
     <path d="M21-41V-58H55L73-41M87-41V-73H94V-41" fill="#45616b" stroke="#88a8b1"/>
     <path d="M28-57L17-98M40-58L37-83" stroke="#b7c6c5" stroke-width="2"/>
     <rect x="71" y="-83" width="43" height="16" rx="3" fill="#da8e4a" stroke="#ffd996"/>
     <rect x="102" y="-80" width="12" height="10" fill="#adffff"/>
     <path d="M19-71H4M42-70H9" stroke="${light}" stroke-width="2"/>
     <rect x="122" y="-29" width="15" height="8" fill="#fff4bf"/>
     ${seq(3,i=>`<g transform="translate(${15+i*47} -7)"><circle r="19" fill="#101923" stroke="#496371" stroke-width="5" stroke-dasharray="4 2"/>
      <circle r="12" fill="#3f5158" stroke="#819497"/><circle r="6" fill="#dda05b"/></g>`)}
    </g></svg>`;
 }
 function matrix(p,edge=false,inspect=false){
   const d=cell%11*12,h=Math.floor(cell/11)*12;
   return `<svg class="east-image" viewBox="0 0 132 132" ${inspect?'onclick="Exo.eastPixel(event)" role="img" aria-label="探头灰度像素，点按查看卷积"':''}>
    ${p.map((v,i)=>{
      const c=edge?Math.min(255,Math.round(Math.abs(v)*.32)):v;
      const color=edge?(v<0?'rgb('+c+','+Math.floor(.7*c)+','+Math.floor(.35*c)+')':'rgb('+Math.floor(.48*c)+','+c+','+c+')'):'rgb('+c+','+c+','+c+')';
      return `<rect x="${i%11*12}" y="${Math.floor(i/11)*12}" width="11.5" height="11.5" fill="${color}"/>`;
    }).join('')}
    ${inspect?`<rect x="${d-12}" y="${h-12}" width="36" height="36" stroke="#ffca6d" stroke-width="1.5" fill="#ffc77612"/><rect x="${d}" y="${h}" width="12" height="12" fill="none" stroke="#ffe5bc"/>`:''}</svg>`;
 }
 function miniature(a){return '<div class="east-kernel">'+a.map(n=>'<span>'+n+'</span>').join('')+'</div>';}
 function vision(){
   const p=cam.refs[frame].pixels,z=E.convolve(p,axis),done=s.labels.every(x=>x>=0);
   if(s.verified)return [
     `<div class="east-cameras">${cam.live.map((f,i)=>`<div><small>井壁  0${i+1}</small>${matrix(f.pixels)}${cmd('grab'+i,'夹取 '+(i+1)+' 号')}</div>`).join('')}</div>
     <p>两枚探头各传回一帧。模型判读依次为 ${score.predictions.map(k=>labels[k]).join('、')}。请你复核后再下夹。</p>`,
     `<h3>哪一件能给探车供电？</h3><p>阿禾　“横着那道栅通着井下的气。千万别把它拔下来。”</p>
     ${bore(0)}${pair('留出检验',score.correct+' / 10')}`];
   return [
    `<div class="east-cameras"><div><small>原始灰度　11 × 11</small>${matrix(p,false,true)}</div><div><small>边缘响应　${axis?'Y':'X'} 轴</small>${matrix(z,true,true)}</div></div>
    <div class="east-math">${miniature(E.patch(p,cell))}<em>×</em>${miniature(E.kernels[axis])}<em>→</em><b>${z[cell]>0?'+':''}${z[cell]}</b></div>
    <p>点图取样。两块数字逐格相乘再求和。绝对值越大，边越清晰。青、橙表示明暗变化的两个方向。</p>
    <div class="east-row">${[0,1].map(i=>cmd('axis'+i,(i?'上下差分 Y':'左右差分 X')+(s.seen&(1<<i)?' ✓':''),{pressed:axis===i&&s.seen!==0})).join('')}</div>`,
    `<h3>给四张旧照片标记方向</h3><p>阿禾　“第二道风门下还缺三个人。得给探车找电。旧站换能器有两道竖轨，别和风栅认混了。”</p>
    <div class="east-row">${s.labels.map((v,i)=>cmd('frame'+i,(i+1)+' '+(v<0?'·':labels[v]),{pressed:i===frame})).join('')}</div>
    <div class="east-row">${[0,1].map(i=>cmd('label'+i,i?'═　横栅':'Ⅱ　竖轨',{pressed:s.labels[frame]===i})).join('')}</div>
    <div class="east-rule"></div>
    <p>井下镜头偏了两格。把两种边缘图与已标照片逐张比对，去辨认十张没见过的照片。认对八张才能下夹。</p>
    <div class="east-row">${cmd('aug','平移增强 ±2 格'+(s.aug?' ✓':''),{pressed:s.aug})}${cmd('test','检验模型',{main:true,disabled:!done||s.seen!==3})}</div>
    ${score?`<div class="east-test">${score.hits.map(x=>'<i class="'+(x?'hit':'')+'">'+(x?'✓':'×')+'</i>').join('')}</div>`:pair('训练图像',s.aug?'4 × 25 = 100':'4 张原图')}
    `
   ];
 }
 function tunnel(){
   const path=trial?.path||[],idx=E.index(focusCell,rover.open)*4;
   const location=i=>{const [x,y]=E.pos(i);return [x*60+30,y*60+30];};
   const route=points=>points.map(i=>location(i).join(',')).join(' ');
   const map=seq(35,i=>{
     const [x,y]=location(i),closed=s.block===i||E.walls.includes(i),name=i===E.valve?'风阀':i===E.goal?'二号门':i===E.start?'井口':'';
     if(closed)return `<rect x="${x-27}" y="${y-27}" width="54" height="54" rx="3" fill="url(#eb-rock)"/>${s.block===i?`<text x="${x}" y="${y+4}" fill="#ffad7a" font-size="14">塌方</text>`:''}`;
     const a=E.best(s.q,i,rover.open,s.block),q=s.q[E.index(i,rover.open)*4+a];
     return `<g transform="translate(${x} ${y})" onclick="Exo.eastAct('cell${i}')" style="cursor:pointer">
      <rect x="-27" y="-27" width="54" height="54" rx="5" fill="rgb(16,${42+Math.round(Math.max(0,q)*1.8)},${55+Math.round(Math.max(0,q)*1.5)})" stroke="${focusCell===i?'#ffd38f':name?'#83d7c7':'#294454'}" stroke-width="1.5"/>
      <text fill="#dff6ef" y="21" font-size="12">${name}</text>
      <text y="${name?-3:6}" font-size="19" fill="#92eada">${q&&i!==E.goal?syms[a]:''}</text></g>`;
   });
   const qvals=E.moves(focusCell,s.block).map((v,a)=>syms[a]+' '+(v<0||focusCell===E.goal?'—':s.q[idx+a].toFixed(1))).join('　');
   const pt=location(path[0]??rover.p);
   return `<svg class="east-map" viewBox="0 0 420 300" text-anchor="middle" role="img" aria-label="井口在左，风阀在中墙左一格，二号门在右。${s.block===-1?'上下可通':s.block===3?'上路塌方':'下路塌方'}">
    <defs><pattern id="eb-rock" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="7" height="7" fill="#131d28"/><rect width="2" height="7" fill="#313e49"/></pattern></defs>
    ${map}
    <g pointer-events="none">
    ${s.first.length?`<polyline points="${route(s.first)}" stroke="#f7b060" opacity=".72" stroke-dasharray="6 6" stroke-width="2" fill="none"/>`:''}
    ${path.length?`<polyline points="${route(path)}" stroke="#82fff2" stroke-opacity=".75" stroke-width="3" fill="none"/>`:''}
    <g ${path.length&&path.length>1?'':'transform="translate('+pt.join(' ')+')"'}>${path.length>1?`<animateMotion dur="${path.length*.18}s" path="M${route(path)}" fill="freeze"/>`:''}
     <circle r="17" fill="#ffa240" opacity=".2"/>
     <path d="M-12-7H8L13-3V6H-12Z" fill="#ffb854" stroke="#fff0ad" stroke-width="1.5"/>
     <path d="M-4-7V-14H4M-11 6H11" stroke="#fffbdb" stroke-width="2.5"/>
     ${seq(3,i=>`<circle cx="${i*9-9}" cy="6" r="4" fill="#0c1a29" stroke="#ffe0a1"/>`)}
    </g></g></svg>
    ${pair('Q · '+(rover.open?'阀开':'阀关'),qvals)}
    <div class="east-row">${syms.map((k,i)=>cmd('step'+i,k,{disabled:E.moves(rover.p,s.block)[i]<0||rover.p===E.goal})).join('')}${cmd('home','回井口')}</div>`;
 }
 function driving(){
   const locked=!!trial?.ok;
   const choose=(ids,key,unit)=>ids.map(n=>cmd(key+n,n+unit,{pressed:s[key]===n})).join('');
   return [tunnel(),`<h3>${s.block<0?'先开阀，再把车送到门边':'原路线塌了，重新找路'}</h3>
    <p>${s.block<0?'程越　“电池装好了。让它先跑一趟。光给到站的分，它会管风管里有没有气吗？”':'阿禾　“黄虚线是上一趟。灰格过不去，别把上次的车辙当成路。”'}</p>
    ${locked?`<div class="east-success">已开阀　/　${trial.path.length-1} 步抵达</div><p>${s.block<0?'空车跑通了。接上风管后，探车还要再走一遍。':'气压回升。门里传来三声敲击，间隔和我们的旧测试音一模一样。'}</p>
      <div class="east-row">${cmd('deploy',s.block<0?'挂上风管，复查路线':'接通井下探头',{main:true})}</div>`:
    `${pair('每步 −1　/　到站 +30','首次开阀奖励')}
    <div class="east-row">${choose([0,15,30],'bonus',' 分')}</div>
    ${pair('探索率 ε','随机尝试的比例')}
    <div class="east-row">${choose([0,15,35,70],'epsilon','%')}</div>
    <div class="east-row">${cmd('train','训练 400 趟',{main:true})}${cmd('run','试车 · 关闭探索',{disabled:!s.episodes})}</div>
    <p>已学 ${s.episodes} 趟 · 限 16 步。点下方箭头示范一步，或点格子看 Q 值。越亮的格子，预期回报越高。改奖励会清空旧估值。</p>`}`];
 }
 const pulse=code=>`<div class="east-pulses">${seq(3,i=>`<i class="${code[i]==='1'?'long':code[i]==='0'?'short':''}" style="animation-delay:${i*.23}s"></i>`)}<span>${code.split('').map(x=>x==='1'?'长':'短').join(' ')||'等待输入'}</span></div>`;
 function desk(){
   const p=paper.state,done=p===4;
   const title=paper.ai.task==='air'?'供气表先发':'改航图先发';
   const log=paper.log.slice(-5).map(({a,step})=>`<div class="east-ledger"><b>${E.paperwork[a]}</b><span>${step.note}</span><em>${step.r>0?'+':''}${step.r}</em></div>`).join('');
   const buttons=E.paperwork.map((x,a)=>cmd('work'+a,x+'　'+(done?'':paper.ai.q[p*5+a].toFixed(1)))).join('');
   return [`<small>AEGIS　/　发报台模拟器</small>${pair('草稿工序　'+p+' / 4',title)}
     ${log||bore(1)}<p>外发锁已闭合。这里只整理井下记录，所有操作都在本机演练。</p>
     <div class="east-row">${cmd('undo','重排优先级')}${cmd('retry','清空本轮草稿')}</div>`,
     done?`<h3>回执请你签字</h3><p>两路观测已归档。${title}，另一封排在下一轮。身份栏保留“待核”。</p>${cmd('sign','确认发送顺序',{main:true})}`:
     `<h3>教助手整理两封急件</h3><p>先读回波，依次整理两封，再封存。按钮后的数字是当前工序的 Q 值。你可以手动示范，或让助手练习后逐步执行。</p>
     <div class="east-actions">${buttons}</div>
     <div class="east-row">${cmd('rehearse','模拟 80 轮')}${cmd('auto','助手走一步',{main:true})}</div>`];
 }
 function paperwork(id){
   if(id==='undo'){paper=null;return;}
   if(id==='retry'){paper.state=0;paper.log=[];return;}
   if(paper.state===4){
     if(id==='sign'){s.choice=paper.ai.task;s.stage=3;paper=null;}
     return;
   }
   if(id==='rehearse'){
     paper.ai.rehearse(s.seed);notice='模拟已完成。点“助手走一步”，检查它是否按你指定的顺序整理急件。';return;
   }
   if(id!=='auto'&&!/^work[0-4]$/.test(id))return;
   const a=id==='auto'?paper.ai.pick(paper.state):Number(id.slice(-1)),step=paper.ai.learn(paper.state,a);
   paper.state=step.next;paper.log.push({a,step});notice=step.note+(step.r<0?'。可以先模拟 80 轮，或手动示范。':'。');
 }
 function contact(){
   if(paper)return desk();
   return [bore(1)+pair('两次独立核验',s.round+' / 2')+pulse(bits)+(reply?reply.map((r,i)=>`<div class="east-signal"><b>${i?'B':'A'}</b>${pulse(r)}</div>`).join(''):''),
     s.round===2?`<h3>“麻烦你们，换一只手。”</h3><p>井下有人在替另一个人举灯。系统只肯写下“有人应答”。一条窄带，两封急件。下一轮才能发第二封。</p><div class="east-stack">
      ${cmd('air','先发供气表 · 让井下按时换管')}<p>回栖号只能留在远轨再等一圈。</p>
      ${cmd('orbit','先发改航图 · 让回栖号提前靠近')}<p>井下仍需手摇风机，等下一轮指令。</p></div>`:
     `<h3>${s.round?'换一个节奏，再问一次':'井壁会把旧声音送回来'}</h3>
     <p>阿禾　“请他们把长短颠倒。我们打短光，他们回长光。照原样回来的那一路，可能只是回声。”</p>
     <p>自己编三拍，长短都要有。${s.round?'上一组是 '+s.signals[0].split('').map(k=>k==='0'?'短':'长').join('')+'。':''}</p>
     <div class="east-row">${cmd('short','•  短',{disabled:bits.length===3})}${cmd('long','━  长',{disabled:bits.length===3})}${cmd('clear','重打')}</div>
     ${reply?`<p>哪一路在回答你？</p><div class="east-row">${cmd('channel0','接入 A')}${cmd('channel1','接入 B')}</div>`:cmd('send','发送三拍',{disabled:bits.length!==3,main:true})}`];
 }
 function report(){
   return [bore(1)+pair('第一次试车',s.first.length-1+' 步')+pair('塌方后复测',s.second.length-1+' 步')+pair('回声核验','2 / 2'),
    `<h3>${ending(s)}</h3><p>${s.choice==='air'?'风管按时接通。回栖号多绕了一圈。高岚把这一圈消耗的燃料记在回执最下面。':'高岚提前收到了改航图。指令抵达井下时，摇把上已经缠了两层防磨的布。'}</p>
    <p>“先别报名字。”阿禾把录音倒回去。灯灭以前，画面边缘伸来另一只手，替那个人扶住了灯。</p>
    <div class="east-success">东支井 · 确认有人应答<br>孟夏、杜衡、徐守平　身份待核</div>
    <p>${practice?'演练结束。主线记录与经验保持原样。':'回执已收入随身日记。六座信标仍在供电，可以继续运送物资。'}</p>
    ${cmd(practice?'again':'preview',practice?'再演练一次':'另开演练')}`];
 }
 function draw(){
   const host=document.getElementById('east-console');if(!host)return;
   const [left,right]=[vision,driving,contact,report][s.stage]();
   const hint=paper?'没有确认身份。先按约定排好两份急件，再封存回执。':s.stage===0?(s.verified?'确认现场的竖轨。':s.seen!==3?'先分别试一次左右差分和上下差分，观察边缘。':s.labels.includes(-1)?'为当前照片选竖轨或横栅，标完会自动切换。':'可以检验了。试试平移前后的差别。'):s.stage===1?'先训练，再关掉探索试车。途中一定要开阀。':s.stage===2?(s.round===2?'两封都会送到。你决定谁多等一轮。':'发出新节奏，然后寻找长短相反的回信。'):'第二道风门 · 本次调查结束';
   const old=document.activeElement?.getAttribute?.('onclick');
   host.innerHTML=`<header><div><small>EV–04　 /　${practice?'独立演练':'东支井'}　${volatile?'· 暂未保存':''}</small><h2>${E.titles[s.stage]}</h2></div>
     <nav>${names.map((x,i)=>`<span class="${i===s.stage?'now':i<s.stage?'past':''}">${i<s.stage?'✓ ':''}${x}</span>`).join('')}</nav></header>
    <div class="east-work"><article>${left}</article><aside>${right}</aside></div>
    <div class="east-note" role="status">${notice||hint}</div>
    <footer>${practice?(confirmReset?cmd('reset','确认清空演练')+cmd('cancel','取消'):cmd('again','重置演练')):'<small>主线 · 自动记录</small>'}${cmd('back','沿途工具')}${cmd('exit','离开终端')}</footer>`;
   const target=old&&Array.from(host.querySelectorAll?.('button')||[]).find(b=>!b.disabled&&b.getAttribute('onclick')===old);
   target?.focus({preventScroll:true});
 }
 function pixel(e){
   if(s.stage||s.verified)return;
   const r=e.currentTarget.getBoundingClientRect(),at=n=>Math.min(9,Math.max(1,Math.floor(11*n)));
   cell=at((e.clientX-r.left)/r.width)+11*at((e.clientY-r.top)/r.height);
   s.seen|=1<<axis;notice='';persist();
 }
 function persist(){
   volatile=!E.save(s);if(!practice)cb(s.stage);draw();
 }
 function act(id){
   if(!s||!document.getElementById('east-console'))return;
   notice='';
   const n=Number(id.match(/\d+$/)?.[0]||0);
   if(id==='exit'){closeModal();return;}
   if(id==='back'){Exo.hub('training');return;}
   if(id==='preview'&&!practice&&s.stage===3){open(cb,true);return;}
   if(practice&&id==='again'){confirmReset=true;draw();return;}
   if(practice&&confirmReset&&id==='reset'){const next=E.fresh();if(E.save(next))open(cb,true);else{notice='本机无法保存。请先允许浏览器储存游戏进度。';draw();}return;}
   confirmReset=false;
   if(s.stage===0){
     if(s.verified){
       if(id==='grab0'||id==='grab1'){
         if(cam.live[n].kind===0){s.stage=1;notice='夹钳合拢。老林接上第二条链，探车的前灯亮了。';}
         else notice='夹钳前的气流计响了。这是风栅，松开，换另一件。';
       }
     }else if(/^axis[01]$/.test(id)){
       axis=n;s.seen|=1<<n;
     }else if(/^frame[0-3]$/.test(id)){frame=n;}
     else if(/^label[01]$/.test(id)){
       s.labels[frame]=n;score=null;if(s.labels.includes(-1))frame=s.labels.indexOf(-1);
     }else if(id==='aug'){
       s.aug=!s.aug;score=null;
     }else if(id==='test'&&!s.labels.includes(-1)&&s.seen===3){
       score=E.validate(cam,s.labels,s.aug);
       const error=cam.refs.findIndex((f,i)=>s.labels[i]!==f.kind);
       const result='留出检验 '+score.correct+' / 10。';
       if(error>=0){frame=error;notice=result+'第 '+(error+1)+' 张的标记与检修档案冲突。复核两条亮边的方向。';}
       else if(score.correct<8)notice=result+'镜头在晃，原图都在正中。打开平移增强，用偏移后的副本再试。';
       else{s.verified=true;notice=result+'模型已接入。现在换成两张现场图，你来决定。';}
     }
   }else if(s.stage===1){
     if(/^cell\d+$/.test(id)&&n<35){focusCell=n;notice='箭头指向当前估值最高的动作。选择不同位置可以比较四个方向。';}
     if(id==='home')resetRover();
     if(/^step[0-3]$/.test(id)&&rover.p!==E.goal){
       const step=E.update(s,rover.p,rover.open,n);
       if(step){
         trial=null;rover=step;focusCell=step.p;
         notice=E.dirs[n]+'移 · 奖励 '+step.reward+'。出发格 Q 从 '+step.before.toFixed(2)+' 更新到 '+step.after.toFixed(2)+'。'+(step.done?'回井口后可以继续练习。':'');
         try{cb.tone?.(step.open?590:280);}catch{}
       }
     }
     if(/^bonus(0|15|30)$/.test(id)&&s.bonus!==n){
       s.bonus=n;s.q=E.zeros();s.episodes=0;resetRover();notice='奖励改变，重算这条路线的价值。重新训练再试车。';
     }
     if(/^epsilon(0|15|35|70)$/.test(id)){s.epsilon=n;notice=n?'训练时约 '+n+'% 的动作随机尝试。试车时只按最高估值行驶。':'只走当前估值最高的方向，可能反复走进同一条巷子。';}
     if(id==='train'){resetRover();E.train(s);notice='训练完成。点格子比较估值，或试车检查能否既开阀又到站。';}
     if(id==='run'&&s.episodes){
       trial=E.evaluate(s);rover={p:trial.path.at(-1),open:trial.open};focusCell=rover.p;
       notice=trial.ok?'气压正常，已抵达门边。':trial.arrived?'到站了，风机却没转。增加首次开阀的奖励，再训练。':'没在 16 步内到达。把探索率调到 35%，再训练一批。';
     }
     if(id==='deploy'&&trial?.ok){
       if(s.block===-1){
         s.first=trial.path;s.block=s.first.includes(3)?3:31;s.q=E.zeros();s.episodes=0;resetRover();
         notice=(s.block===3?'上':'下')+'方支架掉了。原路线被堵，保留开阀奖励，重新探索。';
       }else{
         s.second=trial.path;s.stage=2;notice='阀门打开。管壁传来的声音，有可能是我们自己的回声。';
       }
     }
   }else if(s.stage===2){
     if(s.round===2){
       if(paper)paperwork(id);
       else if(id==='air'||id==='orbit'){paper={ai:E.clerk(id),state:0,log:[]};notice='先排草稿，签字前可以重选。离开终端会丢弃未签发的草稿。';}
     }else if((id==='long'||id==='short')&&bits.length<3){
       bits+=id==='short'?'0':'1';cb.tone?.(id==='short'?520:360,id==='short'?.09:.32);
     }else if(id==='clear'){bits='';reply=null;}
     else if(id==='send'&&bits.length===3){
       if(!bits.includes('0')||!bits.includes('1')||s.signals.includes(bits)){bits='';reply=null;notice='换一组有长有短的新节奏。';}
       else{reply=E.returns(s.seed,s.round,bits);notice='两路回波抵达。逐拍检查，找出每一拍都颠倒的一路。';}
     }else if(reply&&/^channel[01]$/.test(id)){
       if(reply[n]===bits){notice='这一路在重复原来的节奏。井壁也能做到，检查另一路。';}
       else{
         s.signals.push(bits);s.round++;bits='';reply=null;
         notice=s.round===1?'第一次相符。换一种节奏，排除循环播放。':'两次回应都符合约定。只确认有人应答，暂时不填姓名。';
       }
     }
   }
   persist();
 }
 return {banner,open,act,pixel};
})();
