import * as T from './assets/ev01/three.module.mjs';

// One instanced patch for the trail shoulders. Real folds and cupped petals
// hold their silhouette as the camera orbits. Nothing here participates in
// collision, lamp placement or route selection.
function patchGeometry(){
  const coords=[], colors=[];
  const face=(a,b,c,shade)=>{
    coords.push(...a,...b,...c);
    colors.push(...shade,...shade,...shade);
  };
  for(let k=0;k<13;k++){
    const a=k*2.4, x=Math.cos(a)*(k+3)*1.45,z=Math.sin(a)*(k+3)*1.35;
    const side=[Math.cos(a+1.57),Math.sin(a+1.57)];
    const h=7+(k*17%7),root=[x,-2,z],tip=[x+Math.sin(a)*5,h,z+Math.cos(a)*4];
    const l=[x+side[0]*1.5,h*.48,z+side[1]*1.5],r=[x-side[0]*1.4,h*.48,z-side[1]*1.4];
    face(root,l,r,[.018,.065,.099]);
    face(r,l,tip,[.039,.24,.29]);
    if(k%3)continue;
    face(root,[x+.9,-2,z+.4],tip,[.071,.12,.24]);
    for(let j=0;j<5;j++){
      const t=j*Math.PI*.4+a;
      const edge=b=>[tip[0]+Math.cos(b)*3.5,h+1.7+1.2*Math.sin(b),tip[2]+Math.sin(b)*3.5];
      const outer=[tip[0]+Math.cos(t)*3.3,h+5+2.3*Math.sin(t),tip[2]+Math.sin(t)*3.3];
      face(tip,edge(t-.56),outer,[1,.82,.65]);
      face(tip,outer,edge(t+.56),[.88,.65,.59]);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
}

export function createTrailBlooms(scene,world,paths){
  const clock={value:0}, pilot={value:new T.Vector3()},range={value:850};
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,toneMapped:false,
    uniforms:{clock,pilot,range},
    vertexShader:`
      uniform float clock,range;
      uniform vec3 pilot;
      varying vec3 tint;
      void main(){
        vec3 anchor=instanceMatrix[3].xyz;
        float farFade=1.-smoothstep(range*.72,range,distance(anchor,cameraPosition));
        vec3 p=(instanceMatrix*vec4(position*farFade,1.)).xyz;
        vec2 delta=p.xz-pilot.xz;
        float upright=clamp(position.y*.065,0.,1.);
        float air=sin(clock*1.64+anchor.x*.012+anchor.z*.009);
        float push=1.-smoothstep(16.,66.,length(delta));
        p.xz+=upright*(vec2(2.8,1.)*air+delta/max(1.,length(delta))*push*10.);
        p.y-=push*upright*5.;
        float field=sin(anchor.x*.07+anchor.z*.024);
        vec3 petal=field<-.18?vec3(.022,.85,1.85):field<.5?vec3(.08,.61,1.36):vec3(.48,.36,1.18);
        tint=color.r>.7?color*petal*(.36+.54*upright+.10*air):color*(.68+.12*air);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`
  });
  material.userData.skipDepthPrepass=true;
  const mesh=new T.InstancedMesh(patchGeometry(),material,160);
  mesh.name='Trail shoulders / windflowers';mesh.frustumCulled=false;mesh.count=0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
  const marker=new T.Object3D(),banks=[];
  let seed=914;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(const road of paths)for(let j=1;j<road.points.length;j++){
    const a=road.points[j-1],b=road.points[j],dx=b.x-a.x,dz=b.y-a.y,l=Math.hypot(dx,dz);
    if(!l)continue;
    for(let s=24;s<l;s+=66+rand()*83){
      const edge=(rand()<.5?1:-1)*(98+rand()*65);
      for(let i=0;i<3;i++){
        const x=a.x+(dx*s-dz*edge)/l+rand()*74-37;
        const z=a.y+(dz*s+dx*edge)/l+rand()*74-37;
        if(typeof ExoTrainingGround!=='undefined'&&ExoTrainingGround.contains(x,z,40))continue;
        if(typeof ExoStoryRoute!=='undefined'&&ExoStoryRoute.bay&&Math.hypot(ExoStoryRoute.bay.x-x,ExoStoryRoute.bay.y-z)<245)continue;
        if(world.roadDistance(x,z)<72||world.slope(x,z)>.55||world.structures.some(b=>Math.abs(b.x-x)<b.w*.5+48&&Math.abs(b.y-z)<b.d*.5+48))continue;
        const scale=.7+.65*rand();
        marker.position.set(x,world.elevation(x,z)-.5,z);
        marker.rotation.y=rand()*Math.PI*2;marker.scale.setScalar(scale);marker.updateMatrix();
        banks.push({x,z,matrix:marker.matrix.clone()});
      }
    }
  }
  let cx=-Infinity,cz=0,reach=0;
  function update(u,time,reduced,low){
    mesh.visible=!world.cave&&!world.interior&&(!u.flight||u.altitude<240);
    if(!mesh.visible)return;
    clock.value=reduced?0:time;
    pilot.value.set(u.x,0,u.y);
    range.value=low?580:940;
    const radius=range.value+280;
    if(reach===radius&&Math.hypot(cx-u.x,cz-u.y)<140)return;
    cx=u.x;cz=u.y;reach=radius;mesh.count=0;
    for(let i=0;i<banks.length;i+=low?2:1){
      const p=banks[i];
      if((cx-p.x)**2+(cz-p.z)**2>radius*radius)continue;
      mesh.setMatrixAt(mesh.count++,p.matrix);
      if(mesh.count===mesh.instanceMatrix.count)break;
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {mesh,update,dispose(){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();}};
}
