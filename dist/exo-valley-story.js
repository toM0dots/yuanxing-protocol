/* Optional field notes, independent of the campaign and its storage.
   Only choose commits a discovery. Looking at a prop or opening the journal
   is deliberately harmless, including on a completed expedition save. */
const ExoValleyStory=(()=>{
  const title='再等一声';
  const stages=['new','box','nest','shelter','done'];
  const destinations={
    new:['aman','去谷口找阿满。她穿着橙色外套，守在旧舱门旁。'],
    box:['box','沿车辙找摔开的记录器。盖子上刻着一个“满”字。'],
    nest:['nest','顺着铜线找小兽的窝。松开推进器，找那一点橙光。'],
    shelter:['shelter','把拾音头带到临时营灯，选一个插口接回救援台。']
  };
  const names={aman:'阿满的扳手',box:'摔开的记录器',nest:'窝里的橙光',shelter:'一盏灯，两个插口',fish:'值班簿的最后一行',lin:'维修间的回音'};
  const reply=(speaker,text)=>({type:'line',speaker,text});
  const tone=id=>({type:'effect',id});
  const option=(id,label)=>({id,label});
  const validMethod=m=>m==='knock'||m==='wait';
  const validSignal=k=>k==='public'||k==='quiet';

  function create(saved){
    const a=saved?.version===1?saved:{};
    let stage=stages.includes(a.stage)?a.stage:'new';
    if(stage==='done'&&!validSignal(a.signal))stage='shelter';
    if((stage==='shelter'||stage==='done')&&!validMethod(a.method))stage='nest';
    return {
      version:1,stage,
      method:stage==='shelter'||stage==='done'?a.method:null,
      signal:stage==='done'?a.signal:null,
      // The original opening can be skipped in free exploration.
      pod:stage!=='new'&&a.pod===true,
      asked:a.asked===true,played:stage!=='new'&&a.played===true,
      signed:stage==='done'&&a.signed===true,
      told:stage==='done'&&a.told===true,
      marked:stage==='done'&&a.marked===true
    };
  }

  function objective(s){
    const [id,text]=destinations[s.stage]||[null,s.signal==='public'
      ?'公频已接通。回到营地青灯下停一会儿，免费修复装甲、补充能量。'
      :'静频已接通。在野外成功投放一次声饵，耗能从 8 格降到 4 格。'];
    return {title,text,id};
  }

  // Stops can be visited in any order. New histories identify the actual
  // entries. Only older callers provide a count in the original trail order.
  function readLamp(c,index){
    return Array.isArray(c.trail)?c.trail.includes('trail:k09:'+index):c.lamps>=index;
  }

  function view(s,id,c={}){
    const say=(speaker,text,...choices)=>({title:names[id]||title,speaker,text,choices});
    const linked=s.stage==='done',open=s.signal==='public',slow=s.method==='knock';
    if(id==='aman'){
      if(s.stage==='new'){
        const hello=c.knocked
          ?'在舱里回敲的，是你吧？我是阿满。小兽叼走了拾音头。下一个人再敲，救援台就听不见了。'
          :'叫我阿满，码头修舱门的。雨一大，喊破嗓子也没用。偏偏有只小兽叼走了救援台的拾音头。';
        const clue='我得守住谷口。你能帮我把拾音头找回来吗？白色小盒子，带一盏橙灯。';
        return say('阿满',s.asked?clue:hello,option('help','帮阿满找拾音头'),
          ...(s.asked?[]:[option('ask',c.knocked?'回我那两下的是你吗？':'拾音头怎么救人？')]));
      }
      if(!linked){
        const tip={box:'我追那小贼，摔了个屁股墩儿。沿车辙找找，我的记录器还躺在那儿呢。',
          nest:'你慢慢靠近。它要的是铜丝，别跟它抢。把白盒子拿回来就行。',
          shelter:'嘿，还亮着！快送到营灯底下。小鱼守着短波，该听见你了。'};
        return say('阿满',tip[s.stage]);
      }
      if(s.marked)return say('阿满','瞧，扳手上这两个小坑。敲第一下没人应，我就摸摸第二个，再等一声。');
      const report=open?'九盏灯一串起来，隔着雨都数得清。下回接人，问他数到第几盏就行。'
        :'八格电，够放两回声饵。第一回引开兽群，第二回给走得慢的人争点工夫。';
      return say('阿满',(c.repaired>0?'你修的路灯也亮了。':'')+report,option('mark','在扳手上敲两下'));
    }
    if(id==='box'){
      if(s.stage==='new')return say('AEGIS','盖子上刻着一个“满”字。先问问谷口那位穿橙色外套的机修工。');
      if(s.stage!=='box')return say('AEGIS',s.played?'旧带停在“再等一声”后面。那一格，值班员没划掉。'
        :s.method?'充电线留在原处。拾音头已经取回。':'充电线上有两排细齿印。循着散落的铜丝，去窝边找橙光。');
      const record=s.pod?'你在舱里收到了两组敲击。':'值班带上有两组敲击。';
      return say('AEGIS',s.played?'我撤掉了“回声”的标记。表针停了，盖缝里卡着一截咬扁的铜线。'
        :record+'我把后一组标成了回声。可那两下之间，多了半拍。',
        option('inspect','掀盖检查断线'),...(s.played?[]:[option('play','倒回旧值班带')]));
    }
    if(id==='nest'){
      if(s.stage==='new')return say('陆寻','它把铜丝绕成圈，护着个白盒子。谷口那位机修工，找的是这个吗？');
      if(s.stage==='box')return say('陆寻','橙灯还在闪。先去看一眼路边的记录器，弄清这根线通到哪儿。');
      if(s.method)return say('陆寻',slow?'又探头了。你也记得那个慢半拍的声音？':'铜丝给它，拾音头归我。它把窝修得倒比我整齐。');
      return say('AEGIS','小兽在抽铜线垫窝。爪子底下的拾音头还能发信。短波里，小鱼开始点名了。',
        option('knock','敲两下，第二下慢半拍'),option('wait','不出声，听完点名'));
    }
    if(id==='shelter'){
      if(linked)return say('AEGIS',objective(s).text);
      if(!s.method)return say('陆寻','搪瓷杯边有两个空插口。'+(s.stage==='new'?'先回谷口问问阿满。':objective(s).text));
      return say('小鱼','救援台，小鱼。左边接公频，亮灯给赶路的人补给。右边接静频，我替你转发声饵。接头只能压一次。',
        option('public','左 · 公频，免费修甲充电'),option('quiet','右 · 静频，声饵 8 → 4 格'));
    }
    if(id==='fish'){
      if(!linked){
        const tip={new:'救援台，小鱼。谷口那条线断了。见到守在旧舱门旁的阿满，替我问一声。',
          box:'阿满摔了记录器。车辙旁那一台，盖上刻着她的名字。',
          nest:'耳机里全是沙沙声。好像有什么在抽铜丝。靠近窝边时，脚步放轻点。',
          shelter:slow?'慢半拍的，是你吧？我还等你把拾音头接回营灯。':'我点完名还会等一会儿。你带着拾音头？到营灯底下接好，我来试线。'};
        return say('小鱼',tip[s.stage]);
      }
      const greeting=slow?'我差点就在簿子上给你写个“慢半拍”。':'我点完名，没关台。你听到最后了？';
      if(!s.signed)return say('小鱼',greeting+'这支笔给你。最后一行，填什么名字？',option('sign','签下名字 · 陆寻'));
      if(readLamp(c,3))return say('小鱼','陆寻，那张烧水的纸条没写最后等到了谁。我值夜班，就照着再烧一壶。');
      if(readLamp(c,2))return say('小鱼','陆寻，红围巾的事，我也只在录音里听过。谁拿走的？失物簿上那一栏还空着。');
      if(readLamp(c,1))return say('小鱼','陆寻，你看过那辆车的清单吧？十七张折叠床。我总想，司机自己坐哪儿？');
      return say('小鱼',open?'陆寻，我在你名字旁画了九个小圆点。值夜班的人看一眼，就知道哪一站还亮着。'
        :'陆寻，我在你名字旁点了两点。琥珀灯每晚都这么闪，我认得。');
    }
    if(id==='lin'){
      const name=s.signed?'陆寻':'驾驶员';
      if(s.told)return say('老林',name+'，沈砚那句话，我抄在门背后了。换班的人一抬头就看得见。');
      let text='机甲先别熄。我听听它落脚的动静。你有话，慢慢说。';
      if(c.relay)text='南线刚问我，能不能替别人捎行李回来。我说能。你看，门边给他们腾了这么大块地方。';
      else if(c.defended)text='接驳口守住了。再听听门外，刚才还全是枪声，这会儿有人敲门了。';
      else if(c.trained)text='火控调好了？找个没试过的距离，打一发给我看。旧弹孔再准，我也不认。';
      else if(linked)text=open?'半路能补甲，你就能自己走回来。我那台老拖车，能腾出来接人了。'
        :'你接的静频我试过了。省下的电，够我接人时多绕一道弯。';
      else if(c.refuge)text='东边接驳路还认得吧？跟着灯走。我在这儿给你留着扳手。';
      else if(readLamp(c,1))text='那辆车装了十七张折叠床。往里挪挪，门边还能再留一个人过夜。';
      return say('老林',text,...(linked&&c.captain?[option('captain','转述沈砚的嘱托')]:[]));
    }
    return say('AEGIS','这里暂时没有新的信号。');
  }

  // Validate against the current screen, including campaign-bound questions.
  // A stale click after switching signals or reloading cannot pay out twice.
  function choose(s,id,choice,c={}){
    if(!view(s,id,c).choices.some(o=>o.id===choice))return [];
    switch(choice){
      case 'ask':
        s.asked=true;
        return [reply('阿满',c.knocked?'是我，拿扳手敲的。你一回敲，我手一哆嗦。再敲给你听，第二下就慢了半拍。'
          :'在铁皮上敲两下，拾音头就能把声音送上短波。台里也敲两下，让人知道有人在听。')];
      case 'help':{
        s.pod=!!c.knocked;
        s.stage='box';
        const backstory=s.pod?'你一回敲，我手里的扳手就慢了半拍。'
          :'有人敲两下铁皮，救援台就回两下。';
        const duty='小鱼每回点名，末尾总空一行。她说，得给没报上名字的人留个地方。';
        const hint='顺车辙找刻着“满”字的记录器。拾音头就从那儿丢的。';
        return [reply('阿满',s.asked?duty:backstory+'小鱼点完名，总空一行给还没回来的人。'),
          reply('阿满',hint)];
      }
      case 'play':
        s.played=true;
        return [reply('旧值班带','……那一行，别急着划掉。手冻僵了，敲第二下得攒口气。再等一声。'),tone('reply')];
      case 'inspect':
        s.stage='nest';
        return [reply('陆寻','两排牙印。原来它想要的是铜丝。瞧，地上还拖着一条，一直伸到窝边。'),
          reply('AEGIS','咬断的是充电线。备用电池还在供电。亮着橙灯的白盒子，就是拾音头。')];
      case 'knock':
        s.method=choice;s.stage='shelter';
        return [tone('knock'),tone('reply'),reply('小鱼','慢半拍的那位，听见没？我也把第二下往后挪了一点。'),
          reply('陆寻','听见了。它一竖耳朵就松了爪。我拿到了，这就往营灯那边走。')];
      case 'wait':
        s.method=choice;s.stage='shelter';
        return [reply('小鱼','……最后一行，先空着。雨还没停。听得见的人，往营灯这边走。'),
          reply('陆寻','它抽走了最后一缕铜丝。我捡起拾音头，没出声。她还在等。')];
      case 'public':
      case 'quiet':{
        const open=choice==='public';
        s.stage='done';s.signal=choice;
        return [tone(open?'beacon':'call'),{type:'reward',id:choice,title:open?'灯下补给':'静频转发'},
          reply('小鱼',open?'一、二……九。九盏灯都亮了！我在天线底下。值班簿上，还差一个名字。'
            :'琥珀灯眨了两下。收到了。来天线底下找我吧，值班簿上还差一个名字。')];
      }
      case 'mark':
        s.marked=true;
        return [tone('knock'),reply('阿满',s.pod?'对，就是这个响动。我听见你在舱里敲的时候，手心全是汗，差点把它扔了。'
          :'嘿，留下两个小坑。往后敲门，我就照你这个节拍敲。')];
      case 'sign':
        s.signed=true;
        return [reply('陆寻','陆寻。大陆的陆，寻人的寻。'),
          reply('小鱼','陆寻，到。笔借我，给下一个人再画一行。咱们……再等一声。')];
      case 'captain':
        s.told=true;
        return [reply('陆寻','沈砚说，如果下面还有人，把他们带回有光的地方。'),
          reply('老林','小鱼给人留一行。我给人留一盏。这门口的灯，往后换班也不关。')];
      default:return [];
    }
  }

  function journal(s,c={}){
    if(s.stage==='new')return s.asked?'谷口的阿满还在等。救援台听不见雨里的敲门声了。':'';
    const start=s.pod?'在谷口拿扳手回敲的，是阿满。':'阿满守着谷口，托我找回拾音头。';
    if(s.stage==='box')return start+(s.played?'旧带里有人说，手冻僵了，敲第二下得攒口气。':'她的记录器摔在车辙旁。');
    if(s.stage==='nest')return start+'断的是充电线。那两排小牙印，把我引向了铜丝窝。';
    const heard=s.method==='knock'?'我故意敲慢了半拍。小鱼也敲慢了半拍。':'我没出声。小鱼念完最后一个名字，还在等。';
    if(!s.signal)return heard+'拾音头拿回来了，只够接一路。';
    const end=s.signal==='public'?'九盏青灯都亮了。灯下能免费修甲充能。':'琥珀灯眨了两下。声饵只用四格电。';
    const note=s.told?'老林把沈砚的嘱托留在了门背后。':s.signed?'小鱼在我名字下又空出一行。'
      :'值班簿的最后一行，在等一个名字。';
    return heard+end+note;
  }

  return {create,view,choose,objective,journal};
})();
if(typeof module!=='undefined')module.exports=ExoValleyStory;
