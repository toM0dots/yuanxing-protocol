import {createOrbitalTraffic,lightBeacons} from './exo-starfall.mjs?v=20261220-frame118';
import {createTrailBlooms} from './exo-trail-blooms.mjs?v=20261221-trail119';
import {createTowView} from './exo-tow-render.mjs?v=20261123-systems110e';
import {createDepotView} from './exo-depot-render.mjs?v=20261123-systems110e';
import {createThingsView} from './exo-things-render.mjs?v=20261220-starfall116';
import {createSurveyWorld} from './exo-survey-render.mjs?v=20261220-frame118';
import {createFieldStory} from './exo-field-story-render.mjs?v=20261220-frame118';
import {createResonance} from './exo-resonance.mjs?v=20261221-trail119';
import {createRouteGuide} from './exo-guidance-render.mjs?v=20261221-trail119';
import {createRoadsideEncounter} from './exo-roadside-encounter.mjs?v=20261220-frame118';
import {installLightBounds,installShaderGate,steadyLights} from './exo-shader-gate.mjs?v=20261220-frame118';
import {loadGameModel,yieldToInput} from './exo-asset-loader.mjs?v=20261110-hero8';
import {loadBiomeScans} from './exo-biome-textures.mjs?v=20261107-loading90';
import {createBiomes} from './exo-biomes.mjs?v=20261220-frame118';
import * as T from './assets/ev01/three.module.mjs';
import {createTrainingGround} from './exo-training-ground.mjs?v=20261221-trail119';
import {createTerrainWilds} from './exo-terrain-wilds.mjs?v=20261220-frame118';
import {createBuildingCameraGuard} from './exo-building-camera.mjs?v=20261106-wilds79c';
import {createHardwareShadows} from './exo-hardware-shadows.mjs?v=20261220-frame118';
import {createDepthPrepass} from './exo-depth-prepass.mjs?v=20261220-frame118';
import {createInstanceCuller,sceneGeometryKey,batchRigidModel,partitionStaticMeshes} from './exo-render-optimization.mjs?v=20261220-frame118';
import {terrainGeometry} from './exo-terrain-geometry.mjs?v=20261220-frame118';
import {createTerrainStream,terrainLevel} from './exo-terrain-stream.mjs?v=20261221-trail119';
import { createAegisRig, poseAegis } from './exo-aegis.mjs?v=20261110-hero8';
import {createValleyActors} from './exo-valley-render.mjs?v=20261220-frame118';
import {createValleyScenery} from './exo-valley-scenery.mjs?v=20261220-starfall116';
import {createSurfaceDetails} from './exo-surface-details.mjs?v=20261220-frame118';
import {applyAegisSurface,updateAegisSurface} from './exo-aegis-surface.mjs?v=20261220-starfall116';
import {createGroundContact} from './exo-ground-contact.mjs?v=20261106-art79';
import {RoomEnvironment} from './assets/ev01/RoomEnvironment.mjs';
import { createSpaceSky } from './exo-space.mjs?v=20261220-starfall116';
import {loadAshland,createAshland,climate} from './exo-ashland.mjs?v=20261107-loading90';
import { createCreatureLayer, configureFaunaSurface } from './exo-creatures.mjs?v=20261220-frame118';
import { createWeaponRig, createPlayerWeaponLayer } from './exo-player-weapons.mjs?v=20261110-armory1';
import { createMaterialDropLayer } from './exo-material-drops.mjs?v=20261110-armory1';
import { createFlightEffects } from './exo-flight-fx.mjs?v=45';
import { scannedMaterial, createWorldDetails, configureWorldMaterials } from './exo-world-details.mjs?v=20261220-frame118';
import { createCaverns } from './exo-caverns.mjs?v=20261220-frame118';
import { createBoundaryGuardian } from './exo-guardian.mjs?v=20261220-frame118';
import {createGuideLightsAsync,createGuideLightPool} from './exo-guide-lights.mjs?v=20261220-frame118';
import {createRepairLamps} from './exo-lamp-repair-render.mjs?v=20261220-frame118';
import { createClueLayer } from './exo-clue-render.mjs?v=20261220-frame118';
import { createFacilityLayer } from './exo-facility-render.mjs?v=20261220-frame118';
import { loadInteriorProps } from './exo-interior-dressing.mjs?v=20261110-contact94c';
import {loadHangarKit,createHangarArt,FLAGSHIP} from './exo-hangar-art.mjs?v=20261220-frame118';
import { loadCanyon } from './exo-canyon-render.mjs?v=20261107-loading90';
import {createExteriorGround} from './exo-exterior-ground.mjs?v=20261220-frame118';
import {createRegionalLandmarks} from './exo-regional-landmarks.mjs?v=20261106-exterior86';
import {loadK09Hero,createK09Hero,K09_HANGAR} from './exo-k09-hero.mjs?v=20261107-loading90';

