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
    shelter:['shelter','把拾音头带到临时营灯。两个插口只能接一个，拿不准就先问问阿满和小鱼。']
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
          ?'舱里回敲的，是你吧？我是阿满。小兽叼走了拾音头。下一个人再敲，我就听不见了。'
          :'叫我阿满，码头修舱门的。雨一大，隔着门喊破嗓子也没用。偏偏小兽叼走了救援台的拾音头。';
        const clue='我得守住谷口。你能帮我把拾音头找回来吗？白色小盒子，带一盏橙灯。';
        return say('阿满',s.asked?clue:hello,option('help','帮阿满找拾音头'),
          ...(s.asked?[]:[option('ask',c.knocked?'回我那两下的是你吗？':'拾音头怎么救人？')]));
      }
      if(!linked){
        const tip={box:'我追那小贼，摔了个屁股墩儿。沿车辙找找，我的记录器还躺在那儿呢。',
          nest:'别跟它抢。铜丝给它，白盒子给我。你慢慢靠近，瞧它耳朵朝哪儿转。',
          shelter:'我想接静频。声饵往远处投，别让大兽摸到窝边。唉，刚才我还骂它是个小贼。'};
        return say('阿满',tip[s.stage]);
      }
      if(s.marked)return say('阿满','瞧，扳手上这两个小坑。敲第一下没人应，我就摸摸第二个，再等一声。');
      const report=open?'九盏灯，隔着雨也数得清。往后我接人，领他们绕开那只窝。'
        :'八格电，够放两回声饵。头一回把大兽引离窝边，再一回留给走得慢的人。';
      return say('阿满',(c.repaired>0?'你修的路灯也亮了。':'')+report,option('mark','在扳手上敲两下'));
    }
    if(id==='box'){
      if(s.stage==='new')return say('AEGIS','盖子上刻着一个“满”字。先问问谷口那位穿橙色外套的机修工。');
      if(s.stage!=='box')return say('AEGIS',s.played?'带子快转完了，阿满才报出名字。值班员一直没关台。'
        :s.method?'充电线留在原处。拾音头已经取回。':'充电线上有两排细齿印。循着散落的铜丝，去窝边找橙光。');
      return say('AEGIS',s.played?'带尾有个声音在说“我叫阿满”。我撤掉了“回声”的标记。'
        :s.pod?'旧带上也有一段“回声”。跟你在舱里听到的一样，第二下慢了半拍。'
          :'值班带上有两组敲击。我把后一组标成了回声。可第二下慢了半拍。',
        option('inspect','掀盖检查断线'),...(s.played?[]:[option('play','倒回旧值班带')]));
    }
    if(id==='nest'){
      if(s.stage==='new')return say('陆寻','它把铜丝绕成圈，护着个白盒子。谷口那位机修工，找的是这个吗？');
      if(s.stage==='box')return say('陆寻','橙灯还在闪。先去看一眼路边的记录器，弄清这根线通到哪儿。');
      if(s.method){
        if(linked)return say('陆寻',open?'灯亮了，走这条路的人会多起来吧。嘘，我轻点儿。'
          :'歇着吧，小家伙。下回投声饵，我往远处扔。');
        return say('陆寻',slow?'又歪头了。你也记得那个慢半拍的声音？':'你慢慢盘。铜丝给你，拾音头归我。');
      }
      return say('AEGIS','小兽咬着铜丝。短波里，小鱼在点名。每隔几个名字，拾音头就传来一声细叫。',
        option('knock','敲两下，第二下慢半拍'),option('wait','不出声，听完点名'));
    }
    if(id==='shelter'){
      if(linked)return say('AEGIS',objective(s).text);
      if(!s.method)return say('陆寻','搪瓷杯边有两个空插口。'+(s.stage==='new'?'先回谷口问问阿满。':objective(s).text));
      return say('小鱼','我想接公频，给没电的人亮九盏灯。阿满想接静频，用声饵护住小窝。接头只能压一次。',
        option('public','左 · 公频，免费修甲充电'),option('quiet','右 · 静频，声饵 8 → 4 格'));
    }
    if(id==='fish'){
      if(!linked){
        const tip={new:'救援台，小鱼。谷口那条线断了。见到守在旧舱门旁的阿满，替我问一声。',
          box:'车辙旁那台记录器里，有我头一回值夜班的录音。差一点，我就关早了。',
          nest:'听见了吗？我停下来等人答到，耳机里就响一声。替我去窝边看一眼。',
          shelter:'我想接公频。有人走到这儿，短波机早没电了。我就是喊哑了，他们也只能看灯。'};
        return say('小鱼',tip[s.stage]);
      }
      const greeting=slow?'慢半拍的那位，我认得。':'我点完名没关台。你听到最后了？';
      if(!s.signed)return say('小鱼',greeting+(open?'数清九盏灯，离进门还差几步。':'灯闪两下，我只敢记个信号。')+
        '见到你，才敢记名字。',option('sign','签下名字 · 陆寻'));
      if(readLamp(c,3))return say('小鱼','陆寻，那张烧水的纸条没写最后等到了谁。我值夜班，就照着再烧一壶。');
      if(readLamp(c,2))return say('小鱼','陆寻，红围巾的事，我也只在录音里听过。谁拿走的？失物簿上那一栏还空着。');
      if(readLamp(c,1))return say('小鱼','陆寻，你看过那辆车的清单吧？十七张折叠床。我总想，司机自己坐哪儿？');
      return say('小鱼',open?'陆寻，九盏灯，隔着雨能看清几盏？下回有人问路，我想报个准数。'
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
        return [reply('阿满',c.knocked?'是我。都要收扳手了，铁皮忽然响了。手一哆嗦，回你的第二下就慢了半拍。'
          :'隔着两层铁皮，喊也白喊。贴上拾音头，连指甲刮门的动静都能传回台里。')];
      case 'help':{
        s.pod=!!c.knocked;
        s.stage='box';
        const backstory=s.asked?'':s.pod?'你一回敲，我手里的扳手就慢了半拍。'
          :'有人敲两下铁皮，救援台就回两下。';
        return [reply('阿满',backstory+'小鱼点完名，总空一行。那年我就签在那儿。'),
          reply('阿满','顺车辙找刻着“满”字的记录器。听听旧带子，就知道我为啥守着这道门了。')];
      }
      case 'play':
        s.played=true;
        return [reply('旧值班带','……别关台。手冻僵了，敲第二下得攒口气。那一行空着，再等一声。'),tone('reply')];
      case 'inspect':
        s.stage='nest';
        return [reply('陆寻',s.played?'原来阿满也等过别人来开门。咦，这截铜丝上有两排小牙印。'
          :'两排牙印。小家伙叼走盒子，是看中了这根铜丝？'),
          reply('AEGIS','咬断的是充电线。备用电池还在供电。沿铜丝找橙灯，白盒子就是拾音头。')];
      case 'knock':
        s.method=choice;s.stage='shelter';
        return [tone('knock'),tone('reply'),reply('小鱼','第二下慢半拍……我也照着敲了。刚才那一声细的，也是你吗？'),
          reply('陆寻','是小兽在叫。它歪头听你回敲，嘴一松，拾音头就滚到我脚边了。')];
      case 'wait':
        s.method=choice;s.stage='shelter';
        return [reply('小鱼','……最后一行，先空着。我不关台。刚才那一声，能再来一遍吗？'),
          reply('陆寻','我没出声。看清了，是小兽在叫。它把铜丝盘进窝里，拾音头滚了出来。')];
      case 'public':
      case 'quiet':{
        const open=choice==='public';
        s.stage='done';s.signal=choice;
        return [tone(open?'beacon':'call'),{type:'reward',id:choice,title:open?'灯下补给':'静频转发'},
          reply('小鱼',open?'一、二……九！过窝边的人，脚步放轻点。天线底下，等你来签名字。'
            :'琥珀灯眨了两下。声饵往远处投，路上我盯着。来天线底下签名字吧。')];
      }
      case 'mark':
        s.marked=true;
        return [tone('knock'),reply('阿满',s.pod?'听你在舱里敲，才知道门外的人手也会抖。说好了，敲两下，慢点也等。'
          :'当年我在门里，冻得攥不住拳头。换我在门外了。说好了，敲两下，慢点也等。')];
      case 'sign':
        s.signed=true;
        return [reply('陆寻','陆寻。大陆的陆，寻人的寻。'),
          reply('小鱼',s.played?'陆寻，到。阿满签完也没放下笔。来，给下一个人留一行。再等一声。'
            :'陆寻，到。笔借我，给下一个人再画一行。咱们……再等一声。')];
      case 'captain':
        s.told=true;
        return [reply('陆寻','沈砚说，如果下面还有人，把他们带回有光的地方。'),
          reply('老林',s.signal==='public'?'九盏灯领到营地。我这儿再留一盏，照着门槛。你去接人，开门的事归我。'
            :'营灯只闪两下，我这门口就留一盏长亮的。敲慢点也行，我等着。')];
      default:return [];
    }
  }

  function journal(s,c={}){
    if(s.stage==='new')return s.asked?'谷口的阿满还在等。救援台听不见雨里的敲门声了。':'';
    const start=s.pod?'在谷口拿扳手回敲的，是阿满。':'阿满守着谷口，托我找回拾音头。';
    const tape=s.played?'旧带里，第二下敲击过后，才听见那句“我叫阿满”。':'';
    if(s.stage==='box')return start+(tape||'她的记录器摔在车辙旁。');
    if(s.stage==='nest')return (tape||start)+'断的是充电线。两排小牙印，把我引向了铜丝窝。';
    const heard=s.method==='knock'?'小鱼也敲慢了半拍。小兽歪头听，松了口。':'我没出声。小鱼等来一声细叫，是小兽。';
    if(!s.signal)return heard+'该给没电的人引路，还是把大兽引离窝边？';
    const end=s.signal==='public'?'九盏青灯都亮了。灯下能免费修甲充能。':'琥珀灯眨了两下。声饵只用四格电。';
    const note=s.signed?'我名字下面，又空出一行。':'值班簿的最后一行，在等一个名字。';
    return heard+end+note+(s.marked?'阿满的扳手上，多了两个小坑。':'')+
      (s.told?'老林把沈砚的嘱托留在了门背后。':'');
  }

  return {create,view,choose,objective,journal};
})();
if(typeof module!=='undefined')module.exports=ExoValleyStory;
