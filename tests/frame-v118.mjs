import assert from 'node:assert/strict';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {joinOpaqueDraws} from '../dist/exo-render-optimization.mjs';
import {createFrameMeter,frameSummary} from '../dist/exo-frame-meter.mjs';
import {createHardwareShadows} from '../dist/exo-hardware-shadows.mjs';
const renderer={coordinateSystem:T.WebGLCoordinateSystem};
const camera=new T.PerspectiveCamera(57,16/9,.1,300);
const sun=new T.OrthographicCamera(-8,8,6,-6,.1,120);
sun.position.set(0,12,3);sun.lookAt(0,0,-12);sun.updateMatrixWorld();
const surface=new T.MeshStandardMaterial(),depth=new T.MeshDepthMaterial();
function submitted(batch,cam){
 if(cam===sun)batch.onBeforeShadow(renderer,batch,camera,sun,batch.geometry,depth);
 else batch.onBeforeRender(renderer,null,cam,batch.geometry,surface);
 const elements=[],step=batch.geometry.index?.array.BYTES_PER_ELEMENT||1;
 for(let j=0;j<batch._multiDrawCount;j++){
  const start=batch._multiDrawStarts[j]/step;
  for(let k=0;k<batch._multiDrawCounts[j];k++)elements.push(start+k);
 }
 return elements.sort((a,b)=>a-b);
}
for(const index of [false,true]){
 const shape=new T.BoxGeometry(),g=index?shape:shape.toNonIndexed();
 const build=()=>{
  const b=new T.BatchedMesh(48,48*g.attributes.position.count,index?48*g.index.count:0,surface);
  for(let j=0;j<48;j++){
   b.addGeometry(g);
   b.setMatrixAt(j,new T.Matrix4().makeTranslation(j%8-4,Math.floor(j/8)-3,-8-j/4));
  }
  return b;
 };
 const ref=build(),batch=joinOpaqueDraws(build());
 for(let i=0;i<32;i++){
  camera.position.x=i===0?0:12*Math.cos(i);camera.updateMatrixWorld();
  for(let j=0;j<48;j++)for(const obj of [ref,batch])obj.setVisibleAt(j,i===0||(i+j)%9!==0);
  for(const cam of [sun,camera]){
   assert.deepEqual(submitted(batch,cam),submitted(ref,cam),'camera or shadow coverage changed');
   if(i===0&&cam===camera){assert.equal(ref._multiDrawCount,48);assert.equal(batch._multiDrawCount,1);}
  }
 }
 ref.dispose();batch.dispose();g.dispose();shape.dispose();
}
const scene=new T.Scene(),hidden=new T.Mesh(new T.BoxGeometry(),surface);
scene.add(hidden);hidden.visible=false;
const shadow=createHardwareShadows(new T.DirectionalLight());
shadow.prepare(scene);
assert(!surface.customProgramCacheKey().includes('hardware-pcf'));
shadow.prepare(scene,null,true);
assert(surface.customProgramCacheKey().includes('hardware-pcf'));
shadow.dispose();
assert.equal(createFrameMeter(false),null);
assert.equal(frameSummary([]),null);
const summary=frameSummary([...Array(18).fill(20),60,180]);
assert.equal(summary.p95,60);
assert.equal(summary.fps,1000/30);
globalThis.document={createElement:()=>({style:{},setAttribute(){}})};
const meter=createFrameMeter(true);
let label;
const parent={append(item){label=item;item.parentNode=this;}};
const stats={width:998,height:561,quality:'standard'};
for(let i=0;i<60;i++)meter.frame(parent,1000+i*20,stats);
assert.match(label.textContent,/50.0 FPS.*P95 20 ms.*998×561/);
meter.reset();assert.equal(label.hidden,true);
meter.frame(parent,96000,stats);meter.frame(parent,96040,stats);
assert.match(label.textContent,/25.0 FPS/);
meter.frame(parent,99000,{...stats,width:1120});assert.equal(label.hidden,true);
console.log('Joined armor commands match every selected index for both cameras. Frame intervals and hidden material preparation passed.');