import {createFrameMeter} from './exo-frame-meter.mjs?v=20261220-frame118';
const meter=createFrameMeter(new URLSearchParams(location.search).get('fps')==='1');

// The field chassis uses its authored Blender geometry and scanned PBR surfaces.
// World geometry and all game logic continue to come from the existing expedition.
const engine={ready:false,render,prepare,fail,suspendClock(){lastTime=performance.now();sampleTime=0;meter?.reset();},constrainCamera:(target,eye)=>{const safe=hangarArt?.constrainCamera(target,eye,ExoWorld)||eye;const heroSafe=k09Hero?.constrainCamera(target,safe)||safe;const wreckSafe=ashland?.constrainCamera(target,heroSafe)||heroSafe;return !ExoWorld.cave&&buildingCamera?buildingCamera(target,wreckSafe):wreckSafe;}};window.ExoPremium=engine;
let thingsView,surveyWorld,fieldStory,routeGuide,roadside,biomes,guideLights,guideLightPool,trainingGround,terrainWilds,buildingCamera,groundContact,hardwareShadows,exteriorGround,regionalLandmarks,k09Root,k09Hero,renderer,canvas,scene,camera,model,rig,sun,worldMesh,canyonGroup,muzzleFlash,lastHP=100,damage=0,lastTime=0,floorOffset=0,host,spaceSky,creatureLayer,weaponRig,weaponLayer,dropLayer,flightEffects,worldDetails,caverns,facilityLayer,clueLayer,hangarKit,interiorProps=null,repairLamps=null,contactClock=0,mechFade=1,mechMaterials=new Set(),hangarArt,ashlandAssets,ashland,guardian,terrainMaterial,hemi,lantern,mechFill,bodyPitch=0,bodyBank=0,armorBatch;
let resonance,orbitalTraffic,depotView=null,towView=null,trailBlooms,valleyScenery,valleyActors,surfaceDetails;
const renderProbe=['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).has('profile')?new URLSearchParams(location.search).get('renderProbe'):null;
let lightScanAt=0,lightStats={};
const frameTimes=[];let sampleTime=0,renderWidth=0,renderHeight=0,worldGeometryKey=null;
const depthPrepass=createDepthPrepass(),instanceCuller=createInstanceCuller(true),terrainStream=createTerrainStream();

const terrain=new Map(),worldMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:.08,side:T.DoubleSide});
const toThree=(a)=>new T.Vector3(a[0],a[2],a[1]);
const geometry=(data,smooth=false)=>terrainGeometry(data,ExoWorld.elevation,smooth,true,smooth);

