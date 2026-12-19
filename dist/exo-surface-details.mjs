// Valley exposures. World X/Z are the route's X/Y. The cut faces share the
// terrain's scanned rock shader and its world-space bedding, so mineral bands
// continue through isolated spurs. No terrain, route or collision edits.
import * as T from './assets/ev01/three.module.mjs';
import {scannedMaterial,setSurfaceRain} from './exo-world-details.mjs?v=20261219-living114';

const TAU=2*Math.PI;
const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const sat=v=>Math.min(1,Math.max(0,v));
const ease=(x,lo,hi)=>{const t=sat((x-lo)/(hi-lo));return t*t*(3-2*t);};

// Position along the approach, signed offset from its centre, along/across
// half-widths, exposed height. Alternating shelves frame the valley turns.
// The central sky window above the first beacon is deliberately left open.
const exposures=[
  [.08, 341, 94, 69,151], [.43, 408,127, 81,259],[.58, 315,74,47,109],
  [.84, 458,100,63,198], [.36,-574,132,76,132],[.96,-395,94,73,165],
  [1.19,-493,131,84,245],[1.33,-412,86,58,151],[1.02,344,88,57,158],
  [1.51, 435,144,93,269],[1.84, 335,98,62,149],[1.90,-406,105,69,234],
  [2.18,-513,131,100,325],[2.39,-372,82,54,121],[2.45,466,148,90,218],
  [2.72, 364,90,62,148],[2.85,-448,121,82,178],[3.08, 451,94,73,243],
  [3.22,-392,99,58,146],[3.44,375,121,76,215],[3.78,412,137,90,185],
  [4.17,-527,136,90,138],[4.35,450,143,82,156],[4.60,339,84,55,104]
];
const clearings=[[1714,9160],[1854,8730],[2080,8390],[2436,8160],[3010,7600],[4195,6480]];
function point(line,s,lateral){
  const i=Math.floor(s),a=line[i],b=line[i+1],dx=b.x-a.x,dz=b.y-a.y,d=Math.hypot(dx,dz)||1;
  return {x:a.x+dx*(s-i)-dz*lateral/d,z:a.y+dz*(s-i)+dx*lateral/d,yaw:Math.atan2(-dz,dx)};
}

// Build a broken, tapering mass out of offset beds. Individual slits are actual
// recesses in the silhouette. The face normals retain tool-sharp joint edges.
function shale(seed,pebble=false){
  const rng=random(seed),sides=pebble?5:10;
  const levels=pebble?[[-.66,.84],[.43,1],[.81,.58]]:[
    [-1.48,1.04],[-.15,1.10],[.06,.99],[.15,.89],[.18,.97],
    [.40,.92],[.48,.78],[.51,.85],[.69,.81],[.78,.65],[.82,.69],[.93,.59],[1,.41]];
  const p=[],c=[],n=[],rings=[];
  const rim=Array.from({length:sides},(_,j)=>{
    const a=TAU*(j+rng()*.41)/sides,wide=.80+rng()*.19;
    return [Math.sin(a)*wide,Math.cos(a)*wide,(rng()-.5)*.10];
  });
  const tilt=(rng()-.5)*.21,lean=(rng()-.5)*.33;
  for(const [h,r] of levels)rings.push(rim.map(([x,z,d])=>{
    const wear=r*(.93+rng()*.1),v=sat(h);
    return new T.Vector3(x*wear+lean*v,h+tilt*x+z*.043+d*(.35+v),z*wear-.10*v);
  }));
  const normal=new T.Vector3(),side=new T.Vector3();
  function tri(a,b,d,tone){
    normal.subVectors(b,a).cross(side.subVectors(d,a)).normalize();
    const variation=tone*(.86+rng()*.20);
    for(const v of [a,b,d]){
      p.push(v.x,v.y,v.z);n.push(normal.x,normal.y,normal.z);
      const open=variation*(.64+.36*sat(v.y*1.6+.42));
      c.push(open,open*.966,open*.91);
    }
  }
  for(let i=0;i<sides;i++){
    const next=(i+1)%sides;
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j],shade=pebble?.73:[5,8,11].includes(j)?.48:.91;
      tri(a[i],a[next],b[next],shade);tri(a[i],b[next],b[i],shade);
    }
    const top=rings.at(-1);
    tri(top[i],top[next],new T.Vector3(lean,pebble?1:1.04,-.09),1);
  }
  const geo=new T.BufferGeometry();
  for(const [key,values] of [['position',p],['normal',n],['color',c]])geo.setAttribute(key,new T.Float32BufferAttribute(values,3));
  geo.computeBoundingBox();geo.computeBoundingSphere();
  return geo;
}

