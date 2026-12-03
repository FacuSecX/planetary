/* Earth's diffuse twilight, separate from direct sunlight and city emission.
   Solar depression drives a smooth civil/nautical/astronomical falloff, not
   a clock offset. This display approximation is not a lux/weather model. */
(function(root){
  'use strict';
  const clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
  const glsl=`
uniform float earthTwilightEnabled;
float earthTwilightIrradiance(float altitude) {
  float depression=max(0.0,-altitude);
  return 0.06*exp2(-depression/1.5)*(1.0-smoothstep(6.0,18.0,depression))*(1.0-smoothstep(0.0,3.0,altitude));
}
`;
  class EarthTwilight{
    constructor(model){
      this.uniform={value:1};this.model=model;
      for(const mesh of [model.mesh,...model.atmospheres].filter(m=>m.material.isMeshStandardMaterial)){
        const material=mesh.material,previous=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey();
        mesh.userData.earthTwilight=this.uniform;
        material.onBeforeCompile=shader=>{
          previous(shader);shader.uniforms.earthTwilightEnabled=this.uniform;
          shader.fragmentShader=glsl+shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  float earthSolarCos=dot(normalize(physicalSurfacePoint),normalize(physicalSunLocal-physicalSurfacePoint));
  float earthSolarAltitude=asin(clamp(earthSolarCos,-1.0,1.0))*57.2957795131;
  float earthSky=earthTwilightEnabled*earthTwilightIrradiance(earthSolarAltitude)*physicalSolarVisibility();
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(0.42,0.60,1.0)*earthSky;
`);
        };
        material.customProgramCacheKey=()=>key+'-earth-twilight-v1';material.needsUpdate=true;
      }
    }
    update(enabled){this.uniform.value=enabled?1:0;}
    static irradiance(altitude){const depression=Math.max(0,-altitude);return .06*2**(-depression/1.5)*(1-smooth(6,18,depression))*(1-smooth(0,3,altitude));}
  }
  root.EarthTwilight=EarthTwilight;
})(globalThis);