async function initialize(){installLightBounds();await checkpoint("唤醒驾驶舱");canvas=document.createElement('canvas');canvas.id='exo-premium';canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0';
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.9;renderer.shadowMap.enabled=ExoGraphics.current.shadows;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.debug.onShaderError=()=>{throw new Error('Blender scene shader could not compile')};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(new Error('EV–04 Aegis graphics context lost'))});
 await checkpoint('接通机甲与天空');scene=new T.Scene();scene.background=new T.Color(0x050912);scene.fog=new T.Fog(0x172a39,2400,7200);spaceSky=createSpaceSky(renderer);scene.add(spaceSky.mesh);orbitalTraffic=createOrbitalTraffic(scene,ExoWorld);configureFaunaSurface(canyonGroup.userData.scans);creatureLayer=createCreatureLayer(scene);weaponLayer=createPlayerWeaponLayer(scene);dropLayer=createMaterialDropLayer(scene);weaponRig=createWeaponRig(rig);camera=new T.PerspectiveCamera(54,1,12,9000);
 await checkpoint('校准反射与光照');const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.04).texture;scene.environmentIntensity=.36;room.dispose();pmrem.dispose();groundContact=createGroundContact(scene);
 await checkpoint('接通现场照明');hemi=new T.HemisphereLight(0xb7d8ff,0x202939,1.8);scene.add(hemi);mechFill=new T.DirectionalLight(0xbad5e7,.65);scene.add(mechFill,mechFill.target);lantern=new T.PointLight(0xb3ecff,80000,1100,2);scene.add(lantern);sun=new T.DirectionalLight(0xe4ecff,3.1);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-450;sun.shadow.camera.right=450;sun.shadow.camera.top=450;sun.shadow.camera.bottom=-450;sun.shadow.camera.near=10;sun.shadow.camera.far=2600;sun.shadow.normalBias=1.5;sun.shadow.bias=-.00015;scene.add(sun,sun.target);if(renderProbe!=='packed')hardwareShadows=createHardwareShadows(sun);
 scene.add(model);worldMesh=new T.Mesh(new T.BufferGeometry(),worldMaterial);worldMesh.receiveShadow=true;scene.add(worldMesh);scene.add(canyonGroup);
 muzzleFlash=new T.Mesh(new T.SphereGeometry(.17,8,6),new T.MeshBasicMaterial({color:0xffe3a1}));muzzleFlash.scale.set(1,1,3);rig.muzzle.add(muzzleFlash);
 await checkpoint('准备原野植被');configureWorldMaterials(hangarKit.maps);biomes=createBiomes(scene,ExoWorld,canyonGroup.userData.scans);trailBlooms=createTrailBlooms(scene,ExoWorld,ExoStoryRoute.paths);
 await checkpoint('铺设峡谷地表');surfaceDetails=createSurfaceDetails(scene,ExoWorld,ExoStoryRoute.paths,canyonGroup.userData.scans);
 await checkpoint('接通山谷短波');valleyActors=createValleyActors(scene,ExoWorld);
 valleyScenery=createValleyScenery(scene,ExoWorld,ExoValley.points);await checkpoint('检查沿途灯箱');guideLights=await createGuideLightsAsync(scene,hangarKit.maps,ExoWorld,ExoCanyonV2);try{repairLamps=createRepairLamps(scene,hangarKit.maps,ExoWorld,interiorProps);}catch(e){console.warn('Repairable lamps unavailable.',e);}guideLightPool=createGuideLightPool(scene);routeGuide=createRouteGuide(scene,ExoWorld);fieldStory=createFieldStory(scene,ExoWorld,hangarKit.maps);surveyWorld=createSurveyWorld(scene,ExoWorld,ExoSurvey,hangarKit.maps);await checkpoint('准备维护路线');trainingGround=createTrainingGround(scene,ExoWorld,undefined,{...hangarKit.maps,...canyonGroup.userData.scans});
 resonance=createResonance(scene,ExoWorld,{route:ExoStoryRoute,guide:guideLights.root,training:trainingGround.root,repair:repairLamps?.root,sites:valleyScenery.group,lamps:ExoLampRepair,ambience:typeof ExoAmbience==='undefined'?null:ExoAmbience,service:typeof ExoRescueThread==='undefined'?null:ExoRescueThread,level:ExoTrainingGround.level});
 const scatter=lightBeacons(trainingGround.root,guideLights.root);
 if(scatter)trainingGround.materials.push(scatter.material);
 await checkpoint('准备河谷与山路');terrainWilds=createTerrainWilds(scene,ExoWorld,{...hangarKit.maps,...canyonGroup.userData.scans});await checkpoint('铺好建筑周围的地面');exteriorGround=createExteriorGround(scene,{...hangarKit.maps,...canyonGroup.userData.scans},ExoWorld);await checkpoint('准备远处的地标');regionalLandmarks=createRegionalLandmarks(scene,{...hangarKit.maps,...canyonGroup.userData.scans},ExoWorld);await checkpoint('检查机甲装甲');armorBatch=batchRigidModel(model);model.traverse(o=>{for(const m of [].concat(o.material||[])){mechMaterials.add(m);m.alphaHash=false;m.userData.skipDepthPrepass=true;m.needsUpdate=true;}});flightEffects=createFlightEffects(scene,rig);terrainMaterial=scannedMaterial(canyonGroup.userData.scans,{color:0xffffff,vertexColors:true,ground:true});if(renderProbe==='flat-ground'){terrainMaterial.onBeforeCompile=()=>{};terrainMaterial.customProgramCacheKey=()=> 'flat-ground-diagnostic';}await checkpoint('放好沿途建筑与岩石');worldDetails=createWorldDetails(scene,canyonGroup.userData.scans,{exclude:new Set(k09Root?[FLAGSHIP,K09_HANGAR]:[FLAGSHIP])});await checkpoint('检查道路与洞口');buildingCamera=createBuildingCameraGuard(worldDetails.buildings);caverns=createCaverns(scene,{...hangarKit.maps,...canyonGroup.userData.scans});await checkpoint('准备原野生物');roadside=createRoadsideEncounter(scene,ExoWorld,{...hangarKit.maps,...canyonGroup.userData.scans});guardian=createBoundaryGuardian(scene);await checkpoint('准备建筑入口');facilityLayer=createFacilityLayer(scene,{maps:hangarKit.maps,props:interiorProps,exclude:a=>a.structure.id===FLAGSHIP});clueLayer=createClueLayer(scene,{maps:hangarKit.maps});await checkpoint('整理机库设备');hangarArt=createHangarArt(scene,hangarKit);await checkpoint('准备坠落现场');ashland=createAshland(scene,ashlandAssets,hangarKit.maps,ExoWorld);await checkpoint('点亮 K–09 维修间');k09Hero=createK09Hero(scene,k09Root,hangarKit.maps,canyonGroup);await checkpoint('整理可见的景物');partitionStaticMeshes(canyonGroup);partitionStaticMeshes(ashland.wreck);thingsView=createThingsView(scene,ExoWorld,ExoSystems,hangarKit.maps,rig);depotView=createDepotView(scene,ExoWorld,ExoSystems,hangarKit.maps);towView=createTowView(scene,ExoWorld,ExoSystems,hangarKit.maps,rig);
}
function render(o,api,preparing=false){if(!renderer)return false;const current=document.getElementById('exo-field');if(!current)return false;if(host!==current){current.prepend(canvas);host=current;lastHP=o.combat?.hp??100;lastTime=o.now;sampleTime=0;frameTimes.length=0;}
 const legacy=document.getElementById('exo-gl');if(legacy&&legacy.style.display!=='none')legacy.style.display='none';if(canvas.style.display!=='block')canvas.style.display='block';
 const perf=window.ExoPerf;perf?.mark('render start');if(o.w!==renderWidth||o.h!==renderHeight){renderer.setSize(o.w,o.h,false);renderWidth=o.w;renderHeight=o.h;}const v=api.view(o.c,o.w,o.h);camera.aspect=o.w/o.h;camera.fov=o.c.fov||54;camera.position.copy(toThree(v.eye));camera.up.copy(toThree(v.up));camera.lookAt(toThree(v.target));{const hit=(typeof ExoContact!=='undefined'?ExoContact:null)?.state;if(hit){const step=Math.min(.1,Math.max(0,(o.now-(contactClock||o.now))/1000));contactClock=o.now;ExoContact.tick(step);if(hit.shake>0&&!o.reduced){const t=o.now/1000,a=hit.shake*hit.shake;camera.position.x+=Math.sin(t*61)*a*5;camera.position.y+=Math.sin(t*47+1.3)*a*4;camera.position.z+=Math.sin(t*53+2.1)*a*5;camera.rotateZ(Math.sin(t*39)*a*.012);}}}camera.updateProjectionMatrix();spaceSky.update(camera,!!ExoWorld.cave,climate(o.unit.x,o.unit.y),o.now/1000);
 perf?.mark('resize/view/sky');canyonGroup.visible=!ExoWorld.cave&&Math.hypot(o.c.x-ExoCanyonV2.origin.x,o.c.y-ExoCanyonV2.origin.y)<4700;
 const prefix=ExoWorld.cave?.id||'surface',gx=Math.floor(o.c.x/1000),gy=Math.floor(o.c.y/1000),radius=ExoWorld.cave?2:ExoGraphics.current.terrainRadius,keep=new Set();
 if(!ExoWorld.interior)for(let x=gx-radius;x<=gx+radius;x++)for(let y=gy-radius;y<=gy+radius;y++){const lod=terrainLevel(prefix,gx,gy,x,y),key=prefix+':'+x+','+y+':'+lod;keep.add(key);if(!terrain.has(key)){const mesh=new T.Mesh(terrainStream.take(key)||geometry(api.mesh(x,y,lod,false),true),terrainMaterial);mesh.receiveShadow=true;scene.add(mesh);terrain.set(key,mesh)}}
 for(const [key,mesh] of terrain)if(!keep.has(key)){scene.remove(mesh);mesh.geometry.dispose();terrain.delete(key)}
 api.releaseMeshes(keep);if(!ExoWorld.interior)terrainStream.prefetch(prefix,gx,gy,keep,ExoWorld.cave?4:ExoGraphics.current.terrainRadius+2,o.c);
 perf?.mark('terrain cache');const markerKey=sceneGeometryKey(o,ExoWorld,o.terrain?ExoTerrainCourse.rover(o.terrain):null);if(markerKey!==worldGeometryKey){const old=worldMesh.geometry;worldMesh.geometry=geometry(api.sceneGeometry(o,false,false,false,false));old.dispose();worldGeometryKey=markerKey;}
 perf?.mark('world geometry');const u=o.unit,scale=18,ground=ExoWorld.elevation(u.x,u.y),dt=Math.min(.05,Math.max(0,(o.now-lastTime)/1000));lastTime=o.now;
 const hp=o.combat?.hp??100;if(hp<lastHP)damage=1;lastHP=hp;damage=Math.max(0,damage-dt*3);
 // The close-up camera occupies the pilot's side of the conversation.
 model.visible=!o.c.storyFrame;
 {// When the camera is pressed close, EV-04 dithers to a see-through veil.
  const chest=new T.Vector3(u.x,ground+(u.altitude||0)+68,u.y),near=camera.position.distanceTo(chest),fade=o.c.firstPerson?1:Math.max(.2,Math.min(1,(near-120)/150));
  if(Math.abs(fade-mechFade)>.01||fade===1&&mechFade!==1){
   mechFade=fade;
   for(const m of mechMaterials){m.opacity=fade;if(m.alphaHash!==(fade<1)){m.alphaHash=fade<1;m.needsUpdate=true;}}
  }}
 model.position.set(u.x,ground+(u.altitude||0)+floorOffset*scale,u.y);{const hit=(typeof ExoContact!=='undefined'?ExoContact:null)?.state;if(hit&&!o.reduced){model.position.x+=hit.leanX*5;model.position.z+=hit.leanY*5;model.position.y-=Math.min(1,Math.hypot(hit.leanX,hit.leanY))*2.5;}}model.scale.setScalar(scale);const bodyBlend=1-Math.exp(-dt*9);bodyPitch+=((u.flight?.pitch||0)-bodyPitch)*bodyBlend;bodyBank+=((u.flight?.bank||0)-bodyBank)*bodyBlend;model.rotation.set(-bodyPitch,-u.angle,bodyBank,'YXZ');
 const target=(!o.fireCourse?.active&&(o.combat?.aimAssist===false||o.combat?.targetInfo?.kind!=='fireable'))?null:o.combat?.enemies.find(e=>e.id===o.combat.target&&e.hp>0);let aimYaw=0,aimPitch=0;
 if(target){if(u.flight)aimPitch=Math.atan2(ExoWorld.elevation(target.x,target.y)+65-ground-(u.altitude||0)-65,Math.hypot(target.x-u.x,target.y-u.y))+(u.flight.pitch||0);aimYaw=Math.atan2(target.x-u.x,-(target.y-u.y))-u.angle;aimYaw=Math.atan2(Math.sin(aimYaw),Math.cos(aimYaw));}
 poseAegis(rig,(u.distance||0)*.07,{speed:Math.min(1,(o.motion.speed||0)/95),distance:u.distance||0,run:o.motion.boosting||o.motion.sprinting,aimYaw,aimPitch,recoil:u.recoil||0,damage,dt,sampleHeight:ExoWorld.elevation,flight:u.flight,idleTime:o.now/1000,saber:!o.fireCourse?.active?o.combat?.saber:null});
 const armed=!o.fireCourse?.active;weaponRig.update(o.combat,armed,o.now/1000,!!o.reduced);model.updateMatrixWorld(true);armorBatch?.sync();weaponLayer.update(o.combat,u,o.now/1000,ExoWorld.elevation,rig,armed,weaponRig,camera,!!o.reduced);dropLayer.update(o.fireCourse?.active?o.fireCourse.battle:o.combat,o.now/1000,ExoWorld.elevation,!!o.reduced);muzzleFlash.visible=!armed&&(u.recoil||0)>.5;flightEffects.update(u,o.motion,o.now/1000,ground,!!o.reduced);
 thingsView?.update(u,ExoWorld);depotView?.update(u,ExoWorld,o.reduced?0:o.now/1000);towView?.update(u,ExoWorld,camera);perf?.mark('robot/weapon animation');fieldStory.update(u,ExoWorld,o.reduced?0:o.now/1000,o.valley.actors.lin);surveyWorld.update(u,ExoWorld,o.reduced?0:o.now/1000);trainingGround.update(o);terrainWilds.update(u,ExoWorld,o.now/1000,!!o.reduced);biomes.update(u,camera,o.now/1000,!!o.reduced);
 trailBlooms.update(u,o.now/1000,!!o.reduced,ExoGraphics.current.id==='low');
 const openAir=!ExoWorld.cave&&!ExoWorld.interior;
 renderer.toneMappingExposure=openAir?1.04:.90;
 const weather=climate(u.x,u.y),flagship=ExoWorld.interior?.structure.id===FLAGSHIP;
 const low=ExoGraphics.current.id==='low';
 const rain=valleyScenery.update(o,camera,low);
 resonance.update(o,preparing||document.hidden||document.getElementById('modal')?.open||ExoFieldStory.panelOpen);
 valleyActors.update(o.valley.actors,u,o.now/1000,!!o.reduced,low);
 surfaceDetails.update(u,o.now/1000,!!o.reduced,low,camera,rain);
 updateAegisSurface(model,u,ExoWorld,{rain,ash:weather},dt,low);
 groundContact.update(u,ExoWorld,trainingGround.surfaceHeight);regionalLandmarks.update(u,ExoWorld);exteriorGround.update(u,ExoWorld);k09Hero.update(u,ExoWorld);ashland.update(u,camera,o.now/1000,!!o.reduced);hangarArt.update(u,ExoWorld,o.now/1000);facilityLayer.update(u,ExoWorld);clueLayer.update(u,ExoWorld,o.reduced?0:dt);worldDetails.update(u,ExoWorld);roadside.update(u);caverns.update(u,ExoWorld);guideLights.update(u,ExoWorld);routeGuide?.update(u,o.now,!!o.fireCourse?.active||!!o.combat?.trial,!!o.reduced);repairLamps?.update(u,ExoWorld,o.now);guideLightPool.update(u,[guideLights.root,repairLamps?.root,trainingGround.root,terrainWilds.root,caverns.lanterns],!ExoWorld.interior);guardian.update(u,ExoWorld,o.combat,o.now/1000,!!o.reduced);hemi.intensity=flagship?.62:ExoWorld.interior?.50:ExoWorld.cave?.55:1.51;renderer.shadowMap.enabled=ExoGraphics.current.shadows;sun.castShadow=ExoGraphics.current.shadows&&!flagship&&renderProbe!=='unshadowed';sun.intensity=flagship?.18:ExoWorld.interior?.08:ExoWorld.cave?.6:3.88-weather*.97-rain*.41;lantern.visible=!!ExoWorld.cave&&!ExoWorld.interior;lantern.position.set(u.x,ground+160,u.y);if(ExoWorld.cave)scene.fog.color.setHex(0x06151e);else scene.fog.color.setHex(0x718ca4).lerp(new T.Color(0x607991),weather).lerp(new T.Color(0x8d9fb1),rain*.62);scene.fog.near=flagship?1000:ExoWorld.cave?700:320-rain*165;scene.fog.far=flagship?1750:ExoWorld.cave?2400:Math.round(ExoGraphics.current.fogFar*(1-rain*.25));sun.color.setHex(ExoWorld.cave?0xe4ecff:0xffc18d).lerp(new T.Color(0xc3d6cf),ExoWorld.cave?0:weather);hemi.color.setHex(ExoWorld.cave?0xb7d8ff:0x98c6ff);hemi.groundColor.setHex(openAir?0x574456:0x2a2622);
 perf?.mark('world effects');creatureLayer.update(o.combat.drill?{...o.combat,enemies:[]}:o.combat,u,o.combat.time||o.now/1000,ExoWorld.elevation,camera,!!o.reduced);
 perf?.mark('creature animation');mechFill.position.copy(camera.position);mechFill.position.y+=200;mechFill.target.position.set(u.x,ground+70+(u.altitude||0),u.y);mechFill.intensity=ExoWorld.cave?.26:openAir?.91:.42;sun.position.set(u.x-990,ground+(u.altitude||0)+491,u.y-710);sun.target.position.set(u.x,ground+(u.altitude||0),u.y);{orbitalTraffic.update(o,camera);const far=orbitalTraffic.root.visible?8700:Math.min(9000,scene.fog.far+400);if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix();}spaceSky.mesh.scale.setScalar(Math.min(1,far*.9/7800));}camera.updateMatrixWorld();terrainStream.cull(terrain,camera);sun.updateMatrixWorld();sun.target.updateMatrixWorld();sun.shadow.updateMatrices(sun);biomes.cull(camera,sun.castShadow?sun.shadow.getFrustum():null);instanceCuller.prepare(camera);for(const batch of [...worldDetails.stones,ashland.rocks,...surfaceDetails.ridge])instanceCuller.cull(batch,sun.castShadow?sun.shadow.getFrustum():null);const earlyZ=renderProbe!=='single'&&ExoGraphics.current.depthPrepass;
 if(preparing||!earlyZ)hardwareShadows?.prepare(scene,null,preparing);
 perf?.mark('instance culling');if(preparing)return true;shaderGate?.poll();perf?.gpuBegin(renderer);if(!earlyZ){
  // Count all actual draws including shadows, just as in the depth path.
  const reset=renderer.info.autoReset;
  renderer.info.autoReset=false;renderer.info.reset();
  try{renderer.render(scene,camera);}finally{renderer.info.autoReset=reset;}
 }else depthPrepass.render(renderer,scene,camera,hardwareShadows);perf?.gpuEnd();perf?.mark('GPU submission');if(sampleTime&&o.now>sampleTime){adaptResolution(o.now-sampleTime,o.now);frameTimes.push(o.now-sampleTime);if(frameTimes.length>120)frameTimes.shift();}sampleTime=o.now;if(perf&&o.now-lightScanAt>1000){lightScanAt=o.now;lightStats={visible:0,active:0,point:0};scene.traverseVisible(n=>{if(n.isLight){lightStats.visible++;if(n.intensity>0)lightStats.active++;if(n.isPointLight)lightStats.point++;}});}engine.stats={quality:ExoGraphics.current.id,probe:renderProbe||'full',resolution:+renderer.getPixelRatio().toFixed(2),width:canvas.width,height:canvas.height,viewportWidth:o.w,viewportHeight:o.h,fps:frameTimes.length?Math.round(1000*frameTimes.length/frameTimes.reduce((a,b)=>a+b,0)):0,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,streaming:terrainStream.status,lights:lightStats,things:ExoSystems.stats};meter?.frame(current,o.now,engine.stats);ExoMapStatus.rendered();return true;
}

