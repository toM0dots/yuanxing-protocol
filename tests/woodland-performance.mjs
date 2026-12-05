import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {treeGeometry,grassGeometry,understoryGeometry} from '../dist/exo-flora-meshes.mjs';
import {indexExactGeometry,createInstanceCuller} from '../dist/exo-render-optimization.mjs';
import {createFieldLampBatch} from '../dist/exo-field-lamps.mjs';
import {createDepthPrepass} from '../dist/exo-depth-prepass.mjs';
import {createHardwareShadows} from '../dist/exo-hardware-shadows.mjs';

// Expanded triangle corners, including bark, UVs and normals, must be identical.
const plants=[...Array.from({length:8},(_,i)=>{const g=treeGeometry(i);return [g.wood,g.leaf];}).flat(),...Array.from({length:3},(_,i)=>grassGeometry(i)),understoryGeometry(true),understoryGeometry(false)];
let originalVertices=0,indexedVertices=0;
for(const g of plants){
 const source=Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,a.array.slice()])),count=g.attributes.position.count;originalVertices+=count;
 indexExactGeometry(g);indexedVertices+=g.attributes.position.count;assert.equal(g.index.count,count);
 for(const [name,a] of Object.entries(g.attributes))for(let i=0;i<count;i++)for(let j=0;j<a.itemSize;j++)assert.equal(a.array[g.index.getX(i)*a.itemSize+j],source[name][i*a.itemSize+j],name+' at the same triangle corner');
 g.dispose();
}
assert(indexedVertices<originalVertices*.4,'share vertices without removing triangles');

// Ground plants retain the existing fade boundary, camera-edge wind margin,
// streamed data and restored visibility on turning around.
const dummy=new T.Object3D(),mesh=new T.InstancedMesh(new T.BoxGeometry(2,2,2),new T.MeshStandardMaterial(),5);
const positions=[[0,0,-100],[0,0,-1149],[0,0,-1250],[0,0,100],[59.9,0,-100]];
positions.forEach((p,i)=>{dummy.position.fromArray(p);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(i/5,.5,1));});mesh.instanceMatrix.needsUpdate=true;
const camera=new T.PerspectiveCamera(60,1,.1,3000),culler=createInstanceCuller(false,{radiusPadding:2,maxDistance:1150}),matrix=new T.Matrix4();
const drawn=()=>Array.from({length:mesh.count},(_,i)=>{mesh.getMatrixAt(i,matrix);return new T.Vector3().setFromMatrixPosition(matrix).toArray();});
culler.prepare(camera);culler.cull(mesh);assert.deepEqual(drawn(),[positions[0],positions[1],positions[4]].map(p=>p.map(Math.fround)),'keep partial fades and wind at the view edge');
const version=mesh.instanceMatrix.version;culler.cull(mesh);assert.equal(mesh.instanceMatrix.version,version,'stable visibility does not upload the same instances again');
camera.lookAt(0,0,100);culler.prepare(camera);culler.cull(mesh);assert.deepEqual(drawn(),[positions[3]],'offscreen plants return immediately on camera rotation');
mesh.count=1;dummy.position.set(0,0,60);dummy.updateMatrix();mesh.setMatrixAt(0,dummy.matrix);mesh.instanceMatrix.needsUpdate=true;culler.cull(mesh);assert.deepEqual(drawn(),[[0,0,60]],'streamed replacement invalidates the old compacted source');

