/* East shaft. All vision and driving trials run locally on the player's data.
   The story save and the practice console never share a policy or rewards. */
const ExoEast=(()=>{
  const key='exo-east-v1',size=11,dirs=['上','右','下','左'],start=14,goal=20,valve=16;
  const walls=[10,17,24],pos=i=>[i%7,Math.floor(i/7)];
  function random(seed){
    let n=seed>>>0;
    return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  }
  const grid=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  function frame(kind,x,y,seed){
    const rand=random(seed);
    const pixels=grid(size*size,i=>{
      const u=i%size-5-x,v=Math.floor(i/size)-5-y;
      const rib=kind===0?Math.abs(u)===1&&Math.abs(v)<=2:Math.abs(v)===1&&Math.abs(u)<=2;
      return Math.min(255,Math.round(14+28*rand()+12*(i%size)/size+(rib?158+40*rand():0)));
    });
    return {kind,pixels,x,y};
  }
  // Signed Sobel response at one pixel. The camera pads its edge by replication.
  const kernels=[[-1,0,1,-2,0,2,-1,0,1],[-1,-2,-1,0,0,0,1,2,1]];
  const clamp=n=>Math.max(0,Math.min(size-1,n));
  function patch(p,i){
    return grid(9,j=>p[clamp(Math.floor(i/size)+Math.floor(j/3)-1)*size+clamp(i%size+j%3-1)]);
  }
  function convolve(p,axis){
    return p.map((_,i)=>patch(p,i).reduce((s,x,j)=>s+x*kernels[axis][j],0));
  }
  function features(f){
    return [0,1].flatMap(k=>convolve(f.pixels,k).map(Math.abs));
  }
  function shift(features,x,y){
    return features.map((_,i)=>{
      const u=i%size-x,v=Math.floor(i/size)%size-y;
      return u>=0&&v>=0&&u<size&&v<size?features[i-y*size-x]:0;
    });
  }
  function unit(a){
    const norm=Math.hypot(...a)||1;
    return a.map(x=>x/norm);
  }
  function camera(seed){
    const rand=random(seed),flip=rand()>.5?1:0;
    const refs=[0,1,1,0].map((k,i)=>frame(k^flip,0,0,seed+11*i));
    const offsets=[[-2,1],[1,2],[2,-2],[-1,-1],[0,2],[2,0],[1,-2],[-2,-1],[-1,2],[2,1]];
    const test=offsets.map(([x,y],i)=>frame((i%2)^flip,x,y,seed+310+i));
    const live=[frame(flip,2,-1,seed+411),frame(1-flip,-2,2,seed+431)];
    return {refs,test,live};
  }
  function validate(camera,labels,aug){
    const samples=[];
    for(const [i,r] of camera.refs.entries()){
      const f=features(r),radius=aug?2:0;
      for(let x=-radius;x<=radius;x++)for(let y=-radius;y<=radius;y++)
        samples.push({v:unit(shift(f,x,y)),kind:labels[i]});
    }
    // Cosine nearest neighbour over two edge channels, independent of test labels.
    function classify(f){
      const query=unit(features(f));let score=-Infinity,kind=null;
      for(const ex of samples){
        let d=0;
        for(let i=0;i<query.length;i++)d+=ex.v[i]*query[i];
        if(d>score){score=d;kind=ex.kind;}
      }
      return kind;
    }
    const hits=camera.test.map(f=>classify(f)===f.kind);
    return {count:samples.length,hits,correct:hits.filter(Boolean).length,predictions:camera.live.map(classify)};
  }

  // State includes the one-shot air valve. A policy cannot farm it for reward.
  const index=(p,open)=>p+(open?35:0);
  const zeros=()=>Array(70*4).fill(0);
  function neighbours(p,block){
    const [x,y]=pos(p);
    return [y>0?p-7:-1,x<6?p+1:-1,y<4?p+7:-1,x>0?p-1:-1].map(v=>v===block||walls.includes(v)?-1:v);
  }
  const maps=new Map([-1,3,31].map(b=>[b,grid(35,p=>{
    const next=neighbours(p,b);return {next,actions:[0,1,2,3].filter(i=>next[i]>=0)};
  })]));
  const moves=(p,block)=>maps.get(block)[p].next;
  const valid=(p,block)=>maps.get(block)[p].actions;
  function best(q,p,open,block){
    const actions=valid(p,block),off=index(p,open)*4;
    return actions.reduce((a,b)=>q[off+b]>q[off+a]?b:a);
  }
  function update(s,p,open,a){
    const next=moves(p,s.block)[a];if(next<0)return null;
    const has=open||next===valve,done=next===goal;
    const reward=done?30:next===valve&&!open?s.bonus-1:-1;
    const i=index(p,open)*4+a,before=s.q[i];
    const future=done?0:s.q[index(next,has)*4+best(s.q,next,has,s.block)];
    s.q[i]+=.35*(reward+.92*future-before);
    return {p:next,open:has,reward,done,before,after:s.q[i]};
  }
  function train(s,n=400){
    const rand=random(s.seed+s.episodes+(s.block+1)*3767);
    for(let i=0;i<n;i++){
      let p=start,open=false;
      for(let j=0;j<56;j++){
        const explore=rand()*100<s.epsilon,actions=valid(p,s.block);
        const a=explore?actions[Math.floor(rand()*actions.length)]:best(s.q,p,open,s.block);
        const step=update(s,p,open,a);
        if(step.done)break;
        p=step.p;open=step.open;
      }
    }
    s.episodes+=n;
  }
  function evaluate(s){
    const path=[start],seen=new Set();let p=start,open=false;
    while(path.length<=16&&p!==goal){
      const state=index(p,open);if(seen.has(state))break;
      seen.add(state);
      p=moves(p,s.block)[best(s.q,p,open,s.block)];path.push(p);open||=p===valve;
    }
    return {path,open,arrived:p===goal,ok:p===goal&&open};
  }
  // A sandboxed dispatch assistant. It learns by trial and error. Only a
  // separate player confirmation can commit either message to the journal.
  const paperwork=['读取双路回波','整理供气表','整理改航图','填入三人姓名','封存待核回执'];
  function clerkStep(task,state,action){
    const first=task==='air'?1:2,other=3-first;
    if(action===3)return {next:0,r:-15,note:'回波无法证明姓名，撤回本轮草稿'};
    if(action!==[0,first,other,4][state])
      return {next:state,r:-3,note:['还没有读取回波','首封与指定优先级不符','另一份急件还未入列','回执可以封存了'][state]};
    return {next:state+1,r:state===3?12:1,note:['两次应答相符','首封就绪','第二封就绪','身份待核，等待签发'][state]};
  }
  function clerk(task){
    const q=new Array(20).fill(0);
    function pick(p){return [0,1,2,3,4].reduce((a,b)=>q[p*5+b]>q[p*5+a]?b:a);}
    function learn(p,a){
      const step=clerkStep(task,p,a),i=p*5+a;
      const target=step.r+(step.next===4?0:.9*q[step.next*5+pick(step.next)]);
      q[i]+=.4*(target-q[i]);return step;
    }
    function rehearse(seed){
      const rand=random(seed);
      for(let i=0;i<80;i++){
        let p=0;
        for(let j=0;j<15&&p<4;j++)p=learn(p,rand()<.4?Math.floor(rand()*5):pick(p)).next;
      }
    }
    return {task,q,pick,learn,rehearse};
  }
  function fresh(seed=Math.floor(Math.random()*100000)+10){
    return {version:1,seed,stage:0,labels:[-1,-1,-1,-1],seen:0,aug:false,verified:false,
      q:zeros(),bonus:0,epsilon:35,episodes:0,block:-1,first:[],second:[],round:0,signals:[],choice:''};
  }
  function restore(raw){
    try{
      const s=JSON.parse(raw),int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
      if(s.version!==1||!int(s.seed,0,1e8)||!int(s.stage,0,3)||!int(s.round,0,2)||
        !int(s.seen,0,3)||!int(s.episodes,0,1e9)||![0,15,30].includes(s.bonus)||![0,15,35,70].includes(s.epsilon)||
        ![-1,3,31].includes(s.block)||!Array.isArray(s.q)||s.q.length!==280||!s.q.every(x=>Number.isFinite(x)&&Math.abs(x)<1000)||
        !Array.isArray(s.labels)||s.labels.length!==4||!s.labels.every(x=>int(x,-1,1))||
        !['','air','orbit'].includes(s.choice)||!!s.choice!==(s.stage===3)||typeof s.aug!=='boolean'||typeof s.verified!=='boolean'||
        ![s.first,s.second].every(a=>Array.isArray(a)&&a.length<=17&&a.every(x=>int(x,0,34)))||
        !Array.isArray(s.signals)||s.signals.length!==s.round||!s.signals.every(x=>typeof x==='string'&&/^[01]{3}$/.test(x)))return null;
      return Object.fromEntries(Object.keys(fresh(1)).map(k=>[k,s[k]]));
    }catch{return null;}
  }
  function load(practice){
    try{return restore(localStorage.getItem(key+(practice?'-practice':'')))||fresh();}catch{return fresh();}
  }
  const story=load(false);
  function save(s){
    try{localStorage.setItem(key+(s===story?'':'-practice'),JSON.stringify(s));return true;}catch{return false;}
  }
  const unlocked=()=>typeof ExoFieldStory!=='undefined'&&ExoFieldStory.state.relayComplete&&
    typeof ExoSurvey!=='undefined'&&ExoSurvey.sites.every(site=>ExoSurvey.calibrated(site.id));
  const titles=['辨认换能器','送风到第二道门','井下有人吗','井下回执'];
  function objective(){
    return {id:'east:'+story.stage,action:'east',title:'东支井 · '+titles[story.stage],
      instruction:['从驾驶舱接通阿禾，找出旧站还能供电的换能器。','训练探车开风阀，再抵达第二道门。','用灯光问井下一道新问题，核查回声。'][story.stage],
      label:'接入东支井',point:null,finished:false};
  }
  function returns(seed,round,bits){
    const mirror=bits.split('').map(x=>1-Number(x)).join('');
    const live=random(seed*53+round*2377+parseInt(bits,2)*1789)()>.5?1:0;
    const signals=[bits,bits];signals[live]=mirror;return signals;
  }
  return {paperwork,clerk,key,size,dirs,start,goal,valve,walls,pos,patch,kernels,convolve,camera,validate,
    moves,index,best,zeros,update,train,evaluate,fresh,restore,story,save,load,unlocked,objective,titles,returns};
})();
if(typeof module!=='undefined')module.exports=ExoEast;