let shaderGate=null,resScale=1,resEMA=0,resHold=0,resGood=0,preparation=null,initialFrame=null,bootStep=0;
async function checkpoint(label){ExoMapStatus.phase(label,bootStep++,26);await yieldToInput();}
function prepare(o,api){
 initialFrame={o,api};
 if(preparation)return preparation;
 const prefix=ExoWorld.cave?.id||'surface',gx=Math.floor(o.c.x/1000),gy=Math.floor(o.c.y/1000);
 terrainStream.prefetch(prefix,gx,gy,new Set(),ExoWorld.cave?2:ExoGraphics.current.terrainRadius);
 preparation=(async()=>{
  await assetsReady;
  await initialize();
  await checkpoint('核对脚下的地形');
  const frame=initialFrame,{o,api}=frame,prefix=ExoWorld.cave?.id||'surface',gx=Math.floor(o.c.x/1000),gy=Math.floor(o.c.y/1000),radius=ExoWorld.cave?2:ExoGraphics.current.terrainRadius;
  terrainStream.prefetch(prefix,gx,gy,new Set(),radius);
  const jobs=[];
  if(!ExoWorld.interior)for(let x=gx-radius;x<=gx+radius;x++)for(let y=gy-radius;y<=gy+radius;y++)jobs.push({x,y,lod:terrainLevel(prefix,gx,gy,x,y)});
  jobs.sort((a,b)=>Math.hypot(a.x-gx,a.y-gy)-Math.hypot(b.x-gx,b.y-gy));
  const deadline=performance.now()+4000;
  for(const {x,y,lod} of jobs){
   const key=prefix+':'+x+','+y+':'+lod;let geometry=terrainStream.take(key);
   while(!geometry&&terrainStream.status.enabled&&performance.now()<deadline){await new Promise(resolve=>setTimeout(resolve,12));geometry=terrainStream.take(key);}
   geometry??=terrainGeometry(api.mesh(x,y,lod,false),ExoWorld.elevation,true,true,true);
   const mesh=new T.Mesh(geometry,terrainMaterial);mesh.receiveShadow=true;scene.add(mesh);terrain.set(key,mesh);
   await yieldToInput();
  }
  await checkpoint('准备眼前的景物');
  render(initialFrame.o,initialFrame.api,true);
  await checkpoint('准备材质与光影');
  const textures=new Set([...Object.values(hangarKit.maps),...Object.values(canyonGroup.userData.scans)]);
  scene.traverse(object=>{for(const material of Array.isArray(object.material)?object.material:[object.material])if(material)for(const value of Object.values(material))if(value?.isTexture)textures.add(value);});
  steadyLights(scene);
  // A tight camera changes the armor shader. Warm that variant once while
  // loading so the first approach to a cliff cannot stall on shader linking.
  const faded=mechFade<1;
  try{
   for(const m of mechMaterials){m.alphaHash=!faded;m.needsUpdate=true;}
   await renderer.compileAsync(model,camera,scene);
  }finally{
   for(const m of mechMaterials){m.alphaHash=faded;m.needsUpdate=true;}
  }
  // Overlap parallel program linking with the original, paced texture upload.
  await Promise.all([renderer.compileAsync(scene,camera),(async()=>{
   for(const texture of textures){renderer.initTexture(texture);await yieldToInput();}
   await checkpoint('完成最后的光影检查');
  })()]);
  await yieldToInput();
  ExoMapStatus.phase('准备好了，即将进入原野。',1,1);shaderGate=installShaderGate(renderer,scene,camera,hardwareShadows);engine.ready=true;
 })().catch(error=>fail(error,ExoMapStatus.snapshot().state==='error'?'asset':'graphics'));
 return preparation;
}
// Lower the render resolution when frames run slow (below ~34 fps) and restore
// it after sustained headroom. Stalls and pauses (>250 ms) are ignored.
function adaptResolution(interval,now){
 if(!renderer||interval>250)return;
 resEMA=resEMA?resEMA*.94+interval*.06:interval;resGood=resEMA<21?resGood+interval:0;
 if(now<resHold)return;
 const top=Math.min(window.devicePixelRatio||1,1.25),floor=Math.min(1,(ExoGraphics.current.id==='low'?.7:.78)/top);let next=resScale;
 if(resEMA>29&&resScale>floor)next=Math.max(floor,resScale-.1);
 else if(resGood>6000&&resScale<1)next=Math.min(1,resScale+.1);
 if(next!==resScale){resScale=next;renderer.setPixelRatio(top*resScale);resHold=now+2500;resGood=0;}
}
function fail(error,kind='graphics'){engine.ready=false;ExoMapStatus.fail(kind);canvas?.remove();const legacy=document.getElementById('exo-gl');if(legacy)legacy.style.display='';console.warn('EV–04 Aegis / Blender map unavailable.',error);}
const assetsReady=(async()=>{try{const [gltf,canyon,kit,ashAssets,interiorKit,hero,flora]=await Promise.all([loadGameModel(new URL('./assets/echo9-hero-v8/Echo9_Hero_V8.glb',import.meta.url).href).then(asset=>{ExoMapStatus.loaded('mech');return asset}),loadCanyon(ExoMapStatus.loaded),loadHangarKit(),loadAshland(),loadInteriorProps().catch(e=>{console.warn('Interior prop kit unavailable; rooms keep their built-in dressing.',e);return null}),loadK09Hero().catch(e=>{console.warn('K09 detail kit unavailable; retaining the base building and lamps.',e);return null}),loadBiomeScans()]);k09Root=hero;hangarKit=kit;interiorProps=interiorKit;ashlandAssets=ashAssets;canyonGroup=canyon;Object.assign(canyonGroup.userData.scans,ashAssets.maps,flora);model=gltf.scene;applyAegisSurface(model,kit.maps);rig=createAegisRig(model);poseAegis(rig,0,{speed:0});model.updateMatrixWorld(true);floorOffset=-new T.Box3().setFromObject(model).min.y;model.traverse(obj=>{if(obj.isMesh){obj.castShadow=obj.receiveShadow=true;}});}catch(error){fail(error,'asset');throw error;}})();
assetsReady.catch(()=>{});
