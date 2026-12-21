// Classic worker shares the same deterministic terrain/collision sources.
importScripts('./exo-depot-data.js?v=20261123-systems110e','./exo-story-route.js?v=20261107-route91','./assets/canyon-v2/canyon-nav.js','./assets/canyon-v2/canyon-flight.js','./exo-canyon-v2.js?v=20261106-landscape87','./exo-room-story-data.js?v=20261110-props1','./exo-facilities.js?v=20261106-lived85','./exo-wreck-world.js?v=20261107-route91','./exo-region-landmark-data.js?v=61','./exo-world-layout.js?v=20261107-route91','./exo-terrain-wilds.js?v=20261219-living114','./exo-training-ground.js?v=20261220-starfall116','./exo-world.js?v=20261220-frame118','./exo-3d.js?v=20261220-frame118');
const geometryModule=import('./exo-terrain-geometry.mjs?v=20261220-frame118');
let jobs=[],busy=false;
onmessage=event=>{jobs=event.data.jobs;run();};
async function run(){
 if(busy||!jobs.length)return;busy=true;const job=jobs.shift();
 try{
  const {terrainGeometry}=await geometryModule;ExoWorld.setCave(job.prefix==='surface'?null:job.prefix);
  const data=Exo3D.mesh(job.x,job.y,job.lod||1,false),geometry=terrainGeometry(data,ExoWorld.elevation,true,true,true),attributes={};
  for(const [name,a] of Object.entries(geometry.attributes))attributes[name]={array:a.array,itemSize:a.itemSize,normalized:a.normalized};
  const index=geometry.index.array,transfer=[index.buffer,...Object.values(attributes).map(a=>a.array.buffer)];
  const lod=data.terrainLOD;
  if(lod<job.lod)jobs=jobs.filter(j=>j.x!==job.x||j.y!==job.y||j.prefix!==job.prefix||j.lod<lod||j.lod>job.lod);
  postMessage({key:job.key,lod,attributes,index},transfer);geometry.dispose();Exo3D.releaseMeshes(new Set());
 }catch(error){postMessage({key:job.key,error:String(error)});}
 busy=false;setTimeout(run,0);
}