function ridgeRows(world,paths){
  const line=paths.find(p=>p.id==='crash')?.points,rows=[],r=random(81924);
  if(!line||line.length<6)return rows;
  const colors=[0xc4b998,0x8f98a2,0xac9683,0x969284];
  for(const [s,side,w,d,h] of exposures){
    const origin=point(line,s,side),yaw=origin.yaw,dx=Math.cos(yaw),dz=-Math.sin(yaw);
    for(let j=0;j<5;j++){
      const a=j?((j%2?1:-1)*(.44+r()*.74))*w:0;
      const b=j?-Math.sign(side)*d*(.3+r()*.95):0;
      const x=origin.x+a*dx-b*dz,z=origin.z+a*dz+b*dx;
      const sx=w*(j?.30+r()*.39:1),sz=d*(j?.41+r()*.34:1),sy=h*(j?.23+r()*.54:1);
      const radius=Math.max(sx,sz)*1.39;
      if(world.roadDistance(x,z)<radius+113||clearings.some(([u,v])=>Math.hypot(u-x,v-z)<radius+100))continue;
      if(world.structures.some(q=>Math.abs(q.x-x)<q.w/2+radius+60&&Math.abs(q.y-z)<q.d/2+radius+60))continue;
      rows.push({x,z,y:(world.surfaceElevation||world.elevation)(x,z),yaw:yaw+(r()-.5)*.57,sx,sz,sy,radius,main:!j,spall:j,
        tone:new T.Color(colors[Math.floor(r()*colors.length)]),variant:Math.floor(r()*3)});
    }
  }
  return rows;
}

// Grain clusters gather along the road shoulder with occasional stones between
// the twin wheel runs. Placement depends on route geometry, never on frame rate.
function scatterRows(paths){
  const r=random(374001),all=[];
  const shades=[0xb8a793,0x937e6e,0x627179,0x9a9e95,0xc3b59a].map(c=>new T.Color(c));
  for(const {points} of paths)for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.y-a.y,l=Math.hypot(dx,dz);
    for(let t=4+r()*11;t<l;t+=19+r()*26){
      const small=r()<.15;
      const center=point(points,i-1+t/l,(r()<.5?-1:1)*(small?r()*7:44+r()*63));
      const count=small?4:5+Math.floor(r()*5);
      for(let j=0;j<count;j++){
        const s=(small?.55:1)*(.98+Math.pow(r(),2)*5.6);
        const x=center.x+(r()-.5)*27,z=center.z+(r()-.5)*27;
        all.push({x,z,sx:s,sy:s*(.23+r()*.35),sz:s*(.47+r()*.49),yaw:r()*TAU,tone:shades[Math.floor(r()*shades.length)]});
      }
    }
  }
  return all;
}

// Match the *rendered* 25-unit triangle, including the diagonal of each cell.
// Using only the analytic elevation leaves small objects floating on bends.
function footprint(world,anchor){
  const x=Math.floor(anchor.x/25)*25,z=Math.floor(anchor.z/25)*25;
  const a=(anchor.x-x)/25,b=(anchor.z-z)/25;
  const h0=world.elevation(x,z),h1=world.elevation(x+25,z+25);
  const hm=a>=b?world.elevation(x+25,z):world.elevation(x,z+25);
  const dx=(a>=b?hm-h0:h1-hm)/25,dz=(a>=b?h1-hm:hm-h0)/25;
  anchor.y=h0+(a*dx+b*dz)*25;
  anchor.align=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-dx,1,-dz).normalize());
}

