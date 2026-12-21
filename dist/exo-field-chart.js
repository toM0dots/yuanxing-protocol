/* North stays fixed. The light cone follows the actual orbit, even if the
   pilot is walking sideways. Distance is measured along the plotted route. */
const ExoFieldChart=(()=>{
  const relief=new Image();
  const refresh=new WeakMap();
  const radius=146;
  function project(point,player,scale,edge=Infinity){
    const x=(point.x-player.x)*scale,y=(point.y-player.y)*scale;
    if(edge===Infinity)return {x,y};
    const k=Math.min(1,edge/(Math.hypot(x,y)||1));
    return {x:x*k,y:y*k};
  }
  function draw(canvas,u,yaw,battle,now,objective){
    if(!canvas||canvas.width!==320)return;
    const wide=canvas.dataset.wide==='yes';
    let last=refresh.get(canvas);
    if(last && wide===last.wide && now>=last.t && now-last.t<80)return;
    if(!last){
      last={threats:[]};
      refresh.set(canvas,last);
      canvas.addEventListener?.('contextrestored',()=>{last.t=-Infinity;last.x=undefined;});
    }
    if(!relief.src)relief.src='assets/ui/field-relief.png';
    const world=ExoWorld,nav=world.navigation(u);
    const scale=radius/(wide?3050:1260);
    // A stationary pilot can look at the same chart for thousands of frames.
    // Compare the exact inputs to the painted pixels. Updating the timestamp
    // only on a repaint leaves the next move free to render immediately.
    const ready=!!(relief.complete&&relief.naturalWidth);
    const route=nav&&!nav.arrived?nav.route.points:null;
    const destination=nav?.target||objective?.point;
    const valley=typeof ExoValley!=='undefined'?ExoValley:null;
    const marker=valley?.objective?.().id,signal=valley?.story?.signal;
    const threats=last.threats;
    let n=0,moved=false;
    for(const p of battle.enemies){
      if(!(p.hp>0&&p.alert>0)||Math.abs((p.x-u.x)*scale)>160||Math.abs((p.y-u.y)*scale)>160)continue;
      if(threats[n]!==p.x||threats[n+1]!==p.y)moved=true;
      threats[n++]=p.x;threats[n++]=p.y;
    }
    if(!moved&&n===threats.length&&last.wide===wide&&last.x===u.x&&last.y===u.y&&
       last.yaw===yaw&&last.ready===ready&&last.route===route&&last.dx===destination?.x&&
       last.dy===destination?.y&&last.survey===ExoSurvey.revision&&last.marker===marker&&
       last.signal===signal&&last.area===world.cave&&last.height===canvas.height)return;
    threats.length=n;
    Object.assign(last,{t:now,wide,x:u.x,y:u.y,yaw,ready,route,dx:destination?.x,dy:destination?.y,
      survey:ExoSurvey.revision,marker,signal,area:world.cave,height:canvas.height});
    const g=canvas.getContext('2d');
    g.save();
    g.translate(160,160);
    g.fillStyle='#285870';g.fillRect(-160,-160,320,320);
    if(ready){
      g.drawImage(relief,-u.x*scale,-u.y*scale,world.width*scale,world.height*scale);
    }
    const local=p=>project(p,u,scale);
    function line(points,stroke,width,outline=false){
      g.beginPath();
      points.forEach((p,i)=>{const q=local(p);if(i===0)g.moveTo(q.x,q.y);else g.lineTo(q.x,q.y);});
      g.lineJoin='round';g.lineCap='round';
      if(outline){g.strokeStyle='#34586199';g.lineWidth=width+4;g.stroke();}
      g.strokeStyle=stroke;g.lineWidth=width;g.stroke();
    }
    function dot(p,r,color,outline='#233c4c'){
      const q=local(p);
      if(Math.abs(q.x)>160||Math.abs(q.y)>160)return;
      g.beginPath();g.arc(q.x,q.y,r,0,Math.PI*2);
      g.fillStyle=color;g.fill();g.strokeStyle=outline;g.lineWidth=2;g.stroke();
    }
    for(const road of world.roads){
      if(ExoSurvey.known(road.from)&&ExoSurvey.known(road.to))line(road.points,'#efe3b8',3,true);
    }
    for(const r of ExoStoryRoute.paths)line(r.points,r.kind==='side'?'#ffd790':'#fff3cb',r.kind==='side'?3:5,true);
    if(nav&&!nav.arrived){
      line(nav.ahead||nav.route.points,'#137680',8);
      g.setLineDash([3,9]);line(nav.ahead||nav.route.points,'#a3fff0',4);g.setLineDash([]);
    }
    for(const p of ExoStoryRoute.beacons)dot(p,wide?2.2:4,p.side?'#ffd88a':'#b3fff2','#216473');
    world.camps.forEach((c,i)=>{if(ExoSurvey.known(i)||ExoSurvey.canReturn(i))dot(c,8,'#157879','#f5ffdc');});
    for(let i=0;i<n;i+=2)dot({x:threats[i],y:threats[i+1]},5,'#fb8767','#793f2d');
    valley?.landmarks(g,u,scale,!!objective&&!!destination);
    const shade=g.createRadialGradient(0,0,70,0,0,162);
    shade.addColorStop(0,'#10324800');shade.addColorStop(1,'#132c4669');
    g.fillStyle=shade;g.fillRect(-160,-160,320,320);
    g.save();g.rotate(-yaw);
    const cone=g.createRadialGradient(0,0,16,0,0,135);
    cone.addColorStop(0,'#e8fffd99');cone.addColorStop(1,'#e8fffd00');
    g.fillStyle=cone;g.beginPath();g.moveTo(0,0);g.arc(0,0,136,-2.22,-.92);g.closePath();g.fill();
    g.beginPath();g.moveTo(0,-24);g.lineTo(16,17);g.lineTo(0,10);g.lineTo(-16,17);g.closePath();
    g.lineJoin='round';g.lineWidth=8;g.strokeStyle='#214056';g.stroke();
    g.lineWidth=4;g.strokeStyle='#fff';g.stroke();g.fillStyle='#29e3e0';g.fill();g.restore();
    if(destination){
      const p=project(destination,u,scale,radius-16);
      if(Math.hypot(p.x,p.y)>27){
        g.translate(p.x,p.y);g.rotate(Math.PI/4);
        g.fillStyle='#ffd679';g.strokeStyle='#765734';g.lineWidth=3;
        g.fillRect(-10,-10,20,20);g.strokeRect(-10,-10,20,20);g.strokeStyle='#fff7d9';
        g.strokeRect(-8,-8,16,16);g.fillStyle='#946429';g.fillRect(-3,-3,6,6);
      }
    }
    g.restore();
  }
  return {draw,project};
})();
