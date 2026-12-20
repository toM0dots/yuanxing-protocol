import assert from 'node:assert/strict';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {createOrbitalTraffic,lightBeacons} from '../dist/exo-starfall.mjs';
import {createSurfaceDetails} from '../dist/exo-surface-details.mjs';
import {createSpaceSky} from '../dist/exo-space.mjs';
import harness from './expedition-harness.cjs';

const h=harness(),world=h.run('ExoWorld');
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,12,8700);
scene.fog=new T.Fog(0x718ca4,320,4300);
const orbital=createOrbitalTraffic(scene,world);
const [relay,ship,wing]=orbital.root.children;
assert.equal(ship.geometry,wing.geometry);
assert.equal(ship.material,relay.material);
assert(new T.Box3().setFromObject(relay,true).max.x<0,'the station must stay outside the walkable map');
let triangles=0;
for(const mesh of orbital.root.children){
 const g=mesh.geometry;
 triangles+=g.index.count/3;
 assert.equal(g.attributes.paint.count,g.attributes.position.count);
 for(const attrib of Object.values(g.attributes))assert(attrib.array.every(Number.isFinite));
}
assert(triangles<24000);
const sky=createSpaceSky();
const cliffs=createSurfaceDetails(scene,world,h.run('ExoStoryRoute.paths'));
h.run('Exo.valleyVisit()');h.settle(6);
const {unit,camera:c}=h.qa,view=h.run('Exo3D').view(c,1280,720);
const toThree=([x,z,y])=>new T.Vector3(x,y,z);
camera.position.copy(toThree(view.eye));camera.lookAt(toThree(view.target));camera.updateMatrixWorld(true);
sky.update(camera);assert(sky.mesh.position.equals(camera.position));
cliffs.update(unit,1,false,false,camera);
orbital.update({now:0,reduced:false},camera);scene.updateMatrixWorld(true);
assert(orbital.root.visible);
const rim=relay.localToWorld(new T.Vector3(0,723+369,0));
const center=relay.localToWorld(new T.Vector3(0,723,0));
for(const target of [rim,center]){
 const point=target.clone().project(camera);
 assert(Math.abs(point.x)<.9&&Math.abs(point.y)<.95&&point.z<1,'transfer ring out of frame');
 const dir=target.clone().sub(camera.position).normalize();
 const ray=new T.Raycaster(camera.position,dir);
 assert.equal(ray.intersectObjects(cliffs.ridge,false).length,0,'relay behind a foreground shelf');
 for(let i=20;i<2600;i+=20){
  const p=ray.ray.at(i,new T.Vector3());
  if(p.x>100)assert(p.y>world.elevation(p.x,p.z),'relay behind the ridge');
 }
}
const initial=ship.position.clone();
orbital.update({now:1200},camera);assert(initial.distanceTo(ship.position)>10);
orbital.update({now:1200,reduced:true},camera);
orbital.update({now:6000,reduced:true},camera);assert(ship.position.equals(initial));
const markers=new T.Group();
markers.userData.fixtures=[{x:1,y:2,coreZ:37,height:58},{x:4,y:5,coreZ:42,height:61}];
const vapor=lightBeacons(markers);
assert.equal(vapor.geometry.instanceCount,2);
assert.deepEqual([...vapor.geometry.attributes.beacon.array],[1,37,2,58,4,42,5,61]);
assert(vapor.material.depthTest&&!vapor.material.depthWrite);
vapor.geometry.dispose();vapor.material.dispose();
world.setCave('basalt');orbital.update({now:0},camera);sky.update(camera,true);
assert(!orbital.root.visible&&!sky.mesh.visible);
world.setCave(null);camera.position.set(14500,900,8000);orbital.update({now:0},camera);
assert(!orbital.root.visible);
cliffs.dispose();orbital.dispose();sky.dispose();assert.equal(scene.children.length,0);
console.log('PASS: EV–04 approach, relay sightline, marker lights, reduced motion, distance and cave culling, '+triangles+' skyline triangles.');
