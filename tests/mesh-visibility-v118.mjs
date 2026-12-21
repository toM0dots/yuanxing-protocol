import assert from 'node:assert/strict';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {createInstanceCuller,batchRigidModel,cullStaticRanges} from '../dist/exo-render-optimization.mjs';
import {createFieldLampBatch} from '../dist/exo-field-lamps.mjs';

const camera=new T.PerspectiveCamera(60,1,.1,100),sun=camera.clone();
sun.lookAt(0,0,1);sun.updateMatrixWorld();
const planeSet=()=>new T.Matrix4().multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
const shadow=new T.Frustum().setFromProjectionMatrix(planeSet());
const material=new T.MeshStandardMaterial(),box=new T.BoxGeometry();
const batch=new T.InstancedMesh(box,material,3),root=new T.Group();
root.add(batch);
const tmp=new T.Matrix4();
for(const [i,z] of [-10,10,-30].entries()){
 batch.setMatrixAt(i,tmp.makeTranslation(0,0,z));
 batch.setColorAt(i,new T.Color(i/4,.5,1));
}
const culler=createInstanceCuller(true);
culler.prepare(camera);culler.cull(batch,shadow);
const caster=culler.shadowFor(batch);
assert.equal(caster.count,1);assert.equal(batch.count,2);
const viewVersion=batch.instanceMatrix.version,shadowVersion=caster.instanceMatrix.version;
const intersects=shadow.intersectsSphere.bind(shadow);
let tests=0;shadow.intersectsSphere=s=>{tests++;return intersects(s);};
for(let i=0;i<80;i++){
 camera.rotation.y=i*.0001;culler.prepare(camera);culler.cull(batch,shadow);
}
assert.equal(tests,0,'camera motion leaves a fixed light volume untouched');
assert.equal(batch.instanceMatrix.version,viewVersion);
assert.equal(caster.instanceMatrix.version,shadowVersion);
sun.lookAt(0,0,-1);sun.updateMatrixWorld();shadow.setFromProjectionMatrix(planeSet());
culler.cull(batch,shadow);
assert.equal(caster.count,2,'mutating the same light frustum refreshes the casters');
assert.equal(batch.instanceMatrix.version,viewVersion,'no duplicate camera upload');
root.position.z=40;culler.cull(batch,shadow);
assert.equal(batch.count,0);assert.equal(caster.count,0);
root.position.z=0;culler.cull(batch,shadow);
assert.equal(batch.count,2);assert.equal(caster.count,2);
assert.equal(batch.instanceMatrix.version,viewVersion,'hidden slot contents can be reused');
const restored=new T.Color();batch.getColorAt(1,restored);
assert.equal(restored.r,.5,'original per-instance colors survive restoration');
culler.cull(batch,null);assert.equal(caster.visible,false);
culler.cull(batch,shadow);assert.equal(caster.count,2);

// A visible limb must get all of its new animation values, even a tiny one.
// A rigid pause should issue no repeated floating-point texture uploads.
const rig=new T.Group(),a=new T.Mesh(box,material),b=a.clone();rig.add(a,b);
const posed=batchRigidModel(rig),part=posed.batches[0],version=part._matricesTexture.version;
for(let i=0;i<80;i++)posed.sync();
assert.equal(part._matricesTexture.version,version);
a.position.x=.00001;b.visible=false;rig.updateMatrixWorld(true);posed.sync();
part.getMatrixAt(0,tmp);assert.equal(tmp.elements[12],Math.fround(a.position.x));
assert.equal(part.getVisibleAt(1),false);
posed.dispose();

// A thin triangle crosses the frustum with all three vertices outside.
// Keep it in its original relative position between two visible surfaces.
const geometry=new T.BufferGeometry();
geometry.setAttribute('position',new T.Float32BufferAttribute([
 -1,-1,-10, 1,-1,-10, 0,1,-10,
 -1,-1,10, 1,-1,10, 0,1,10,
 -40,-1,-10, 40,-1,-10, 0,40,-10,
 -1,-1,-15, 1,-1,-15, 0,1,-15
],3));
const mesh=cullStaticRanges(new T.Mesh(geometry,material),1);
const original=geometry.index.array;
sun.lookAt(0,0,1);sun.updateMatrixWorld();
for(let i=0;i<3;i++){
 mesh.onBeforeRender({},null,camera);
 assert.deepEqual([...geometry.index.array.slice(0,geometry.drawRange.count)],[0,1,2,6,7,8,9,10,11]);
 mesh.onAfterRender();assert.equal(geometry.index.array,original);assert.equal(geometry.drawRange.count,Infinity);
 const version=geometry.index.version;mesh.onBeforeRender({},null,camera);
 assert.equal(geometry.index.version,version);mesh.onAfterRender();
 mesh.onBeforeShadow({},mesh,camera,sun);
 assert.deepEqual([...geometry.index.array.slice(0,geometry.drawRange.count)],[3,4,5]);
 mesh.onAfterShadow();assert.equal(geometry.index.array,original);
}
mesh.position.x=1000;mesh.updateMatrixWorld();mesh.onBeforeRender({},null,camera);
assert.equal(geometry.drawRange.count,0);mesh.onAfterRender();
mesh.position.x=0;mesh.updateMatrixWorld();mesh.onBeforeRender({},null,camera);
assert.equal(geometry.drawRange.count,9);mesh.onAfterRender();

// Exercise both indexed and nonindexed transparent surfaces on the real props.
const lamps=createFieldLampBatch();
for(let i=0;i<16;i++)lamps.add({x:200*i,y:-60,z:-24,height:58,seed:i});
const fixtures=lamps.finish();fixtures.updateMatrixWorld(true);
const transparent=fixtures.children.filter(m=>m.material.transparent);
assert.equal(transparent.length,2);
let before=0,after=0;
for(const m of transparent){
 const g=m.geometry,index=g.index.array,vertices=index.slice();
 before+=index.length/3;
 m.onBeforeRender({},null,camera);after+=g.drawRange.count/3;
 assert.equal(g.drawRange.count,index.length/16);
 assert.deepEqual(g.index.array.slice(0,g.drawRange.count),vertices.slice(0,g.drawRange.count));
 m.onAfterRender();assert.deepEqual(g.index.array,vertices);
}
lamps.dispose();
console.log('PASS: independent camera and light invalidation, stationary pose uploads, exact triangle and alpha order, '+before+' → '+after+' lamp glass and ground triangles.');
