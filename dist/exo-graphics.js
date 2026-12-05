/* Visual presets never change collisions, interactions or simulation range. */
const ExoGraphics=(()=>{
 const KEY='exo-graphics-v1';
 const presets=Object.freeze({
  standard:Object.freeze({id:'standard',label:'标准',shadows:true,depthPrepass:true,terrainRadius:4,fogFar:4300,treeFar:2800,grassFar:1150,grassDensity:1}),
  low:Object.freeze({id:'low',label:'低 · 优先流畅',shadows:false,depthPrepass:false,terrainRadius:3,fogFar:2200,treeFar:1600,grassFar:650,grassDensity:.3})
 });
 function create(storage){
  let selected='standard',warning='';
  try{const saved=JSON.parse(storage?.getItem(KEY)||'null');if(saved&&Object.hasOwn(presets,saved.preset))selected=saved.preset;}catch{}
  function set(id){if(!Object.hasOwn(presets,id))return false;selected=id;warning='';try{storage?.setItem(KEY,JSON.stringify({preset:id}));}catch{warning='画质已切换，但浏览器未能保存这个选择。';}return true;}
  return {set,presets,get current(){return presets[selected];},get warning(){return warning;}};
 }
 let storage;try{if(typeof localStorage!=='undefined')storage=localStorage;}catch{}
 return Object.assign(create(storage),{create,KEY});
})();
if(typeof module!=='undefined')module.exports=ExoGraphics;
