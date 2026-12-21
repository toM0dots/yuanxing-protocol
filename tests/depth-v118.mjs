import assert from 'node:assert/strict';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {createDepthPrepass} from '../dist/exo-depth-prepass.mjs';
import {createHardwareShadows} from '../dist/exo-hardware-shadows.mjs';
import {createFieldLampBatch} from '../dist/exo-field-lamps.mjs';

const scene=new T.Scene(),sun=new T.DirectionalLight(),camera=new T.PerspectiveCamera(60,1,.1,3000);
camera.position.set(0,130,360);camera.lookAt(0,40,0);camera.updateMatrixWorld();
const lamps=createFieldLampBatch();
for(let i=0;i<24;i++)lamps.add({x:i*36-414,y:0,z:10,height:58,seed:i});
const root=lamps.finish(),solid=new T.MeshStandardMaterial({map:new T.Texture()});
const occluder=new T.Mesh(new T.BoxGeometry(),solid);
occluder.castShadow=sun.castShadow=true;
const hero=occluder.clone();hero.material=solid.clone();hero.material.userData.skipDepthPrepass=true;
scene.add(sun,occluder,hero,root);scene.updateMatrixWorld();
const prepass=createDepthPrepass(),shadows=createHardwareShadows(sun);
const cutout=solid.clone();cutout.alphaTest=.35;
assert.equal(prepass.depthFor(cutout).map,cutout.map);
assert.equal(prepass.depthFor(solid).map,null);
const original=root.children.map(o=>({o,material:o.material,layers:o.layers.mask,cast:o.castShadow}));
let frame=0,passes=0,walks=0,worldUpdates=0;
const walk=scene.traverseVisible.bind(scene),update=scene.updateMatrixWorld.bind(scene);
scene.traverseVisible=fn=>{walks++;walk(fn);};
scene.updateMatrixWorld=force=>{worldUpdates++;update(force);};
const renderer={
 coordinateSystem:T.WebGLCoordinateSystem,
 autoClear:true,shadowMap:{autoUpdate:true,needsUpdate:true},info:{autoReset:true,reset(){}},clear(){},
 render(s){
  if(s.matrixWorldAutoUpdate)s.updateMatrixWorld();
  const early=++passes%2===1;
  assert.equal(this.shadowMap.autoUpdate,!early);
  assert.equal(this.shadowMap.needsUpdate,!early);
  assert.equal(occluder.material,early?prepass.depthFor(solid):solid);
  assert.equal(occluder.matrixWorld.elements[12],frame);
  assert.equal(hero.layers.mask,early?0:1);
  for(const {o,material,layers,cast} of original){
   assert.equal(o.layers.mask,early?0:layers);
   assert.equal(o.material,material);
   assert.equal(o.castShadow,cast);
  }
 }
};
let saved=0;
for(const {o} of original)if(o.isBatchedMesh&&prepass.depthFor(o.material)){
 o.onBeforeRender(renderer,scene,camera,o.geometry,o.material);
 for(let i=0;i<o._multiDrawCount;i++)saved+=o._multiDrawCounts[i]/3;
}
assert(saved>20000);
for(frame=1;frame<=3;frame++){
 occluder.position.x=frame;
 prepass.render(renderer,scene,camera,shadows);
 assert.equal(scene.matrixWorldAutoUpdate,true);
 assert.equal(walks,frame);assert.equal(worldUpdates,frame);assert.equal(passes,frame*2);
}
const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};
solid.onBeforeCompile(shader);
assert(shader.fragmentShader.includes('exoDirectionalShadow( directionalLightShadow.shadowMapSize,'));
assert.equal(shader.uniforms.exoSunDepth.value,sun.shadow.map.depthTexture);
prepass.dispose();shadows.dispose();lamps.dispose();
console.log('Depth and shadow pass checks passed. The 24-lamp test scene skipped '+saved+' duplicate depth triangles per frame.');
