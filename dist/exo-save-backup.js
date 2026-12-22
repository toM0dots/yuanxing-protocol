/* An explicit, lossless save bundle. No unrelated site storage is exported.
   A write-ahead journal restores the entire previous bundle after interruption. */
const ExoSaveBackupLib=(()=>{
 const FORMAT='yuanxing-protocol-save',JOURNAL='exo-save-transaction-v1',MAX_BYTES=2*1024*1024;
 const keys=Object.freeze(['exo-campaign-v1','exo-expedition-v1','exo-lamps-v1','exo-things-v1','exo-field-story-v1','exo-survey-v1','exo-east-v1','exo-armory-v1','exo-facilities-v1','exo-fire-control-v1','exo-terrain-course-v2','exo-opening-v1','exo-discoveries-v1','exo-comfort-v1','exo-view-v1','exo-quiet-hud-v1','exo-calibration-v1','exo-graphics-v1','exo-sound','exo-valley-v1']);
 const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
 function safe(v,depth=0,budget={n:0}){if(++budget.n>80000||depth>24)throw Error('备份内容过大或层级过深。');if(typeof v==='string'&&/[<>]/.test(v))throw Error('备份含有不支持的文本。');if(typeof v==='number'&&!Number.isFinite(v))throw Error('备份含有无效数字。');if(v&&typeof v==='object')for(const [k,x] of Object.entries(v)){if(['__proto__','prototype','constructor'].includes(k))throw Error('备份含有无效字段。');safe(x,depth+1,budget);}}
 function entries(value,validate=true){
  if(!object(value)||Object.keys(value).some(k=>!keys.includes(k)))throw Error('文件含有不属于本游戏的存档。');
  const out={};for(const k of keys){const raw=value[k]??null;out[k]=raw;if(raw===null)continue;if(typeof raw!=='string')throw Error('存档格式不正确。');if(!validate)continue;
   if(k==='exo-view-v1'){if(!['first','third'].includes(raw))throw Error('视角设置无效。');continue;}
   if(k==='exo-quiet-hud-v1'||k==='exo-sound'){if(!['on','off'].includes(raw))throw Error('界面设置无效。');continue;}
   let v;try{v=JSON.parse(raw);}catch{throw Error('有一项存档已损坏：'+k);}safe(v);if(k==='exo-discoveries-v1'){if(!Array.isArray(v)||!v.every(x=>Number.isInteger(x)&&x>=0&&x<6))throw Error('发现记录无效。');continue;}if(!object(v))throw Error('存档内容不完整：'+k);if(k==='exo-graphics-v1'&&!['standard','low'].includes(v.preset))throw Error('画质设置无效。');
   if(['exo-campaign-v1','exo-expedition-v1','exo-things-v1','exo-survey-v1','exo-east-v1','exo-valley-v1'].includes(k)&&v.version!==1)throw Error('这份存档需要不同版本的游戏。');
   if(k==='exo-east-v1'&&typeof ExoEast!=='undefined'&&!ExoEast.restore(raw))throw Error('东支井的记录不完整。');
   const arrays={'exo-campaign-v1':['done','scanned'],'exo-expedition-v1':['earned','read'],'exo-survey-v1':['calibrated','carrying','installed','visited'],'exo-armory-v1':['owned'],'exo-lamps-v1':['fixed','caches'],'exo-field-story-v1':['heard'],'exo-terrain-course-v2':['ids'],'exo-fire-control-v1':['logs']};
   for(const field of arrays[k]||[])if(v[field]!==undefined&&!Array.isArray(v[field]))throw Error('存档列表无效：'+field);
   if(k==='exo-things-v1')for(const field of ['changes','added','flags'])if(!object(v[field]))throw Error('物件存档不完整。');
   if(k==='exo-opening-v1'&&!['power','listen','knock','reply','release','escape','done'].includes(v.stage))throw Error('序章存档无效。');
  }return out;
 }
 function parse(text){if(typeof text!=='string'||text.length>MAX_BYTES)throw Error('请选择小于 2 MB 的游戏备份文件。');let v;try{v=JSON.parse(text);}catch{throw Error('无法读取这个文件。请选择游戏下载的 JSON 备份。');}safe(v);if(!object(v)||v.format!==FORMAT||v.version!==1||!object(v.entries))throw Error('这不是支持的远星协议备份。');if(!keys.some(k=>v.entries[k]!=null))throw Error('这份备份没有存档。');const parsed={...v,entries:entries(v.entries)};if(!Object.hasOwn(v.entries,'exo-valley-v1'))delete parsed.entries['exo-valley-v1'];return parsed;}
 function create(storage){
  let blocked=false,error='',importing=false;
  const read=()=>Object.fromEntries(keys.map(k=>[k,storage.getItem(k)]));
  const replace=data=>{for(const k of keys)storage.removeItem(k);for(const k of keys)if(data[k]!==null)storage.setItem(k,data[k]);};
  function recover(){
   let raw;try{raw=storage.getItem(JOURNAL);}catch{error='浏览器暂时不允许保存。';return !blocked;}
   if(!raw){blocked=false;return true;}
   try{const j=JSON.parse(raw);if(j.stage==='committed'){try{storage.removeItem(JOURNAL);}catch{}blocked=false;return true;}if(j.stage!=='applying')throw Error('unknown transaction');const before=entries(j.before,false);if(!Object.hasOwn(j.before,'exo-valley-v1'))before['exo-valley-v1']=storage.getItem('exo-valley-v1');replace(before);storage.removeItem(JOURNAL);blocked=false;error='';return true;}
   catch{blocked=true;error='上次导入没有完成。请先恢复原存档，再继续游戏。';return false;}
  }
  function bundle(overrides={}){const data={...read(),...overrides};entries(data);return {format:FORMAT,version:1,createdAt:new Date().toISOString(),build:'east120',entries:data};}
  function restore(input){
   if(blocked)throw Error(error);const parsed=typeof input==='string'?parse(input):parse(JSON.stringify(input)),before=read();importing=true;
   try{storage.setItem(JOURNAL,JSON.stringify({stage:'applying',before}));}catch{importing=false;throw Error('浏览器空间不足或禁止写入。原存档没有改变。');}
   try{replace({...before,...parsed.entries});storage.setItem(JOURNAL,JSON.stringify({stage:'committed',before}));try{storage.removeItem(JOURNAL);}catch{}return parsed;}
   catch{const recovered=recover();importing=false;throw Error(recovered?'导入未完成，已恢复原存档。请释放浏览器空间后重试。':error);}
  }
  function recoveryBundle(){const j=JSON.parse(storage.getItem(JOURNAL)||'null');return j?.before?{format:FORMAT,version:1,createdAt:new Date().toISOString(),entries:entries(j.before,false)}:bundle();}
  recover();return {keys,parse,bundle,restore,recover,recoveryBundle,get blocked(){return blocked;},get error(){return error;},get importing(){return importing;}};
 }
 return {create,parse,keys,JOURNAL,MAX_BYTES};
})();
const ExoSaveBackup=(()=>{if(typeof window==='undefined')return null;let storage;try{storage=window.localStorage;}catch{}return ExoSaveBackupLib.create(storage||{getItem(){return null;},setItem(){throw Error('storage unavailable');},removeItem(){throw Error('storage unavailable');}});})();
if(typeof module!=='undefined')module.exports=ExoSaveBackupLib;
