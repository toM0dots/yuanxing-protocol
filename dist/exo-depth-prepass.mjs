import * as T from './assets/ev01/three.module.mjs';
import {useIdentityBatchTransform} from './exo-render-optimization.mjs?v=20261220-frame118';

// Keep the cheap, biased depth pass on large occluders (terrain, schist,
// buildings and stones). The full colour pass always writes its own exact
// depth. Both passes use the same framebuffer and MSAA samples.
export function createDepthPrepass(){
 const cache=new WeakMap(),owned=new Set(),restore=[];
 function depthFor(material){
  if(!material||material.transparent||!material.depthWrite||!material.depthTest||material.alphaHash||material.userData.skipDepthPrepass||
   !(material.isMeshStandardMaterial||material.isMeshBasicMaterial))return null;
  let depth=cache.get(material);
  if(!depth){
   depth=new T.MeshDepthMaterial({colorWrite:false,polygonOffset:true});
   if(material.userData.identityBatch)useIdentityBatchTransform(depth);
   cache.set(material,depth);owned.add(depth);
  }
  // The depth-only program samples colours solely for cutouts. Opaque
  // scanned surfaces therefore need neither texture bindings nor UV math.
  const alpha=material.alphaTest>0;
  depth.map=alpha?material.map:null;
  depth.alphaMap=alpha?material.alphaMap:null;
  depth.alphaTest=material.alphaTest;
  depth.displacementMap=material.displacementMap;
  depth.displacementScale=material.displacementScale;
  depth.displacementBias=material.displacementBias;
  depth.side=material.side;depth.visible=material.visible;
  depth.clippingPlanes=material.clippingPlanes;depth.clipIntersection=material.clipIntersection;
  depth.clipShadows=material.clipShadows;depth.depthFunc=material.depthFunc;
  // Different compiled depth/PBR vertex programs can round depth differently
  // on Intel WebGL. Move early depth away by one slope unit and four buffer
  // units to prevent a source rejecting its own colour fragments.
  depth.polygonOffsetFactor=(material.polygonOffset?material.polygonOffsetFactor:0)+1;
  depth.polygonOffsetUnits=(material.polygonOffset?material.polygonOffsetUnits:0)+4;
  return depth;
 }
 function render(renderer,scene,camera,shadows){
  const autoClear=renderer.autoClear,background=scene.background,shadowAuto=renderer.shadowMap.autoUpdate,
   shadowNeeds=renderer.shadowMap.needsUpdate,infoAuto=renderer.info.autoReset,autoWorld=scene.matrixWorldAutoUpdate;
  function stage(o){
   if(!o.layers.test(camera.layers)||(!o.isMesh&&!o.isLine&&!o.isPoints&&!o.isSprite))return;
   // The lamp cages put thousands of tiny surfaces into each draw range.
   // They occlude almost no terrain. Retain all real colour/shadow draws.
   const source=o.material;
   const depth=o.isMesh&&!o.parent?.userData.fixtureCount&&!Array.isArray(source)?depthFor(source):null;
   restore.push(o,source,o.layers.mask);
   if(depth)o.material=depth;else o.layers.disableAll();
  }
  renderer.info.reset();renderer.info.autoReset=false;renderer.autoClear=false;
  try{
   if(background?.isColor)renderer.setClearColor(background);
   renderer.clear(true,true,true);scene.background=null;
   try{
    if(shadows)shadows.prepare(scene,stage);
    else scene.traverseVisible(stage);
    renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;
    renderer.render(scene,camera);
   }finally{
    for(let i=0;i<restore.length;i+=3){
     const o=restore[i];o.material=restore[i+1];o.layers.mask=restore[i+2];
    }
    restore.length=0;
    renderer.shadowMap.autoUpdate=shadowAuto;renderer.shadowMap.needsUpdate=shadowNeeds;
   }
   // Three has just propagated the current animation pose through the entire
   // scene. Only materials and layers changed between these two submissions.
   scene.matrixWorldAutoUpdate=false;
   renderer.render(scene,camera);
  }finally{
   scene.matrixWorldAutoUpdate=autoWorld;scene.background=background;
   renderer.autoClear=autoClear;renderer.info.autoReset=infoAuto;
  }
 }
 return {render,depthFor,dispose(){for(const m of owned)m.dispose();owned.clear();}};
}
