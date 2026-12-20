import * as T from './assets/ev01/three.module.mjs';

export const spaceVertex=`
varying vec3 skyDirection;
void main(){skyDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w;}
`;
export const spaceFragment=`
precision highp float;
varying vec3 skyDirection;
uniform float skyTime; uniform float stormMix;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec3(7.2,9.1,4.3);a*=.5;}return v;}
vec3 stars(vec2 uv,float scale,float chance){vec2 cell=floor(uv*scale),f=fract(uv*scale);float h=hash(vec3(cell,scale));vec2 center=vec2(hash(vec3(cell,1)),hash(vec3(cell,9)));float r=length(f-center);float aa=max(fwidth(uv.x*scale),.03);float light=(1.-smoothstep(.025,.025+aa*1.2,r))*step(1.-chance,h);return mix(vec3(.6,.76,1.),vec3(1.,.83,.62),hash(vec3(cell,3)))*light;}
float sphere(vec3 d,vec3 center,float radius){float b=dot(d,center),q=b*b-dot(center,center)+radius*radius;return q>0.&&b>0.?b-sqrt(q):1e5;}
vec3 gasGiant(vec3 n,vec3 pole){
 // Latitude in the equatorial plane of the rings. The thin turbulent layers
 // follow the curvature all the way around the limb of the planet.
 float a=dot(n,pole);
 vec3 q=vec3(n.x*5.,a*27.,n.z*5.);
 float eddy=fbm(n*6.);
 float f=fbm(q+eddy*2.);
 float streamline=a+.021*eddy+.006*f;
 float bands=.34+.32*f+.17*sin(streamline*71.)+.07*sin(streamline*133.+f*3.)+.045*sin(streamline*343.+eddy);
 vec3 gas=mix(vec3(.009,.033,.093),vec3(.49,.68,.86),bands);
 gas=mix(gas,vec3(.81,.47,.28),smoothstep(.56,.9,f)*.52);
 return gas*(.77+.32*fbm(q*vec3(4.,7.,4.)+f*2.));
}
void main(){
 vec3 d=normalize(skyDirection);
 vec3 sun=normalize(vec3(-.585,.147,-.798));
 float h=max(0.,d.y);
 float angle=length(d-sun);
 vec3 night=mix(vec3(.0018,.004,.018),vec3(.012,.065,.145),exp(-h*4.8));
 vec3 horizonColor=mix(vec3(.177,.318,.468),vec3(.70,.351,.21),exp(-angle*2.6));
 vec3 color=mix(night,horizonColor,exp(-h*11.5));
 float f=fbm(d*4.+vec3(3,0,1)),dust=fbm(d*22.+f);
 float x=dot(d,normalize(vec3(-.46,.75,.46)))+.09+(f-.5)*.38;
 float lane=exp(-x*x*35.);
 color+=lane*pow(dust,2.)*mix(vec3(.105,.037,.20),vec3(.008,.18,.23),f);
 vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);
 color+=(stars(uv,950.,.046)*.78+stars(uv,420.,.022)+stars(uv,195.,.012)*1.35)*smoothstep(.065,.39,h)*(.28+lane*.79);
 // The primary and the companion moon share the same sidelight.
 vec3 center=normalize(vec3(-.314,.224,-.923))*40.;
 vec3 ringN=normalize(vec3(-.249,.955,.128));
 float radius=9.65,planetT=sphere(d,center,radius);
 float limb=abs(length(cross(d,center))-radius)/radius;
 if(planetT<1e4){
   vec3 n=normalize(d*planetT-center);
   float l=dot(n,sun);
   vec3 albedo=gasGiant(n,ringN);
   float rim=pow(1.-clamp(dot(n,-d),0.,1.),2.7);
   float day=smoothstep(-.47,.142,l);
   vec3 body=albedo*(.135+day*.92)+vec3(.005,.015,.044);
   body+=rim*mix(vec3(.05,.26,.49),vec3(1.,.59,.235),day)*(.8+day);
   color=mix(body,horizonColor,exp(-h*11.)*.68);
 }
 if(dot(d,center)>0.)color+=vec3(.063,.28,.53)*exp(-limb*73.);
 float denom=dot(d,ringN);
 float ringT=dot(center,ringN)/max(denom,.0001);
 float r=length(d*ringT-center);
 if(ringT<planetT&&r>11.3&&r<22.1){
   float grain=.51+.16*sin(r*4.)+.105*sin(r*11.7)+.024*sin(r*26.);
   float edge=smoothstep(11.3,12.,r)*(1.-smoothstep(21.6,22.1,r));
   float gap=smoothstep(.24,.35,abs(r-17.5))*smoothstep(.035,.11,abs(r-13.4));
   float fade=1.-.61*smoothstep(18.,19.,r);
   vec3 ring=mix(vec3(.29,.49,.69),vec3(1.22,.84,.51),exp(-angle*2.2));
   color=mix(color,ring*(.65+grain),edge*gap*fade*(.20+.6*grain)*(.65+.35*smoothstep(0.,.24,h)));
 }
 vec3 moon=normalize(vec3(.506,.23,-.84))*46.;float moonT=sphere(d,moon,2.47);
 if(moonT<1e4){
   vec3 n=normalize(d*moonT-moon);
   color=mix(vec3(.16,.20,.29),vec3(.78,.79,.75),fbm(n*26.))*(.075+.94*max(0.,dot(n,sun)));
 }
 // Wind shears the high, thin layers into bands over the horizon.
 vec3 cloudP=d*vec3(6.,33.,6.)+vec3(skyTime*.0015,0.,skyTime*.0004);
 float bank=fbm(cloudP+f),layer=bank+fbm(cloudP*3.7+bank*2.)*.18;
 float cover=smoothstep(.538,.709,layer)*(1.-smoothstep(.07,.34,h));
 vec3 vapor=mix(vec3(.042,.088,.185),vec3(.296,.447,.601),bank);
 vapor+=vec3(1.,.465,.18)*(.25+.66*(1.-smoothstep(.575,.69,layer)))*exp(-angle*3.6);
 color=mix(color,vapor,cover*(.5+stormMix*.4));
 color+=vec3(1.,.495,.236)*(planetT<1e4?.38:1.)*(.73*exp(-angle*5.6)+1.63*exp(-angle*25.)+4.*(1.-smoothstep(.012,.015,angle)));
 color+=vec3(.63,.31,.10)*exp(-abs(d.y-sun.y)*222.)*exp(-angle*6.);
 color=mix(color,horizonColor,smoothstep(-.012,.06,-d.y));
 color=mix(color,color*.62+vec3(.04,.067,.10)*smoothstep(.22,.6,layer),stormMix*.65);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}
`;

