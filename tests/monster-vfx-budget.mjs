import assert from 'node:assert/strict';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {createCreatureLayer} from '../dist/exo-creatures.mjs';
export function scenario(){
 const enemies=Array.from({length:4},(_,i)=>({id:i+1,level:i+1,x:8800+i*130,y:8750,hp:100,max:100,state:'chase',vx:0,vy:0,distance:0,action:{kind:['spit','charge','mortar','shockwave'][i],phase:'windup',duration:1,time:.4,from:{x:8800+i*130,y:8750},target:{x:9000,y:9000}}}));
 return {enemies,hazards:[{kind:'impact',x:9000,y:9000,radius:110,delay:.55,total:1.25,owner:3,from:{x:9060,y:8750}},{kind:'pool',x:9100,y:8950,radius:80,ttl:2,owner:3},{kind:'shockwave',x:9190,y:8750,radius:130,maxRadius:260}],bolts:Array.from({length:8},(_,i)=>({enemy:true,kind:i<3?'spit':'volley',owner:i<3?1:4,level:i<3?1:4,x:8800+i*55,y:8880,z:65,age:.2,vx:0,vy:220})),enemyFX:['acidImpact','chargeImpact','sporeImpact','slam','pounceImpact','volleyImpact'].map((kind,i)=>({kind,level:[1,2,3,4,1,4][i],x:8800+i*65,y:9000,z:5,seed:i,total:1.05,ttl:.8}))};
}
export function measure(create){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),layer=create(scene),state=scenario(),u={x:9000,y:9000},times=[];camera.position.set(9300,350,9400);camera.lookAt(9000,60,8850);camera.updateMatrixWorld();let draws=0,instances=0;
 for(let i=0;i<720;i++){const t=i/60;for(const e of state.enemies)e.action.time=.1+(i%60)/70;state.hazards[0].delay=.15+(i%60)/60;state.hazards[2].radius=15+(i%60)*3.8;
  const start=performance.now();layer.update(state,u,t,()=>0,camera);const elapsed=performance.now()-start;if(i>=120)times.push(elapsed);draws=Math.max(draws,layer.effectDraws);instances=Math.max(instances,layer.activeInstances||0);
 }
 times.sort((a,b)=>a-b);const stats={medianMs:+times[Math.floor(times.length*.5)].toFixed(3),p95Ms:+times[Math.floor(times.length*.95)].toFixed(3),effectDraws:draws,peakInstances:instances};layer.dispose();return stats;
}
if(process.argv.includes('--compare')){const before=await import('file:///private/tmp/exo-creatures-before-v57.mjs');console.log(JSON.stringify({before:measure(before.createCreatureLayer),after:measure(createCreatureLayer)}));}
else if(process.argv.includes('--baseline'))console.log(JSON.stringify(measure(createCreatureLayer)));
else {
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),layer=createCreatureLayer(scene),state=scenario(),u={x:9000,y:9000};camera.lookAt(0,0,-1);camera.updateMatrixWorld();
 let count;
 for(const reduced of [false,true]){layer.update(state,u,1,()=>0,camera,reduced);if(!reduced)count=layer.activeInstances;else assert(layer.activeInstances<count,'reduced mode lowers particle workload');assert(layer.effectDraws<=8);assert(layer.activeInstances<=848);
  scene.traverse(o=>{if(o.isInstancedMesh){assert(o.count<=o.instanceMatrix.count);assert(o.instanceMatrix.array.every(Number.isFinite));}if(o.name==='Enemy attack warnings')assert(o.children[0].geometry.drawRange.count>0,'essential danger warnings survive reduced mode');});
 }
 const warning=scene.getObjectByName('Enemy attack warnings').children[0],buffers=warning.geometry;
 // The visible shockwave edge must follow the damaging wave on uneven terrain.
 state.enemies=[];state.bolts=[];state.enemyFX=[];state.hazards=[{kind:'shockwave',x:9000,y:9000,radius:160,maxRadius:260}];const ground=(x,z)=>x*.012+z*.007;
 layer.update(state,u,2,ground,camera,true);const p=buffers.attributes.position;let outer=0;for(let i=0;i<buffers.drawRange.count;i++){assert(Math.abs(p.getY(i)-ground(p.getX(i),p.getZ(i))-4)<.002);outer=Math.max(outer,Math.hypot(p.getX(i)-9000,p.getZ(i)-9000));}assert(Math.abs(outer-160)<.002,'shockwave outline matches collision radius');
 layer.update({enemies:[],hazards:[],bolts:[],enemyFX:[]},u,4,()=>0,camera);assert.equal(layer.effectDraws,0);assert.equal(warning.geometry,buffers);assert.equal(layer.count,0);layer.dispose();assert.equal(scene.children.length,0);
 console.log('PASS: bounded enemy effects, reduced particle workload, retained danger warnings, terrain-following shockwave radius, reused buffers and cleanup.');
}