// Detailed lamps are partitioned without losing any geometry, optical material,
// ray intersections, or offscreen shadow coverage.
const lamps=createFieldLampBatch(),points=Array.from({length:36},(_,i)=>({x:i%6*1200,y:Math.floor(i/6)*1200,z:10,height:58,seed:i}));
points.forEach(p=>lamps.add(p));const root=lamps.finish();root.updateMatrixWorld(true);
const batches=root.children.filter(o=>o.isBatchedMesh);assert.equal(batches.length,3);
assert.equal(root.children.reduce((n,o)=>n+(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0),3380*points.length,'every original hardware and spill triangle remains');
assert(batches.find(b=>b.material.name.includes('optical core')).castShadow===false);
const renderer={coordinateSystem:T.WebGLCoordinateSystem};camera.position.set(0,100,250);camera.far=700;camera.updateProjectionMatrix();camera.lookAt(0,35,0);camera.updateMatrixWorld();
let submitted=0,available=0;
for(const batch of batches){batch.onBeforeRender(renderer,null,camera,batch.geometry,batch.material);submitted+=batch._multiDrawCounts.slice(0,batch._multiDrawCount).reduce((a,b)=>a+b,0);available+=batch.geometry.index.count;}
assert(submitted>0&&submitted<available*.1,'camera submits nearby lamp sections only');
const shadowCamera=new T.OrthographicCamera(-100,100,100,-100,1,600);shadowCamera.position.set(6000,300,6000);shadowCamera.lookAt(6000,10,6000);shadowCamera.updateMatrixWorld();
for(const batch of batches.filter(b=>b.castShadow)){batch.onBeforeShadow(renderer,batch,camera,shadowCamera,batch.geometry,batch.customDepthMaterial);assert(batch._multiDrawCount>0,'shadow camera restores lamps outside the player view');}
const ray=new T.Raycaster();
for(const i of [0,15,35]){const reference=createFieldLampBatch();reference.add(points[i]);const single=reference.finish();single.updateMatrixWorld(true);ray.set(new T.Vector3(points[i].x+2,200,points[i].y+1),new T.Vector3(0,-1,0));const before=ray.intersectObject(single,true).map(h=>h.distance),after=ray.intersectObject(root,true).map(h=>h.distance);assert.equal(after.length,before.length);after.forEach((d,j)=>assert(Math.abs(d-before[j])<.0001));reference.dispose();}
lamps.dispose();

// Hidden sources need no depth material swaps; visible sources and renderer
// state are restored even though the two passes use different materials.
const scene=new T.Scene(),visible=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial()),hidden=visible.clone(),inactive=visible.clone();
hidden.visible=false;inactive.layers.disableAll();scene.add(visible,hidden,inactive);
const original=visible.material,prepass=createDepthPrepass();let hiddenReads=0,disabledReads=0,passes=0;
Object.defineProperty(hidden,'material',{get(){hiddenReads++;return original;}});Object.defineProperty(inactive,'material',{get(){disabledReads++;return original;}});
const fake={autoClear:true,shadowMap:{autoUpdate:true,needsUpdate:true},info:{autoReset:true,reset(){}},setClearColor(){},clear(){},render(){passes++;assert.equal(visible.material===original,passes===2);}};
prepass.render(fake,scene,camera);assert.equal(passes,2);assert.equal(hiddenReads,0);assert.equal(disabledReads,0);assert.equal(fake.autoClear,true);assert.equal(fake.shadowMap.autoUpdate,true);assert.equal(fake.shadowMap.needsUpdate,true);assert.equal(fake.info.autoReset,true);assert.equal(visible.material,original);prepass.dispose();
const sun=new T.DirectionalLight(),shadows=createHardwareShadows(sun),hiddenScene=new T.Scene(),h=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());h.visible=false;hiddenScene.add(h);const oldVersion=h.material.version;shadows.prepare(hiddenScene);assert.equal(h.material.version,oldVersion);h.visible=true;shadows.prepare(hiddenScene);assert(h.material.version>oldVersion,'newly visible materials receive their shadow shader before rendering');shadows.dispose();

// Empty overlays can stay untouched, but every paint operation must invalidate
// the cache so health bars, scan rings and labels never leave trails.
const require=createRequire(import.meta.url),{clearOverlay}=require('../dist/exo-scene.js');
let clears=0;const paints=['fill','stroke','fillRect','strokeRect','fillText','strokeText','drawImage','putImageData','drawFocusIfNeeded'],g={clearRect(){clears++;}};for(const name of paints)g[name]=()=>{};
clearOverlay(g,1280,720);for(let i=0;i<120;i++)clearOverlay(g,1280,720);assert.equal(clears,1);
for(const name of paints){g[name]();clearOverlay(g,1280,720);}assert.equal(clears,1+paints.length);
const hud=vm.runInNewContext(fs.readFileSync('dist/exo-hud.js','utf8')+';ExoHUD;');let text='100',writes=0;const node={get textContent(){return text;},set textContent(v){text=v;writes++;}};
for(let i=0;i<120;i++)hud.setText(node,100);assert.equal(writes,0);hud.setText(node,99);assert.equal(text,'99');assert.equal(writes,1);
console.log(`PASS: ${originalVertices} → ${indexedVertices} identical plant vertices; fade/wind/stream culling; ${Math.round(100*submitted/available)}% of lamp geometry submitted in the close view with exact ray coverage and independent shadows; hidden depth/shadow handling; empty overlay and unchanged HUD text caching.`);
