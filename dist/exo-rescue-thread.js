/* Encounters along the rescue route. Only respond to progress the player
   actually makes this session. The radio owns persistence and replay. */
const ExoRescueThread=(()=>{
  let previous=null,elapsed=0,lamps=null,parked=null,rest=0,knocks=null;
  function offer(radio,id,who,text,scene){
    return radio.cue(who,text,{once:'rescue-'+id,source:'world',essential:true,scene});
  }

  // The answer is audible only while its own caption is visible. No timer
  // carries a delayed tap into a menu, a battle or a different transmission.
  function listen(radio,dt){
    if(knocks===null)return;
    const line=radio.current;
    if(line?.source!=='world'||!['answered','roll'].includes(line.scene))return;
    if(knocks===0||knocks<.57&&knocks+dt>=.57){
      if(typeof ExoAmbience!=='undefined')ExoAmbience.knock?.(true);
    }
    knocks+=dt;
    if(knocks>=.57)knocks=null;
  }

  function answer(c,s,radio){
    const known=c.beacon==='reply',missed=c.beacon==='single';
    if(!known&&!missed&&!s.method&&!s.played)return;
    const who=known?'周师傅 · 门内':'接驳口 · 门内';
    let text;
    if(missed)text='你多等了那一秒，我才敲得出第二下。现在两只手都暖了。';
    else if(s.signed){
      const reply=s.told?'看见老林留的灯了。':s.method==='wait'?'小鱼还在点名吗？':known?'我是老周。':'敲门的是我。';
      text=reply+'陆寻，你名字底下那一行，借我签个到。';
    }
    else if(s.told)text='老林把沈砚的话念给我听了。门口那盏灯，原来是给我留的。';
    else if(s.signal==='public')text='九盏灯，隔着雨也能数清。多亏有它们，手电早没电了。';
    else if(s.signal==='quiet')text='琥珀灯闪了两下，我就照着敲了两下。有人应门，真好。';
    else if(s.played)text='手冻得攥不紧，第二下慢了点。谢谢你没让他们关门。';
    else text=known?'警戒灯那头是我，刚才敲门的也是我。说好到门口见，没食言吧？':'刚才敲得轻，怕你们听不见。谢谢你肯等。';
    if(offer(radio,'answer',who,text,s.signed&&!missed?'roll':'answered'))knocks=0;
  }
  function milestone(id,c,s,radio){
    if(id==='route'){
      if(s.signal==='public')offer(radio,id,'阿满','九盏灯全亮了。没带短波的那位，隔着雨也找过来了。');
      else if(s.signal==='quiet')offer(radio,id,'阿满','琥珀灯眨了两下。窝里黑着呢，小家伙还抱着铜线睡。');
      else if(s.played&&c.beacon)offer(radio,id,'AEGIS',c.beacon==='single'?'我给那一声留了个问号。还不能写“无人应答”。':'警戒灯的录音我留着。差点漏掉的第二声也在。');
    }
    if(id==='mother'&&s.signed&&!s.marked)
      offer(radio,id,'陆寻','妈，你给我取名叫寻，是想找谁呀？');
    if(id==='captain'&&s.marked)
      offer(radio,id,'陆寻','沈队，两下就好。阿满说她会应。');
    if(id==='refuge'&&c.beacon==='reply')
      offer(radio,id,'周师傅 · 短波','绕过来了？我在接驳口外头。');
    if(id==='defense')answer(c,s,radio);
  }

  // A splice shares the camp's circuit with a *read* lamp. Pulling a cell
  // dims the effect. Pulling both stops it. No battery or quest is awarded.
  const notes={
    'trail:k09:1':'那辆车的司机，也在这里歇过吧。',
    'trail:k09:2':'换电池的那个人，给你留了盏好灯。',
    'trail:k09:3':'等水开的工夫，够你歇歇脚了。'
  };
  function tend(unit,combat,journey,s,radio,dt){
    const open=s.signal==='public';
    let light=0,lamp;
    if((open||s.signal==='quiet')&&Math.hypot(unit.vx,unit.vy)<=8){
      lamps??=ExoLampRepair.spares();
      lamp=lamps.find(p=>ExoGuidance.distance(p,unit)<=ExoGuidance.REACH);
      if(lamp&&journey.trailEarned.includes(lamp.id)&&ExoGuidance.clear(unit,lamp,ExoWorld))
        light=ExoLampRepair.level(lamp);
    }
    if(!light||parked!==lamp){parked=light?lamp:null;rest=0;}
    if(!light)return;
    const before=rest;rest+=dt;
    if(rest<.6)return;
    if(before<.6){
      const hint=open?'公频通到这儿了。读过的灯箱还亮着，停下就能修甲。':'静频接上了。读过的灯箱还亮着，停下就能快充。';
      offer(radio,'lamp','小鱼',notes[lamp.id]+hint);
    }
    if(open)combat.hp=Math.min(100,combat.hp+6*dt*light);
    else unit.energy=Math.min(100,unit.energy+15*dt*light);
  }

  function update({campaign,valley,radio,unit,combat,journey,threat,enabled,dt}){
    if(!campaign)return;
    if(!previous){
      previous=campaign.state;
      // A refresh on the victory report can happen before the first safe
      // field tick. Retry precisely that handoff. The radio deduplicates it.
      if(previous.beacon&&previous.done.at(-1)==='defense')
        previous={...previous,done:previous.done.slice(0,-1)};
    }
    if(!enabled||threat||unit.flight||combat.down||combat.trial||!(dt>0)){
      elapsed=rest=0;parked=null;return;
    }
    listen(radio,dt);
    elapsed+=dt;
    if(elapsed<.1)return;
    const step=elapsed;elapsed=0;
    const c=campaign.state,s=valley.story;
    if(c.started&&c.done.length>previous.done.length){
      const rescued=c.done.includes('defense')&&!previous.done.includes('defense');
      milestone(rescued?'defense':c.done.at(-1),c,s,radio);
    }
    previous=c;
    if(c.started&&c.done.includes('crash'))tend(unit,combat,journey,s,radio,step);
  }
  return {update,get charging(){return rest>=.6?parked:null;}};
})();
