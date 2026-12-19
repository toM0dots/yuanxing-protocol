// A small encounter simulation, separate from objective progression.
// Coordinates use the surface map (x, y). Forward at yaw zero is north.
const ExoValleyActors=(()=>{
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const actors=['aman','fish','lin','nest'];
  const stations={
    aman:{route:[-12,-58],yaw:1.77,wait:5.3},
    fish:{route:[52,-33],yaw:2.3,wait:3.8},
    lin:{route:[0,0],yaw:-.25,wait:0},
    nest:{route:[-7,-68],yaw:2.12,wait:0}
  };
  function create(points){
    const result={time:0,presentation:0,speaker:null,active:true};
    for(const id of actors){
      const home=points[id],station=stations[id];
      const x=home.x-(id==='nest'?25:0),y=home.y+(id==='nest'?12:0);
      result[id]={
        id,x,y,homeX:x,homeY:y,yaw:station.yaw,look:0,up:0,
        state:id==='nest'?'forage':'work',met:false,near:false,signal:0,
        alert:0,exchange:0,speed:0,travel:0,distance:Infinity,calm:false,
        wait:station.wait,toHome:false,checked:false,reach:1,
        dodge:0,stepSide:0,stepForward:1,response:null,responseAt:0
      };
    }
    return result;
  }
  function interact(a,id,choice){
    if(!a)return false;
    if(id==='recorder'||id==='box'&&choice){
      if(a.nest.distance>720)return false;
      id='nest';
    }
    if(!actors.includes(id)){a.speaker=null;return false;}
    a.speaker=id;
    const p=a[id];
    // The interactive rhythm comes from two separate inputs. Direct calls to
    // knock still use the recorded interval. The first tap changes no story.
    p.tapped=choice==='knock'&&p.response==='tap'&&p.exchange>0;
    p.response=choice||null;p.responseAt=a.presentation;
    p.met=true;p.alert=0;p.signal=0;
    p.exchange=id==='nest'?5:4.4;
    p.state=id==='nest'?'listen':'talk';
    return true;
  }
  function turn(p,yaw,dt,rate){
    p.yaw=wrap(p.yaw+clamp(wrap(yaw-p.yaw),-rate*dt,rate*dt));
  }
  function gaze(p,unit,angle,dt,clock,reduced){
    const tracking=p.state!=='walk'&&p.state!=='work'&&p.state!=='flee'&&p.state!=='return'&&p.state!=='forage';
    const k=1-Math.exp(-9*dt);
    const age=clock-p.responseAt;
    // Lin's existing workbench rig reads the same head angles as the crew.
    const nod=!reduced&&p.state==='talk'&&p.response==='captain'&&age<2.1?
      .32*Math.sin(Math.PI*age/2.1)**2:0;
    p.look+=((tracking?clamp(wrap(angle-p.yaw),-1,1):0)-p.look)*k;
    p.up+=((tracking?clamp(Math.atan2(39+(unit.altitude||0),Math.max(1,p.distance)),0,.61)-nod:0)-p.up)*k;
  }
  // Conversations may hold the simulation. Keep the speaker engaged without
  // spending a gameplay timer, moving a foot or advancing a patrol route.
  function present(a,unit,dt,reduced=false){
    if(!a?.active||!unit||!Number.isFinite(dt)||dt<=0)return a;
    dt=Math.min(.15,dt);
    a.presentation+=dt;
    const p=a[a.speaker];
    if(p?.exchange){
      const angle=Math.atan2(unit.x-p.x,p.y-unit.y);
      turn(p,angle,dt,p.id==='nest'?3.5:3.6);
      gaze(p,unit,angle,dt,a.presentation,reduced);
    }
    return a;
  }
  function move(p,x,y,dt,speed){
    const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
    if(d<.15){p.speed=0;return true;}
    const goal=Math.atan2(dx,-dy);
    turn(p,goal,dt,p.id==='nest'?6.1:3.15);
    // Turn before setting off. Feet stay planted when facing away from the path.
    const desired=Math.min(speed,d*3)*Math.max(0,Math.cos(wrap(goal-p.yaw)));
    p.speed+=(desired-p.speed)*(1-Math.exp(-11*dt));
    const step=Math.min(d,p.speed*dt);
    p.x+=dx*step/d;p.y+=dy*step/d;p.travel+=step;
    return d-step<.25;
  }
  function verifyLane(p,world){
    p.checked=true;
    const [dx,dy]=stations[p.id].route;
    if(!world.elevation||!Math.hypot(dx,dy))return;
    // Sample both ends and every ~6 map units along the short, authored route.
    // A different terrain build can shorten a patrol without permitting clipping.
    let safe=0;
    for(let i=0;i<=12;i++){
      const x=p.homeX+dx*i/12,y=p.homeY+dy*i/12;
      if(world.solidStructure?.(x,y,world.elevation(x,y)+17,10)||world.slope?.(x,y)>.46)break;
      safe=i/12;
    }
    p.reach=safe;
  }
  // Do not create a new obstacle on an old route. The crew can step back
  // along its own checked segment, always within the conversation radius.
  function yieldLane(p,unit,dt){
    if(p.distance>50){p.dodge=0;return;}
    if(!p.reach||(!p.dodge&&p.distance>=46))return;
    const [x,y]=stations[p.id].route,length=Math.hypot(x,y),max=length*p.reach;
    const dx=x/length,dy=y/length;
    const at=clamp((p.x-p.homeX)*dx+(p.y-p.homeY)*dy,0,max);
    const away=(p.x-unit.x)*dx+(p.y-unit.y)*dy;
    if(!p.dodge||p.dodge*away< -8){
      p.dodge=Math.abs(away)<8?(at<max/2?1:-1):Math.sign(away);
    }
    let room=p.dodge>0?max-at:at;
    if(room<.02&&Math.abs(away)<8){
      p.dodge=-p.dodge;
      room=p.dodge>0?max-at:at;
    }
    const step=Math.min(room,dt*32,Math.max(0,(50-p.distance)*dt*7+.08));
    if(step<.01)return;
    p.x+=dx*p.dodge*step;p.y+=dy*p.dodge*step;
    p.travel+=step;p.speed=step/dt;
    p.stepForward=(dx*Math.sin(p.yaw)-dy*Math.cos(p.yaw))*p.dodge;
    p.stepSide=(dx*Math.cos(p.yaw)+dy*Math.sin(p.yaw))*p.dodge;
  }
  function human(p,unit,dt,noise,angle){
    const lin=p.id==='lin',s=stations[p.id];
    p.stepSide=0;p.stepForward=1;
    if(p.distance>50)p.dodge=0;
    if(noise){p.alert=Math.max(p.alert,noise);p.signal=0;}
    if(p.distance>330)p.near=false;
    if(p.distance<255&&!p.near){
      p.near=true;
      if(!p.alert&&!p.exchange)p.signal=p.met?1.15:2.2;
    }
    if(p.alert||p.exchange||p.signal||p.distance<215){
      p.state=p.alert?'startled':p.exchange?'talk':p.signal?'wave':'watch';
      turn(p,angle,dt,p.alert?5.1:3.6);
      p.speed=0;
      if(!lin)yieldLane(p,unit,dt);
      p.wait=Math.max(p.wait,1.25);
      return;
    }
    if(lin||!p.reach||p.wait>0){
      p.state='work';p.speed=0;
      p.wait=Math.max(0,p.wait-dt);
      turn(p,s.yaw,dt,2.3);
      return;
    }
    p.state='walk';
    const end=p.toHome?0:p.reach;
    if(move(p,p.homeX+s.route[0]*end,p.homeY+s.route[1]*end,dt,24)){
      p.toHome=!p.toHome;p.wait=s.wait;p.speed=0;
    }
  }
  function juvenile(p,unit,dt,noise,angle){
    const approaching=Math.hypot(unit.vx||0,unit.vy||0)>95&&
      (unit.vx||0)*(p.x-unit.x)+(unit.vy||0)*(p.y-unit.y)>0;
    if(noise||(!p.calm&&!p.exchange&&approaching&&p.distance<170)){
      p.alert=noise?Math.max(p.alert,noise*1.5):Math.max(p.alert,1.6);
      p.exchange=0;
    }
    const [dx,dy]=stations.nest.route;
    if(p.alert>0){
      const safe=move(p,p.homeX+dx*p.reach,p.homeY+dy*p.reach,dt,62);
      p.state=safe?'hide':'flee';
      if(safe)turn(p,angle,dt,3.5);
      return;
    }
    if(Math.hypot(p.x-p.homeX,p.y-p.homeY)>.35){
      p.state='return';
      move(p,p.homeX,p.homeY,dt,p.calm?34:21);
      return;
    }
    p.speed=0;
    p.state=p.exchange?'listen':p.calm?'calm':p.distance<200?'curious':'forage';
    turn(p,p.distance<260||p.exchange?angle:stations.nest.yaw,dt,3.5);
  }
  function update(a,{unit,world={},dt=0,boost=false,firing=false,active=true,story={},reduced=false}){
    a.active=!!(active&&unit&&!world.cave&&!world.interior);
    if(!a.active)return a;
    dt=clamp(dt,0,.15);
    if(!dt)return a;
    a.time+=dt;a.presentation+=dt;
    const stage=story?.stage;
    a.aman.marked=!!story?.marked;
    a.aman.canMark=stage==='done'&&!a.aman.marked;
    a.fish.offer=stage==='done'&&!story?.signed;
    if(stage==='shelter'||stage==='done'){
      if(!a.nest.calm&&!a.nest.exchange){
        // Restore a saved handoff without replaying either response.
        a.nest.met=true;a.nest.alert=a.nest.signal=0;
        a.nest.exchange=5;a.nest.response=null;
      }
      a.nest.calm=true;
    }else a.nest.calm=false;
    if(story?.signed)a.fish.met=true;
    if(story?.told)a.lin.met=true;
    if(stage&&stage!=='new')a.aman.met=true;
    for(const id of actors){
      const p=a[id];
      p.distance=Math.hypot(unit.x-p.x,unit.y-p.y,unit.altitude||0);
      if(p.distance>1300){
        p.near=false;p.alert=p.signal=p.exchange=p.speed=0;
        continue;
      }
      if(!p.checked)verifyLane(p,world);
      p.signal=Math.max(0,p.signal-dt);p.alert=Math.max(0,p.alert-dt);
      p.exchange=Math.max(0,p.exchange-dt);
      const angle=Math.atan2(unit.x-p.x,p.y-unit.y);
      const noise=firing&&p.distance<360?3:boost&&p.distance<210?1.4:0;
      if(id==='nest')juvenile(p,unit,dt,noise,angle);
      else human(p,unit,dt,noise,angle);
      gaze(p,unit,angle,dt,a.presentation,reduced);
    }
    return a;
  }
  return {create,update,interact,present};
})();
if(typeof module!=='undefined')module.exports=ExoValleyActors;