export function createSpaceSky(renderer){
 const geometry=new T.SphereGeometry(7800,32,20),material=new T.ShaderMaterial({vertexShader:spaceVertex,fragmentShader:spaceFragment,uniforms:{skyTime:{value:0},stormMix:{value:.3}},side:T.BackSide,depthWrite:false,depthTest:true,toneMapped:false,fog:false});
 const mesh=new T.Mesh(geometry,material);mesh.name='ECHO9 celestial sky';mesh.renderOrder=1000;mesh.frustumCulled=false;
 const targets=[];let cached=null;
 if(renderer){
  // The celestial backdrop is static. Bake both weather endpoints once, preserving
  // the authored planet/rings/clouds, then blend them with two texture samples.
  const bakeScene=new T.Scene();bakeScene.add(mesh);const previous=renderer.getRenderTarget();
  for(const weather of [0,1]){const target=new T.WebGLCubeRenderTarget(1024,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});targets.push(target);material.uniforms.stormMix.value=weather;const capture=new T.CubeCamera(1,9000,target);capture.update(renderer,bakeScene);}
  renderer.setRenderTarget(previous);bakeScene.remove(mesh);
  cached=new T.ShaderMaterial({vertexShader:spaceVertex,fragmentShader:'varying vec3 skyDirection;uniform samplerCube clearSky;uniform samplerCube stormSky;uniform float stormMix;void main(){vec3 d=normalize(skyDirection);gl_FragColor=mix(textureCube(clearSky,d),textureCube(stormSky,d),stormMix);\n#include <colorspace_fragment>\n}',uniforms:{clearSky:{value:targets[0].texture},stormSky:{value:targets[1].texture},stormMix:{value:.3}},side:T.BackSide,depthWrite:false,depthTest:true,toneMapped:false,fog:false});mesh.material=cached;
 }
 return {mesh,update(camera,underground=false,storm=.3,time=0){mesh.position.copy(camera.position);mesh.visible=!underground;(cached||material).uniforms.stormMix.value=storm;if(!cached)material.uniforms.skyTime.value=time},dispose(){geometry.dispose();material.dispose();cached?.dispose();targets.forEach(t=>t.dispose())}};
}
