/* North stays fixed. The light cone follows the actual orbit, even if the
   pilot is walking sideways. Distance is measured along the plotted route. */
const ExoFieldChart=(()=>{
  const relief=new Image();
  const refresh=new WeakMap();
  const radius=146;
  function project(point,player,scale,edge=Infinity){
    const x=(point.x-player.x)*scale,y=(point.y-player.y)*scale;
    const k=Math.min(1,edge/(Math.hypot(x,y)||1));
    return {x:x*k,y:y*k};
  }
  function draw(canvas,u,yaw,battle,now,objective){
    if(!canvas||canvas.width!==320)return;
    const wide=canvas.dataset.wide==='yes',last=refresh.get(canvas);
    if(last && wide===last.wide && now-last.t<80)return;
    refresh.set(canvas,{t:now,wide});
    if(!relief.src)relief.src='assets/ui/field-relief.png';
    const world=ExoWorld,nav=world.navigation(u);
    const scale=radius/(wide?3050:1260);
    const g=canvas.getContext('2d');
    g.save();
    g.translate(160,160);
    g.fillStyle='#285870';g.fillRect(-160,-160,320,320);
    if(relief.complete&&relief.naturalWidth){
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
      line(nav.route.points,'#137680',8);
      g.setLineDash([3,9]);line(nav.route.points,'#a3fff0',4);g.setLineDash([]);
    }
    for(const p of ExoStoryRoute.beacons)dot(p,wide?2.2:4,p.side?'#ffd88a':'#b3fff2','#216473');
    world.camps.forEach((c,i)=>{if(ExoSurvey.known(i)||ExoSurvey.canReturn(i))dot(c,8,'#157879','#f5ffdc');});
    for(const p of battle.enemies)if(p.hp>0&&p.alert>0)dot(p,5,'#fb8767','#793f2d');
    if(typeof ExoValley!=='undefined')ExoValley.landmarks(g,u,scale);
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
    const destination=nav?.target||objective?.point;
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
