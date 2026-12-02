/* Geometric sunlight at one simulated instant, independent of the display scale.
   Spherical Sun/occluders, finite solar disc and continuous penumbrae. Rotations
   remain the individual IAU bases; no camera-dependent or invented day cycles. */
(function(root){
  'use strict';
  const T=root.THREE,P=root.Physics,MAX=8,PI=Math.PI;
  function segment(t){return t<.05?t*t*t*(2/3+t*t*(-2/15+t*t*4/315)):t-Math.sin(t)*Math.cos(t);}
  function discVisibility(a,b,d){
    if(d>=a+b)return 1;
    if(b>=a+d)return 0;
    if(a>=b+d)return Math.max(0,1-b*b/(a*a));
    const x=((d-b)*(d+b)+a*a)/(2*d),h=Math.sqrt(Math.max(0,a*a-x*x));
    const overlap=a*a*segment(Math.atan2(h,x))+b*b*segment(Math.atan2(h,d-x));
    return Math.max(0,Math.min(1,1-overlap/(PI*a*a)));
  }
  function visibility(sun,sunRadius,occluders,point){
    const sx=sun.x-point.x,sy=sun.y-point.y,sz=sun.z-point.z,ds=Math.hypot(sx,sy,sz),a=Math.asin(Math.min(1,sunRadius/ds));
    let visible=1;
    for(const o of occluders){
      const x=o.position.x-point.x,y=o.position.y-point.y,z=o.position.z-point.z,dv=Math.hypot(x,y,z),dot=x*sx+y*sy+z*sz;
      if(dv>=ds||dot<=0)continue;
      if(dv<=o.radius)return 0;
      const b=Math.asin(Math.min(1,o.radius/dv)),d=Math.atan2(Math.hypot(y*sz-z*sy,z*sx-x*sz,x*sy-y*sx),dot);
      // The darkest individual disc avoids double-counting coincident shadows.
      visible=Math.min(visible,discVisibility(a,b,d));
    }
    return visible;
  }
  const shaderFunctions=`
uniform vec3 physicalSunLocal;
uniform float physicalSunRadius;
uniform vec3 physicalSunDirectionView;
uniform int solarOccluderCount;
uniform vec4 solarOccluders[${MAX}];
varying vec3 physicalSurfacePoint;
float solarSegment(float t) {
  return t < 0.05 ? t*t*t*(0.6666666667+t*t*(-0.1333333333+t*t*0.0126984127)) : t-sin(t)*cos(t);
}
float solarDiscVisibility(float a, float b, float d) {
  if(d>=a+b) return 1.0;
  if(b>=a+d) return 0.0;
  if(a>=b+d) return max(0.0,1.0-b*b/(a*a));
  float x=((d-b)*(d+b)+a*a)/(2.0*d);
  float h=sqrt(max(0.0,a*a-x*x));
  float area=a*a*solarSegment(atan(h,x))+b*b*solarSegment(atan(h,d-x));
  return clamp(1.0-area/(3.14159265359*a*a),0.0,1.0);
}
float physicalSolarVisibility() {
  vec3 s=physicalSunLocal-physicalSurfacePoint;
  float ds=length(s),a=asin(min(1.0,physicalSunRadius/ds)),visible=1.0;
  for(int k=0;k<${MAX};k++) {
    if(k>=solarOccluderCount) break;
    vec3 v=solarOccluders[k].xyz-physicalSurfacePoint;
    float dv=length(v),r=solarOccluders[k].w;
    if(dv>=ds || dot(v,s)<=0.0) continue;
    if(dv<=r) return 0.0;
    float b=asin(min(1.0,r/dv));
    float d=atan(length(cross(v/dv,s/ds)),dot(v/dv,s/ds));
    visible=min(visible,solarDiscVisibility(a,b,d));
  }
  return visible;
}
`;
  class PlanetarySolarLighting {
    constructor(bodies,motion){this.bodies=bodies;this.byId=new Map(bodies.map(b=>[b.id,b]));this.motion=motion;this.positions=new Map();this.states=new Map();this.sunRadius=this.byId.get('sun').radius;}
    update(ms,snapshot,wall=performance.now()){
      this.states.clear();this.positions.clear();
      for(const b of this.bodies.filter(b=>!b.parent)){
        const p=this.motion.tracks.get(b.id)?.position||P.heliocentric(b,ms);
        if(p)this.positions.set(b.id,new T.Vector3(...P.render(p)).multiplyScalar(P.AU));
      }
      for(const b of this.bodies.filter(b=>b.parent&&(b.major||this.motion.tracks.get(b.id)?.time===ms))){
        const parent=this.byId.get(b.parent),base=this.positions.get(b.parent);
        const track=this.motion.tracks.get(b.id);
        // Hidden tracks can be from an older selection; never reuse stale times.
        const r=track?.time===ms?track.position:this.motion.sample(b,ms,wall,parent,snapshot);
        if(base&&r)this.positions.set(b.id,base.clone().add(new T.Vector3(...P.render(r))));
      }
    }
    state(body){
      if(this.states.has(body.id))return this.states.get(body.id);
      const center=this.positions.get(body.id),sun=this.positions.get('sun');
      if(!center||!sun||body.id==='sun')return null;
      const relative=sun.clone().sub(center),ds=relative.length(),a=Math.asin(Math.min(1,this.sunRadius/ds)),occluders=[];
      for(const [id,pos] of this.positions){
        if(id===body.id||id==='sun')continue;
        const other=this.byId.get(id),v=pos.clone().sub(center),dv=v.length(),r=other.radius;
        if(!(r>0)||dv>=ds||v.dot(relative)<=0)continue;
        const angle=Math.atan2(v.clone().cross(relative).length(),v.dot(relative));
        const bound=Math.asin(Math.min(1,(r+(body.radius||1)*1.15)/dv))+a;
        if(angle<=bound)occluders.push({id,position:v,radius:r,score:angle-bound});
      }
      occluders.sort((a,b)=>a.score-b.score);
      const data={sun:relative,sunRadius:this.sunRadius,occluders:occluders.slice(0,MAX),direction:relative.clone().normalize()};
      data.visibility=visibility(relative,this.sunRadius,data.occluders,new T.Vector3());
      this.states.set(body.id,data);return data;
    }
    bind(mesh,body){
      const atmospheric=!!mesh.material.uniforms?.sunDirectionView;
      if(body.id==='sun'||(!mesh.material.isMeshStandardMaterial&&!atmospheric))return;
      const material=mesh.material,previous=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey.bind(material);
      const uniforms={physicalSunLocal:{value:new T.Vector3()},physicalSunRadius:{value:1},physicalSunDirectionView:{value:new T.Vector3(1,0,0)},physicalMeshScale:{value:mesh.scale.clone()},solarOccluderCount:{value:0},solarOccluders:{value:Array.from({length:MAX},()=>new T.Vector4())}};
      mesh.userData.solarLighting={uniforms,body};
      if(atmospheric){
        Object.assign(material.uniforms,uniforms);
        material.vertexShader='uniform vec3 physicalMeshScale;\nvarying vec3 physicalSurfacePoint;\n'+material.vertexShader.replace('void main() {','void main() {\nphysicalSurfacePoint=position*physicalMeshScale;');
        material.fragmentShader=shaderFunctions+material.fragmentShader.replace('float lit = smoothstep(-0.14, 0.25, dot(n, normalize(sunDirectionView)));','float lit = smoothstep(-0.14, 0.25, dot(n, normalize(sunDirectionView))) * physicalSolarVisibility();');
        material.needsUpdate=true;return;
      }
      material.onBeforeCompile=shader=>{
        previous(shader);Object.assign(shader.uniforms,uniforms);
        shader.vertexShader='uniform vec3 physicalMeshScale;\nvarying vec3 physicalSurfacePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nphysicalSurfacePoint=transformed*physicalMeshScale;');
        const lights=T.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometryPosition, directLight );','getPointLightInfo( pointLight, geometryPosition, directLight );\n directLight.direction=normalize(physicalSunDirectionView);\n directLight.color*=physicalSolarVisibility();');
        shader.fragmentShader=shaderFunctions+shader.fragmentShader.replace('#include <lights_fragment_begin>',lights);
      };
      const baseKey=key();material.customProgramCacheKey=()=>baseKey+'-physical-sun-v1';material.needsUpdate=true;
    }
    updateMesh(mesh,body,camera){
      const binding=mesh.userData.solarLighting,data=this.state(body);if(!binding||!data)return;
      const inverse=mesh.getWorldQuaternion(new T.Quaternion()).invert(),radius=body.radius||1,u=binding.uniforms;
      u.physicalSunLocal.value.copy(data.sun).divideScalar(radius).applyQuaternion(inverse);
      u.physicalSunRadius.value=data.sunRadius/radius;
      u.physicalSunDirectionView.value.copy(data.direction).transformDirection(camera.matrixWorldInverse);
      u.physicalMeshScale.value.copy(mesh.scale);
      u.solarOccluderCount.value=data.occluders.length;
      data.occluders.forEach((o,i)=>{const v=o.position.clone().divideScalar(radius).applyQuaternion(inverse);u.solarOccluders.value[i].set(v.x,v.y,v.z,o.radius/radius);});
      binding.direction=data.direction;binding.state=data;binding.inverse=inverse;binding.radius=radius;
    }
    static visibility=visibility;
    static discVisibility=discVisibility;
  }
  root.PlanetarySolarLighting=PlanetarySolarLighting;
})(globalThis);
