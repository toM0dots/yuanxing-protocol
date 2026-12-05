import assert from 'node:assert/strict';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {createDepthPrepass} from '../dist/exo-depth-prepass.mjs';
import {applyPackedPBR} from '../dist/exo-packed-materials.mjs';
import {createInstanceCuller,useIdentityBatchTransform} from '../dist/exo-render-optimization.mjs';
const prepass=createDepthPrepass(),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100);
scene.background=new T.Color(0x123456);
const geometry=new T.BoxGeometry(),solid=new T.MeshStandardMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}),opaque=new T.Mesh(geometry,solid),glow=new T.Mesh(geometry,new T.MeshBasicMaterial({transparent:true,depthWrite:false}));
scene.add(opaque,glow);glow.layers.set(2);camera.layers.enable(2);
const particle=solid.clone();particle.userData.skipDepthPrepass=true;assert.equal(prepass.depthFor(particle),null);assert.equal(prepass.depthFor(glow.material),null);
const depth=prepass.depthFor(solid);assert.equal(depth.side,solid.side);assert.equal(depth.polygonOffsetFactor,-1);assert.equal(depth.colorWrite,false);
assert.equal(depth.polygonOffset,true);assert.equal(depth.polygonOffsetUnits,4,'early depth is biased away to prevent self-rejection');
assert.equal(solid.polygonOffsetUnits,0,'the original color pass retains exact depth');
const plainDepth=prepass.depthFor(new T.MeshStandardMaterial());assert.equal(plainDepth.polygonOffsetFactor,1);assert.equal(plainDepth.polygonOffsetUnits,4);
for(const throwAt of [0,1,2]){
 let passes=0,clears=0;
 const renderer={autoClear:true,shadowMap:{autoUpdate:true,needsUpdate:true},info:{autoReset:true,reset(){}},setClearColor(){},clear(){clears++;},render(){
  passes++;if(passes===1){assert.equal(opaque.material,depth);assert.equal(glow.layers.mask,0);assert.equal(this.shadowMap.autoUpdate,false);assert.equal(this.shadowMap.needsUpdate,false);}
  else{assert.equal(opaque.material,solid);assert.equal(glow.layers.mask,4);assert.equal(this.shadowMap.autoUpdate,true);}
  if(passes===throwAt)throw new Error('test failure');
 }};
 if(throwAt)assert.throws(()=>prepass.render(renderer,scene,camera));else prepass.render(renderer,scene,camera);
 assert.equal(clears,1);assert.equal(opaque.material,solid);assert.equal(glow.layers.mask,4);assert.equal(renderer.autoClear,true);assert.equal(renderer.shadowMap.autoUpdate,true);assert.equal(renderer.shadowMap.needsUpdate,true);assert.equal(renderer.info.autoReset,true);assert.equal(scene.background.getHex(),0x123456);
}
const packed=new T.Texture();packed.userData.normalRough=true;
const material=new T.MeshStandardMaterial({normalMap:packed,roughnessMap:packed});material.onBeforeCompile=s=>s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=max(.68,roughnessFactor);');
applyPackedPBR(material);let shader={fragmentShader:T.ShaderLib.standard.fragmentShader,vertexShader:T.ShaderLib.standard.vertexShader};material.onBeforeCompile(shader);
assert(shader.fragmentShader.includes('roughness*packedNormalRough.a'));assert(shader.fragmentShader.includes('roughnessFactor=max(.68,roughnessFactor)'));
assert(!shader.fragmentShader.includes('texture2D( normalMap, vNormalMapUv )'));assert(shader.fragmentShader.includes('packedNormalRough.xyz * 2.0 - 1.0'));
useIdentityBatchTransform(material);shader={fragmentShader:T.ShaderLib.standard.fragmentShader,vertexShader:T.ShaderLib.standard.vertexShader};material.onBeforeCompile(shader);assert(shader.vertexShader.includes('mat4 batchingMatrix=mat4(1.0)'));assert(shader.fragmentShader.includes('roughness*packedNormalRough.a'));
// View and light volumes are disjoint here: an offscreen caster still enters
// the shadow draw, but its vertices are absent from the expensive color pass.
const instances=new T.InstancedMesh(geometry,solid,3);scene.add(instances);const transform=new T.Matrix4();
for(const [i,z] of [-20,20,-40].entries())instances.setMatrixAt(i,transform.makeTranslation(0,0,z));instances.instanceMatrix.needsUpdate=true;
const lightCamera=new T.PerspectiveCamera(60,1,.1,100);lightCamera.lookAt(0,0,1);lightCamera.updateMatrixWorld();
const lightFrustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(lightCamera.projectionMatrix,lightCamera.matrixWorldInverse));
const culler=createInstanceCuller(true);culler.prepare(camera);assert.deepEqual(culler.cull(instances,lightFrustum),{source:3,visible:2});assert.equal(instances.castShadow,false);
assert.equal(instances.frustumCulled,false,'stale aggregate bounds cannot hide a restored instance');
const shadow=culler.shadowFor(instances);assert.equal(shadow.count,1);shadow.getMatrixAt(0,transform);assert.equal(transform.elements[14],20);assert.equal(shadow.castShadow,true);
shadow.onBeforeRender();assert.equal(shadow.count,0);shadow.onAfterRender();assert.equal(shadow.count,1);
const version=instances.instanceMatrix.version;culler.cull(instances,lightFrustum);assert.equal(instances.instanceMatrix.version,version,'unchanged transforms do not upload every frame');
camera.lookAt(0,0,1);culler.prepare(camera);culler.cull(instances,null);assert.equal(instances.count,1);instances.getMatrixAt(0,transform);assert.equal(transform.elements[14],20);assert.equal(shadow.visible,false);
instances.count=1;instances.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,35));instances.instanceMatrix.needsUpdate=true;culler.cull(instances,lightFrustum);shadow.getMatrixAt(0,transform);assert.equal(transform.elements[14],35,'new streamed transforms reach shadows');
console.log('PASS: original opaque materials and transparent layers restored in both render passes and on errors; original normal/roughness equations share one fetch; static batch identity transforms; independent camera/light visibility and streamed shadow restoration.');