function contactInk(){
  const n=48,pixels=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=(x+.5)/n*2-1,b=(y+.5)/n*2-1;
    const v=Math.pow(Math.max(0,1-a*a-b*b),1.7);
    pixels.set([255,255,255,Math.round(v*207)],(x+y*n)*4);
  }
  const texture=new T.DataTexture(pixels,n,n,T.RGBAFormat);
  texture.name='Talus / contact falloff';texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
  return new T.MeshBasicMaterial({color:0x171a1b,map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
}

export function createSurfaceDetails(scene,world,paths,textures={}){
  const root=new T.Group();root.name='Approach / cliff exposures and road aggregate';scene.add(root);
  const stone=scannedMaterial(textures,{color:0xe6dece,vertexColors:true});
  const chip=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:.025});
  const contact=contactInk(),shelves=ridgeRows(world,paths),grit=scatterRows(paths);
  const scratch=new T.Object3D(),up=new T.Vector3(0,1,0),turn=new T.Quaternion();
  function batch(geo,mat,count,name,cast=false){
    const m=new T.InstancedMesh(geo,mat,count);
    m.name=name;m.castShadow=cast;m.receiveShadow=mat!==contact;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.count=0;root.add(m);
    return m;
  }
  const ridge=[0,1,2].map(i=>batch(shale(41+328*i),stone,Math.max(1,shelves.length),'Approach / schist face '+i,true));
  const gritMesh=batch(shale(584,true),chip,830,'Freight lanes / loose shale');
  const contacts=batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),contact,830,'Freight lanes / foot-scale contact');
  let lastX=Infinity,lastZ=Infinity,rx=Infinity,rz=Infinity,cx=Infinity,cz=Infinity,lastLow;
  function push(mesh,row,tint=true){
    scratch.updateMatrix();
    const n=mesh.count++;
    mesh.setMatrixAt(n,scratch.matrix);if(tint)mesh.setColorAt(n,row.tone);
  }
  function dirty(m){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
  function update(u,time,reduced,low,camera,rain=0){
    root.visible=!world.cave&&!world.interior;
    setSurfaceRain(root.visible?rain:0,time,!low&&!reduced);
    if(!root.visible)return;
    const eye=camera?.position||{x:u.x,z:u.y},changed=lastLow!==low;
    lastLow=low;
    if(changed||Math.abs(u.x-rx)+Math.abs(u.y-rz)>5||Math.abs(eye.x-cx)+Math.abs(eye.z-cz)>5){
      rx=u.x;rz=u.y;cx=eye.x;cz=eye.z;
      for(const m of ridge)m.count=0;
      const far=low?1940:3150;
      const vx=eye.x-u.x,vz=eye.z-u.y,span2=Math.max(.001,vx*vx+vz*vz);
      for(const a of shelves){
        const du=Math.hypot(u.x-a.x,u.y-a.z);
        if(du>far+a.radius||(low&&(a.spall>2||(!a.main&&du>1270))))continue;
        // Fade into the ground before the camera or pilot intersects a face.
        // Climbing the valley remains possible even at the closest orbit.
        const t=sat(((a.x-u.x)*vx+(a.z-u.y)*vz)/span2);
        const near=Math.hypot(u.x+t*vx-a.x,u.y+t*vz-a.z)-a.radius;
        const amount=ease(near,18,105)*(1-ease(du-a.radius,far*.8,far));
        if(amount<.005)continue;
        scratch.position.set(a.x,a.y-a.sy*(1-amount)*.9,a.z);
        scratch.rotation.set(0,a.yaw,0);
        scratch.scale.set(a.sx,a.sy*amount,a.sz);
        push(ridge[a.variant],a);
      }
      for(const m of ridge)dirty(m);
    }
    gritMesh.visible=!u.flight||u.altitude<220;
    contacts.visible=gritMesh.visible&&!low;
    if(!gritMesh.visible){lastX=Infinity;return;}
    if(!changed&&Math.abs(u.x-lastX)+Math.abs(u.y-lastZ)<72)return;
    lastX=u.x;lastZ=u.y;gritMesh.count=contacts.count=0;
    const step=low?3:1,reach=low?515:810;
    for(let j=0;j<grit.length&&gritMesh.count<gritMesh.instanceMatrix.count;j+=step){
      const a=grit[j],d2=(a.x-u.x)**2+(a.z-u.y)**2;
      if(d2>reach*reach)continue;
      if(!a.align)footprint(world,a);
      const fade=1-ease(Math.sqrt(d2),reach*.78,reach);
      if(fade<.03)continue;
      scratch.position.set(a.x,a.y,a.z);scratch.quaternion.copy(a.align).multiply(turn.setFromAxisAngle(up,a.yaw));
      scratch.scale.set(a.sx*fade,a.sy*fade,a.sz*fade);push(gritMesh,a);
      if(!low){
        scratch.scale.set(a.sx*fade*3.5,1,a.sz*fade*3.25);
        scratch.position.y+=.08;push(contacts,a,false);
      }
    }
    dirty(gritMesh);dirty(contacts);
  }
  function dispose(){
    setSurfaceRain(0,0,false);root.removeFromParent();
    for(const m of root.children){m.geometry.dispose();m.dispose();}
    root.clear();stone.dispose();chip.dispose();contact.map.dispose();contact.dispose();
  }
  return {root,ridge,gritMesh,contacts,update,dispose};
}
