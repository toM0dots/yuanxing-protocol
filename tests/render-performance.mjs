import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {GLTFLoader} from '../dist/assets/ev01/GLTFLoader.mjs';
import {createAegisRig,poseAegis} from '../dist/exo-aegis.mjs';
import {indexExactGeometry,createInstanceCuller,batchRigidModel,sceneGeometryKey,partitionStaticMeshes} from '../dist/exo-render-optimization.mjs';
import {terrainGeometry} from '../dist/exo-terrain-geometry.mjs';
import {geometryFromTransfer,createTerrainStream} from '../dist/exo-terrain-stream.mjs';

// Compare every expanded vertex, including sharp seams and colors, after indexing.
const geometry=new T.PlaneGeometry(1000,1000,40,40).toNonIndexed();
const color=new Float32Array(geometry.attributes.position.count*3);for(let i=0;i<color.length;i++)color[i]=(i%3)*.25;
geometry.setAttribute('color',new T.BufferAttribute(color,3));
const before=Object.fromEntries(Object.entries(geometry.attributes).map(([k,a])=>[k,a.array.slice()]));
const originalCount=geometry.attributes.position.count;
indexExactGeometry(geometry);
assert(geometry.attributes.position.count<originalCount/4,'shared terrain vertices reduce vertex work');
for(const [name,a] of Object.entries(geometry.attributes))for(let i=0;i<geometry.index.count;i++)for(let j=0;j<a.itemSize;j++)assert.equal(a.array[geometry.index.getX(i)*a.itemSize+j],before[name][i*a.itemSize+j],'expanded surface remains exact');

// Visible objects AND offscreen shadow casters survive compaction; hidden ones return on orbit.
const mesh=new T.InstancedMesh(new T.BoxGeometry(2,2,2),new T.MeshStandardMaterial(),4),dummy=new T.Object3D();
const locations=[[0,0,-20],[0,0,20],[500,0,-20],[0,0,-40]];
locations.forEach((p,i)=>{dummy.position.fromArray(p);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(i/4,.5,1));});mesh.instanceMatrix.needsUpdate=true;
const camera=new T.PerspectiveCamera(60,1,.1,100),shadowCamera=new T.PerspectiveCamera(40,1,.1,50);shadowCamera.lookAt(0,0,1);shadowCamera.updateMatrixWorld();
const shadow=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(shadowCamera.projectionMatrix,shadowCamera.matrixWorldInverse)),culler=createInstanceCuller();
culler.prepare(camera);assert.deepEqual(culler.cull(mesh,shadow),{source:4,visible:3});
let matrix=new T.Matrix4();const drawn=[];for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);drawn.push(new T.Vector3().setFromMatrixPosition(matrix).z);}assert(drawn.includes(20),'offscreen caster retained for shadows');
camera.far=1000;camera.updateProjectionMatrix();camera.lookAt(500,0,-20);culler.prepare(camera);culler.cull(mesh);mesh.getMatrixAt(0,matrix);assert.equal(new T.Vector3().setFromMatrixPosition(matrix).x,500,'previously culled geometry restores on camera rotation');
mesh.getColorAt(0,new T.Color());
// External streaming replaces the source batch and must invalidate cached transforms.
mesh.count=1;dummy.position.set(0,0,-10);dummy.updateMatrix();mesh.setMatrixAt(0,dummy.matrix);mesh.instanceMatrix.needsUpdate=true;camera.lookAt(0,0,-1);culler.prepare(camera);assert.deepEqual(culler.cull(mesh),{source:1,visible:1});

// The real animated Blender model retains its exact per-piece transforms and materials.
const bytes=fs.readFileSync('dist/assets/aegis-v3/EV04_Aegis_Strike.glb');
const {scene:root}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const rig=createAegisRig(root);root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
const batch=batchRigidModel(root);assert(batch.links.length>50);assert(batch.batches.length<15);
root.scale.setScalar(18);root.position.set(6000,55,6100);
for(const pose of [{speed:0},{speed:1,recoil:1,aimYaw:.5},{speed:1,run:true},{saber:{age:.28,duration:.64}},{flight:{pitch:.2},run:true}]){
 poseAegis(rig,1.2,pose);root.rotation.y=.7;root.updateMatrixWorld(true);batch.sync();root.updateMatrixWorld(true);
 for(const link of batch.links){link.batch.getMatrixAt(link.id,matrix);matrix.premultiply(link.batch.matrixWorld);for(let i=0;i<16;i++)assert(Math.abs(matrix.elements[i]-link.source.matrixWorld.elements[i])<.0001,'original animated armor transform preserved');assert.equal(link.batch.material,link.source.material,'original PBR material retained');}
}
batch.dispose();assert(batch.links.every(l=>l.source.layers.mask===l.mask),'source render layers restored on disposal');
const o={sites:[{x:10,y:20}],combat:{drops:[]},fireCourse:{active:false}},world={};const key=sceneGeometryKey(o,world);
o.combat.drops.push({x:5,y:6});assert.notEqual(sceneGeometryKey(o,world),key);o.combat.drops=[];assert.equal(sceneGeometryKey(o,world),key);
assert.notEqual(sceneGeometryKey(o,{cave:{id:'deep'}}),key);assert.notEqual(sceneGeometryKey(o,world,{x:1,y:2}),sceneGeometryKey(o,world,{x:2,y:2}));
console.log(`PASS: exact vertex data, conservative view/shadow culling, streamed instance invalidation, ${batch.links.length} original armor pieces in ${batch.batches.length} material batches, pose/material parity, marker invalidation.`);

