import assert from 'node:assert/strict';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {createPlayerWeaponLayer} from '../dist/exo-player-weapons.mjs';
const scene=new T.Scene(),camera=new T.PerspectiveCamera(),layer=createPlayerWeaponLayer(scene),u={x:0,y:0};camera.position.set(100,200,300);camera.lookAt(0,0,0);camera.updateMatrixWorld();
const buffers=layer.group.children.map(m=>m.geometry),capacity=layer.allocated;
const state={bolts:Array.from({length:18},(_,i)=>({x:i*12,y:30,age:.12,vx:820,vy:0})),missiles:Array.from({length:36},(_,i)=>({id:i,x:i*10,y:100,z:180,age:.4,angle:.7,pitch:.3,delay:0,trail:Array.from({length:12},(_,j)=>({x:i*10-j*3,y:100-j*2,z:180-j,age:.4-j*.018}))})),weaponFX:Array.from({length:24},(_,i)=>({kind:['blast','hit','slashHit'][i%3],x:i*10,y:60,z:180,seed:i,total:.95,ttl:.7}))};
let full;
for(const reduced of [false,true]){
 layer.update(state,u,.4,()=>0,null,true,null,camera,reduced);
 if(!reduced)full=layer.activeInstances;else assert(layer.activeInstances<full,'reduced effects actually lower the particle workload');
 assert(layer.draws<=8);assert.equal(layer.allocated,capacity);assert.equal(capacity,848);
 for(const m of layer.group.children){if(!m.isInstancedMesh)continue;assert(m.count<=m.instanceMatrix.count);assert(m.instanceMatrix.array.every(Number.isFinite));assert(m.geometry.attributes.effectAlpha.array.every(a=>Number.isFinite(a)&&a>=0&&a<=1));}
}
layer.update({bolts:[],missiles:[],weaponFX:[]},u,5,()=>0,null,false,null,camera);assert.equal(layer.activeInstances,0);assert.equal(layer.draws,0);assert(layer.group.children.every((m,i)=>m.geometry===buffers[i]),'all buffers survive effect bursts and expiry');
layer.update({weaponFX:[{kind:'blast',x:5000,y:5000,total:1,ttl:.9}]},u,6,()=>0,null,true,null,camera);assert.equal(layer.draws,0,'distant effects are culled');
layer.dispose();assert(!scene.children.includes(layer.group));
console.log(`PASS: dense overlapping salvos and impacts remain within ${capacity} fixed instances and 8 effect draws; finite aerial transforms, reduced workload, reused buffers, distance culling and cleanup.`);
