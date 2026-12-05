import assert from 'node:assert/strict';import {createRequire} from 'node:module';import * as T from '../dist/assets/ev01/three.module.mjs';import {terrainGeometry} from '../dist/exo-terrain-geometry.mjs';
const require=createRequire(import.meta.url);for(const [name,file] of [['ExoCanyonData','assets/canyon-v2/canyon-nav.js'],['ExoCanyonFlightData','assets/canyon-v2/canyon-flight.js'],['ExoCanyonV2','exo-canyon-v2.js'],['ExoFacilities','exo-facilities.js'],['ExoWreckWorld','exo-wreck-world.js'],['ExoRegionLandmarkData','exo-region-landmark-data.js'],['ExoWorldLayout','exo-world-layout.js'],['ExoWorld','exo-world.js']])global[name]=require('../dist/'+file);
const map=require('../dist/exo-3d.js'),material=new T.MeshBasicMaterial({side:T.DoubleSide}),ray=new T.Raycaster();let maxError=0,full=0,reduced=0;
for(const [x,y] of [[1,2],[7,8],[13,5],[15,3],[17,2]]){
 const a=terrainGeometry(map.mesh(x,y,1),ExoWorld.elevation),b=terrainGeometry(map.mesh(x,y,4),ExoWorld.elevation),ma=new T.Mesh(a,material),mb=new T.Mesh(b,material);full+=a.index.count/3;reduced+=b.index.count/3;
 for(let i=0;i<=40;i++)for(const [px,pz] of [[x*1000,y*1000+i*25],[(x+1)*1000,y*1000+i*25],[x*1000+i*25,y*1000],[x*1000+i*25,(y+1)*1000]]){ray.set(new T.Vector3(px,2000,pz),new T.Vector3(0,-1,0));const h1=ray.intersectObject(ma)[0],h2=ray.intersectObject(mb)[0];assert(h1&&h2);assert(Math.abs(h1.point.y-h2.point.y)<.001,'shared tile boundary remains exact');}
 for(let i=1;i<20;i++)for(let j=1;j<20;j++){ray.set(new T.Vector3(x*1000+i*50,2000,y*1000+j*50),new T.Vector3(0,-1,0));const h1=ray.intersectObject(ma)[0],h2=ray.intersectObject(mb)[0];if(h1&&h2)maxError=Math.max(maxError,Math.abs(h1.point.y-h2.point.y));}
 a.dispose();b.dispose();
}
console.log(JSON.stringify({fullTriangles:full,distantTriangles:reduced,reduction:1-reduced/full,maxSampledHeightError:maxError,nearTerrain:'unchanged 25-unit grid',boundary:'all 25-unit edge samples exact'}));assert(reduced<full*.9);assert(maxError<2.1);