const require=createRequire(import.meta.url);
for(const [name,file] of [['ExoCanyonData','assets/canyon-v2/canyon-nav.js'],['ExoCanyonFlightData','assets/canyon-v2/canyon-flight.js'],['ExoCanyonV2','exo-canyon-v2.js'],['ExoFacilities','exo-facilities.js'],['ExoWreckWorld','exo-wreck-world.js'],['ExoWorldLayout','exo-world-layout.js'],['ExoWorld','exo-world.js']])global[name]=require('../dist/'+file);
const map=require('../dist/exo-3d.js');
for(const [cave,x,y] of [[null,5,6],[null,3,6],[null,13,8],['basalt',1,1],['deep',4,1]]){
 ExoWorld.setCave(cave);const raw=map.mesh(x,y),reference=terrainGeometry(raw,ExoWorld.elevation,true,false),optimized=terrainGeometry(raw,ExoWorld.elevation),attributes={};
 for(const [name,a] of Object.entries(optimized.attributes))attributes[name]={array:a.array,itemSize:a.itemSize,normalized:a.normalized};
 const restored=geometryFromTransfer(structuredClone({attributes,index:optimized.index.array}));
 assert.equal(restored.index.count,reference.index.count);
 for(const [name,a] of Object.entries(reference.attributes))for(let i=0;i<reference.index.count;i++)for(let j=0;j<a.itemSize;j++)assert.equal(restored.attributes[name].array[restored.index.getX(i)*a.itemSize+j],a.array[reference.index.getX(i)*a.itemSize+j],`${cave||'surface'} ${x},${y} ${name}: worker transfer preserves every rendered corner`);
 reference.dispose();optimized.dispose();restored.dispose();map.releaseMeshes(new Set());
}
ExoWorld.setCave(null);const fallback=createTerrainStream(false);assert.equal(fallback.take('missing'),null);assert.equal(fallback.status.enabled,false);fallback.dispose();
console.log('PASS: full-detail surface/wreck/canyon/basin and both cave tile buffers exactly match the synchronous renderer after indexing and transfer; missing worker tiles retain synchronous fallback.');

for(const asset of ['canyon-v2/canyon-authored.glb','wreck-v1/echo9-orbital-wreck.glb']){
 const b=fs.readFileSync('dist/assets/'+asset),{scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');scene.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(scene),rays=[],ray=new T.Raycaster();let originalTriangles=0;scene.traverse(o=>{if(o.isMesh)originalTriangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});
 for(let i=1;i<8;i++)for(let j=1;j<8;j++){const origin=new T.Vector3(T.MathUtils.lerp(box.min.x,box.max.x,i/8),box.max.y+100,T.MathUtils.lerp(box.min.z,box.max.z,j/8));ray.set(origin,new T.Vector3(0,-1,0));rays.push({origin,hits:ray.intersectObject(scene,true).map(h=>h.distance)});}
 const batches=partitionStaticMeshes(scene);assert(batches.length>0);scene.updateMatrixWorld(true);let triangles=0;scene.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});assert.equal(triangles,originalTriangles,'spatial partition retains every authored triangle');
 for(const {origin,hits} of rays){ray.set(origin,new T.Vector3(0,-1,0));const actual=ray.intersectObject(scene,true).map(h=>h.distance);assert.equal(actual.length,hits.length);actual.forEach((v,i)=>assert(Math.abs(v-hits[i])<.0001,'camera collision remains exact after spatial batching'));}
 console.log(`PASS: ${asset}: ${originalTriangles} unchanged triangles; ${batches.reduce((n,b)=>n+b.userData.spatialChunks,0)} independently culled ranges; ray-hit parity.`);
}
