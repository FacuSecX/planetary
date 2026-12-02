/* NASA Black Marble emission on Earth's existing UVs. Solar masking uses the
   unperturbed local surface normal, never the camera or the relief normal map. */
(function(root){
  "use strict";
  const T=root.THREE,clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
  class EarthNightLights{
    constructor(model){
      this.model=model;this.material=model.mesh.material;this.texture=null;this.started=0;
      this.center=new T.Vector3();this.inverse=new T.Quaternion();
      this.uniforms={nightSunDirectionLocal:{value:new T.Vector3(1,0,0)},nightStrength:{value:0}};
      this.data={direction:this.uniforms.nightSunDirectionLocal.value,strength:0,clouds:null,cloudOpacity:0};
      model.mesh.userData.nightLights=this.data;
      this.material.emissive.set("#ffd39a");
      this.material.emissiveIntensity=1;
      this.material.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,this.uniforms);
        shader.vertexShader="varying vec3 nightLocalNormal;\n"+shader.vertexShader.replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nnightLocalNormal = normalize(objectNormal);");
        shader.fragmentShader="uniform vec3 nightSunDirectionLocal;\nuniform float nightStrength;\nvarying vec3 nightLocalNormal;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`
#ifdef USE_EMISSIVEMAP
  float urban = texture2D(emissiveMap, vEmissiveMapUv).r;
  float softUrban = texture2D(emissiveMap, vEmissiveMapUv, 2.0).r;
  float core = pow(max(0.0, urban - 0.00392), 1.25);
  float glow = 0.2 * pow(max(0.0, softUrban - 0.00392), 1.3);
  float signalGate = smoothstep(0.012, 0.05, max(urban, softUrban));
  float solarCos = dot(normalize(nightLocalNormal), normalize(nightSunDirectionLocal));
  float darkness = 1.0 - smoothstep(-0.18, 0.035, solarCos);
  totalEmissiveRadiance *= (core + glow) * signalGate * darkness * nightStrength;
#else
  totalEmissiveRadiance = vec3(0.0);
#endif
`);
      };
      this.material.customProgramCacheKey=()=>"earth-black-marble-2016-v1";
    }
    setMap(texture){
      texture.colorSpace=T.NoColorSpace;
      this.texture=texture;this.material.emissiveMap=texture;this.material.needsUpdate=true;
      this.started=performance.now();
    }
    clear(){this.texture=null;this.uniforms.nightStrength.value=0;this.data.strength=0;}
    update(sunPosition,enabled,now){
      this.model.group.getWorldPosition(this.center);
      this.model.axis.getWorldQuaternion(this.inverse).invert();
      const physical=this.model.mesh.userData.solarLighting?.direction;
      if(physical)this.uniforms.nightSunDirectionLocal.value.copy(physical);
      else this.uniforms.nightSunDirectionLocal.value.copy(sunPosition).sub(this.center);
      this.uniforms.nightSunDirectionLocal.value.normalize().applyQuaternion(this.inverse);
      this.data.strength=enabled&&this.texture?1.65*smooth(0,650,now-this.started):0;
      this.uniforms.nightStrength.value=this.data.strength;
      const clouds=this.model.atmospheres.find(mesh=>mesh.material.alphaMap);
      this.data.clouds=clouds?.visible?clouds.material.alphaMap:null;
      this.data.cloudOpacity=clouds?.visible?clouds.material.opacity:0;
    }
    getState(){return {enabled:this.data.strength>0,ready:!!this.texture,width:this.texture?.image?.width||0,file:this.texture?.userData.assetFile||null,sunDirectionLocal:this.data.direction.toArray(),strength:this.data.strength,referenceYear:2016,cloudOpacity:this.data.cloudOpacity};}
    static visibility(solarCos){return 1-smooth(-.18,.035,solarCos);}
  }
  root.EarthNightLights=EarthNightLights;
})(globalThis);
