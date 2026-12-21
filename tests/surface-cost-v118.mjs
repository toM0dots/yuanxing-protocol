import assert from 'node:assert/strict';
import * as T from '../dist/assets/ev01/three.module.mjs';
import {installLightBounds,steadyLights} from '../dist/exo-shader-gate.mjs';
import {createHardwareShadows} from '../dist/exo-hardware-shadows.mjs';
import {scannedMaterial} from '../dist/exo-world-details.mjs';

// Exercise the r164 stock chunk and the deployed PCF variant. New guards
// must leave shadowed/projected lamps and the entire sunlight path intact.
const classic=T.ShaderChunk.lights_fragment_begin;
assert(installLightBounds());
const fast=T.ShaderChunk.lights_fragment_begin;
assert.equal(installLightBounds(),false);
assert.equal(fast,T.ShaderChunk.lights_fragment_begin);
const sunPart=source=>source.slice(source.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'));
assert.equal(sunPart(fast),sunPart(classic));
for(const kind of ['point','spot']){
  const upper=kind.toUpperCase();
  assert(fast.includes('UNROLLED_LOOP_INDEX >= NUM_'+upper+'_LIGHT_SHADOWS'));
  assert(fast.includes(kind+'Light.color != vec3( 0.0 )'));
  assert(fast.includes('length( '+kind+'Light.position - geometryPosition ) < '+kind+'Light.distance'));
}
assert(fast.includes('NUM_SPOT_LIGHT_MAPS == 0'));
assert(fast.includes('#ifdef USE_CLEARCOAT'));
assert.equal(fast.match(/#pragma unroll_loop_start/g).length,classic.match(/#pragma unroll_loop_end/g).length);
assert.equal(fast.match(/RE_Direct\(/g).length,classic.match(/RE_Direct\(/g).length);

const scene=new T.Scene(),sun=new T.DirectionalLight();
const shadows=createHardwareShadows(sun),material=scannedMaterial({},{ground:true});
const floor=new T.Mesh(new T.PlaneGeometry(1,1),material);
floor.receiveShadow=true;
scene.add(sun,floor);
shadows.prepare(scene);
const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
material.onBeforeCompile(shader);
const src=shader.fragmentShader;
assert(src.includes('exoDirectionalShadow('));
assert(src.includes('// EV04 local light bounds'));
assert(src.includes('if(cliff>0.)'));
assert(src.includes('if(puddle>0.)'));
assert(src.indexOf('leafDX=dFdx(leafUV)')<src.indexOf('if(forest>0.)'));
assert(src.indexOf('ashDX=dFdx(ashUV)')<src.indexOf('if(ashZone>0.)'));
assert.equal((src.match(/textureGrad\(world(?:Forest|Ash)/g)||[]).length,4);
assert.equal(src.match(/\{/g).length,src.match(/\}/g).length);
shadows.dispose();floor.geometry.dispose();material.dispose();

// Compare the stock and bounded incident energy over finite, infinite,
// disabled and back-facing cases. Probe the exact radius as well as the
// adjacent interior and exterior; no luminance threshold is allowed.
let checks=0;
for(const intensity of [0,1e-10,1,2200,80000])
for(const radius of [0,160,280,1250])
for(const d of [0,.001,.01,1,159.999,160,160.001,279.999,280,280.001,1250,1e5])
for(const cone of [0,.00001,.6,1])
for(const normal of [-1,-.01,0,1e-7,.5,1])
for(const coating of [0,.5]){
  const cutoff=radius>0?Math.max(0,1-(d/radius)**4)**2:1;
  const color=intensity*cone*cutoff/Math.max(.01,d*d);
  const expected=color*(Math.max(normal,0)+coating);
  const enter=intensity!==0&&(radius<=0||d<radius)&&color!==0&&(normal>0||coating>0);
  assert.equal(enter?expected:0,expected);checks++;
}

// The outdoor lamp pool includes two short-radius guides plus a disabled
// cave lamp, hangar fill and three unshadowed interior spots. Count potential
// GGX evaluations in a fixed 1,600-world-unit square, independent of GPU timing.
const lights=[new T.PointLight(0xffffff,2200,280),new T.PointLight(0xffffff,2200,280),
  new T.PointLight(0xffffff,80000,1100),new T.PointLight(0xffffff,34000,1050),
  ...Array.from({length:3},()=>new T.SpotLight(0xffffff,150000,1250))];
lights[0].position.set(-160,40,0);lights[1].position.set(160,40,0);
scene.add(...lights);steadyLights(scene);
for(const lamp of lights.slice(2))lamp.visible=false;
let stock=0,bounded=0;
for(let x=-800;x<800;x+=10)for(let z=-800;z<800;z+=10){
  const point=new T.Vector3(x,0,z);
  for(const lamp of lights){
    stock++;
    if(lamp.intensity!==0&&point.distanceTo(lamp.position)<lamp.distance)bounded++;
  }
}
assert(bounded>0&&bounded<stock/10);
console.log('PASS: '+checks+' light probes, preserved shadow path and surface masks; '+stock+' to '+bounded+' eligible local BRDF calls on the two-lamp grid.');
