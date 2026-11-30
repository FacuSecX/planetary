/* Auroras integradas en la escena 3D. Posiciones magnéticas y colores documentados;
   animación ilustrativa, brillo normalizado y geometría adaptativa. */
(function(root){
  "use strict";
  const profiles={
  "earth": {
    "name": "Tierra",
    "kind": "oval",
    "pole": [
      80.65,
      -72.68
    ],
    "angle": 20,
    "base": 0.016,
    "height": 0.057,
    "gain": 1.5,
    "day": 0.018,
    "colors": [
      "#a049e9",
      "#3fff81",
      "#ef3f57"
    ],
    "spectrum": "Luz visible · verde, rojo y violeta",
    "location": "Óvalos alrededor de los polos geomagnéticos; más visibles en el hemisferio nocturno.",
    "source": "https://science.nasa.gov/sun/auroras/",
    "fieldSource": "https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html"
  },
  "jupiter": {
    "name": "Júpiter",
    "kind": "oval",
    "pole": [
      79.69,
      163.39
    ],
    "angle": 17,
    "base": 0.003,
    "height": 0.014,
    "gain": 1.8,
    "day": 0.28,
    "colors": [
      "#4245ff",
      "#4d9bff",
      "#b74dff"
    ],
    "spectrum": "UV / IR · falso color azul-violeta",
    "location": "Óvalos magnéticos, desplazados del eje de rotación. Emisión mucho más energética que la terrestre; brillo visual normalizado.",
    "source": "https://science.nasa.gov/missions/webb/nasas-webb-reveals-new-details-mysteries-in-jupiters-aurora/",
    "fieldSource": "https://lasp.colorado.edu/mop/missions/juno/coordinates/"
  },
  "saturn": {
    "name": "Saturno",
    "kind": "oval",
    "pole": [
      90,
      0
    ],
    "angle": 15,
    "base": 0.004,
    "height": 0.022,
    "gain": 1.5,
    "day": 0.035,
    "colors": [
      "#f24b63",
      "#d454b4",
      "#9b54ea"
    ],
    "spectrum": "Luz visible · rojo abajo y violeta arriba",
    "location": "Óvalos cercanos a los polos de rotación y magnéticos, casi alineados.",
    "source": "https://science.nasa.gov/photojournal/saturns-colorful-aurora/"
  },
  "uranus": {
    "name": "Urano",
    "kind": "patch",
    "pole": [
      31.4,
      53.6
    ],
    "angle": 12,
    "base": 0.02,
    "height": 0.028,
    "gain": 0.31,
    "day": 0.18,
    "colors": [
      "#526af2",
      "#86c6ed",
      "#c171df"
    ],
    "spectrum": "UV / IR · falso color",
    "location": "Parches magnéticos alejados de los polos geográficos. Dipolo inclinado 58,6°; ubicación aproximada.",
    "source": "https://science.nasa.gov/asset/hubble/hubble-spots-aurorae-on-the-planet-uranus/",
    "fieldSource": "https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranusfact.html"
  },
  "neptune": {
    "name": "Neptuno",
    "kind": "patch",
    "pole": [
      43.1,
      288
    ],
    "angle": 17,
    "base": 0.022,
    "height": 0.028,
    "gain": 0.26,
    "day": 0.16,
    "colors": [
      "#5b7bd4",
      "#60d3df",
      "#74b1ed"
    ],
    "spectrum": "Infrarrojo · falso color cian",
    "location": "Parches en latitudes medias. El campo magnético está inclinado 46,9°; no se usan óvalos en los polos geográficos.",
    "source": "https://science.nasa.gov/missions/webb/nasas-webb-captures-neptunes-auroras-for-first-time/",
    "fieldSource": "https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html"
  },
  "mars": {
    "name": "Marte",
    "kind": "diffuse",
    "pole": [
      0,
      0
    ],
    "angle": 0,
    "base": 0.022,
    "height": 0.012,
    "gain": 0.115,
    "day": 0.005,
    "colors": [
      "#427a4e",
      "#68bb74",
      "#6b9b64"
    ],
    "spectrum": "Verde visible muy tenue · también emisiones UV",
    "location": "Demostración de aurora difusa nocturna durante una tormenta solar. Marte no tiene un campo magnético global: no se dibuja un óvalo polar terrestre.",
    "source": "https://www.jpl.nasa.gov/news/nasa-observes-first-visible-light-auroras-at-mars/"
  },
  "venus": {
    "name": "Venus",
    "kind": "diffuse",
    "pole": [
      0,
      0
    ],
    "angle": 0,
    "base": 0.018,
    "height": 0.009,
    "gain": 0.075,
    "day": 0.003,
    "colors": [
      "#6c538f",
      "#aa6cb4",
      "#796aaa"
    ],
    "spectrum": "Ultravioleta · falso color tenue",
    "location": "Emisiones aurorales débiles y variables en parches del lado nocturno; sin anillos polares. Se distinguen del brillo atmosférico normal.",
    "source": "https://sci.esa.int/documents/34571/36233/1567256676635-SPICAVweb.pdf"
  },
  "mercury": {
    "name": "Mercurio",
    "kind": "surface",
    "pole": [
      90,
      0
    ],
    "angle": 0,
    "base": 0.0003,
    "height": 0,
    "gain": 0.12,
    "day": 0.6,
    "colors": [
      "#78529c",
      "#a078cf",
      "#7461aa"
    ],
    "spectrum": "Rayos X · representación científica en falso color",
    "location": "Impacto de electrones sobre zonas de la superficie relacionadas con el campo magnético. No se representa una atmósfera ni cortinas de luz visible.",
    "source": "https://www.isas.jaxa.jp/en/topics/003448.html"
  }
};
  const curtainVertex=`
uniform float time,seed,baseHeight,curtainHeight,colatitude,layer;
uniform mat3 poleBasis;
varying vec2 auroraUv;
varying vec3 planetPoint;
void main(){
 auroraUv=uv;
 float a=uv.x*6.28318530718;
 float fold=sin(a*3.+time*.09+seed)*.018+sin(a*7.-time*.12+seed*2.)*.009+sin(a*19.+seed)*.003;
 float theta=colatitude+fold+uv.y*uv.y*.006*sin(a*5.+time*.08);
 float h=curtainHeight*uv.y*(.73+.17*sin(a*11.+seed)+.10*sin(a*23.-time*.12));
 float phi=a+uv.y*.012*sin(a*7.+time*.07+seed);
 vec3 direction=vec3(sin(theta)*cos(phi),cos(theta),-sin(theta)*sin(phi));
 planetPoint=poleBasis*direction*(1.+baseHeight+h);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(planetPoint,1.);
}
`;
  const curtainFragment=`
uniform vec3 eyeLocal,sunLocal,baseColor,midColor,topColor,poleAxis;
uniform float time,seed,gain,dayFloor,ringReady;
uniform sampler2D noiseMap,ringMap;
uniform vec2 ringRadii;
varying vec3 planetPoint;
bool blocked(vec3 p,vec3 direction){
 float b=dot(p,direction),c=dot(p,p)-1.,d=b*b-c;
 return d>0.&&(-b-sqrt(max(0.,d)))>.00008;
}
float ringTransmission(vec3 p,vec3 direction){
 if(ringRadii.y<.1||abs(direction.y)<.00001)return 1.;
 float t=-p.y/direction.y;
 if(t<=0.||t>=length(eyeLocal-p))return 1.;
 float r=length((p+direction*t).xz);
 if(r<ringRadii.x||r>ringRadii.y)return 1.;
 float opacity=ringReady>.5?texture2D(ringMap,vec2((r-ringRadii.x)/(ringRadii.y-ringRadii.x),.5)).a:.7;
 return 1.-opacity*.92;
}
float nightWeight(vec3 p){
 return mix(1.,dayFloor,smoothstep(-.16,.23,dot(normalize(p),normalize(sunLocal))));
}

varying vec2 auroraUv;
void main(){
 vec3 toEye=normalize(eyeLocal-planetPoint);
 if(blocked(planetPoint,toEye))discard;
 vec2 q=auroraUv;
 float t=time*.008;
 float broad=texture2D(noiseMap,vec2(q.x*2.-t,seed*.13)).r;
 float fine=texture2D(noiseMap,vec2(q.x*7.+t,q.y*.025+seed*.37)).g;
 float grain=texture2D(noiseMap,vec2(q.x*13.-t*.7,q.y*.11+seed)).b;
 float coverage=smoothstep(.32,.65,broad);
 float rays=pow(smoothstep(.13,.84,fine),1.7);
 float heightFade=pow(max(0.,1.-q.y),.9)*smoothstep(0.,.035,q.y);
 float baseBand=exp(-pow((q.y-.075)/.065,2.))*.08;
 float light=(.12+rays*1.5)*(heightFade+baseBand)*(.72+.28*grain);
 vec3 tint=mix(baseColor,midColor,smoothstep(.02,.19,q.y));
 tint=mix(tint,topColor,smoothstep(.52,.94,q.y));
 float alpha=coverage*light*gain*nightWeight(planetPoint)*ringTransmission(planetPoint,toEye);
 gl_FragColor=vec4(tint,min(.78,alpha));
 #include <colorspace_fragment>
}
`;
  const shellVertex=`
varying vec3 planetPoint;
varying vec2 auroraUv;
void main(){planetPoint=position;auroraUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
  const shellFragment=`
uniform vec3 eyeLocal,sunLocal,baseColor,midColor,topColor,poleAxis;
uniform float time,seed,gain,dayFloor,ringReady;
uniform sampler2D noiseMap,ringMap;
uniform vec2 ringRadii;
varying vec3 planetPoint;
bool blocked(vec3 p,vec3 direction){
 float b=dot(p,direction),c=dot(p,p)-1.,d=b*b-c;
 return d>0.&&(-b-sqrt(max(0.,d)))>.00008;
}
float ringTransmission(vec3 p,vec3 direction){
 if(ringRadii.y<.1||abs(direction.y)<.00001)return 1.;
 float t=-p.y/direction.y;
 if(t<=0.||t>=length(eyeLocal-p))return 1.;
 float r=length((p+direction*t).xz);
 if(r<ringRadii.x||r>ringRadii.y)return 1.;
 float opacity=ringReady>.5?texture2D(ringMap,vec2((r-ringRadii.x)/(ringRadii.y-ringRadii.x),.5)).a:.7;
 return 1.-opacity*.92;
}
float nightWeight(vec3 p){
 return mix(1.,dayFloor,smoothstep(-.16,.23,dot(normalize(p),normalize(sunLocal))));
}

uniform float kind,colatitude,halo;
varying vec2 auroraUv;
void main(){
 vec3 direction=normalize(eyeLocal-planetPoint);
 if(blocked(planetPoint,direction))discard;
 vec3 n=normalize(planetPoint);
 float a=texture2D(noiseMap,auroraUv*vec2(3.,2.)+vec2(time*.002,seed)).r;
 float b=texture2D(noiseMap,auroraUv*vec2(11.,5.)+vec2(-time*.003,seed*.7)).g;
 float field;
 if(kind<.5){
  float theta=acos(clamp(abs(dot(n,poleAxis)),0.,1.));
  field=exp(-pow((theta-colatitude)/.04,2.))*.28;
 }else if(kind<1.5){
  float align=abs(dot(n,poleAxis));
  field=exp((align-1.)/ .035)*smoothstep(.3,.62,a)*(.5+.5*b);
 }else if(kind<2.5){
  field=smoothstep(.3,.68,a)*(.4+.6*b);
 }else{
  field=smoothstep(.7,.94,abs(dot(n,poleAxis)))*smoothstep(.32,.68,a)*(.4+.6*b);
 }
 float alpha=field*gain*nightWeight(planetPoint)*ringTransmission(planetPoint,direction);
 vec3 tint=mix(baseColor,midColor,b);
 gl_FragColor=vec4(tint,min(.28,alpha));
 #include <colorspace_fragment>
}
`;

  const T=root.THREE,$=id=>document.getElementById(id),D=Math.PI/180;
  const tiers={light:{u:64,v:5,layers:2},high:{u:224,v:10,layers:3}};
  const color=hex=>new T.Color(hex);
  function axis(profile){return new T.Vector3(...root.Physics.surface(profile.pole[0],profile.pole[1]));}
  function basis(vector){return new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vector)));}
  function noiseTexture(){
    const w=256,h=128,data=new Uint8Array(w*h*4);
    let state=50391;
    const random=()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296;};
    const grids=[4,8,16,32,64].map(size=>({size,values:Float32Array.from({length:size*size},random)}));
    const sample=(grid,x,y)=>{const n=grid.size,a=x*n,b=y*n,ix=Math.floor(a),iy=Math.floor(b),fx=a-ix,fy=b-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),v=(xx,yy)=>grid.values[((yy%n+n)%n)*n+(xx%n+n)%n];return (1-sy)*((1-sx)*v(ix,iy)+sx*v(ix+1,iy))+sy*((1-sx)*v(ix,iy+1)+sx*v(ix+1,iy+1));};
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const v=grids.map(g=>sample(g,x/w,y/h)),i=(y*w+x)*4;
      data[i]=255*(v[0]*.45+v[1]*.3+v[2]*.15+v[3]*.1);
      data[i+1]=255*(v[3]*.4+v[4]*.6);data[i+2]=255*(v[2]*.4+v[4]*.6);data[i+3]=255;
    }
    const texture=new T.DataTexture(data,w,h,T.RGBAFormat);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;texture.colorSpace=T.NoColorSpace;return texture;
  }
  function ribbonGeometry(tier){
    const positions=[],uv=[],indices=[],s=tiers[tier];
    for(let y=0;y<=s.v;y++)for(let x=0;x<=s.u;x++){const a=x/s.u*2*Math.PI;positions.push(Math.sin(.3)*Math.cos(a),Math.cos(.3)*(1+y/s.v*.06),-Math.sin(.3)*Math.sin(a));uv.push(x/s.u,y/s.v);}
    for(let y=0;y<s.v;y++)for(let x=0;x<s.u;x++){const i=y*(s.u+1)+x;indices.push(i,i+1,i+s.u+1,i+1,i+s.u+2,i+s.u+1);}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(indices);return g;
  }
  class Auroras{
    constructor({renderer,mobile=false}){
      this.renderer=renderer;this.mobile=mobile;this.compatible=renderer.mode==="compatible";this.effects=new Map();this.geometries=new Map();this.input=$("auroras");this.quality=$("aurora-quality");this.panel=$("aurora-settings");this.status=$("aurora-status");this.source=$("aurora-source");this.selected=null;this.noise=null;
      this.input.addEventListener("change",()=>this.sync());this.quality.addEventListener("change",()=>this.sync());
      this.quality.querySelector('[value="auto"]').textContent="Automática · "+(mobile?"ligera":"alta");
      this.quality.querySelector('[value="high"]').disabled=mobile||this.compatible;
      this.sync();
    }
    tier(){return this.compatible||this.mobile||this.quality.value==="light"?"light":"high";}
    select(body){this.selected=body;this.sync();}
    sync(){
      this.panel.hidden=!this.input.checked;
      const p=profiles[this.selected?.id];
      this.status.textContent=p?p.name+" · "+p.spectrum+". "+p.location:"Este cuerpo no tiene un efecto auroral instalado.";
      this.source.hidden=!p;if(p)this.source.href=p.source;
      for(const effect of this.effects.values())effect.group.visible=!this.compatible&&this.input.checked&&!this.input.disabled&&effect.lastVisible;
    }
    geometry(tier){if(!this.geometries.has(tier))this.geometries.set(tier,ribbonGeometry(tier));return this.geometries.get(tier);}
    uniforms(p,seed){
      return {time:{value:0},seed:{value:seed},eyeLocal:{value:new T.Vector3()},sunLocal:{value:new T.Vector3(1,0,0)},poleAxis:{value:axis(p)},baseColor:{value:color(p.colors[0])},midColor:{value:color(p.colors[1])},topColor:{value:color(p.colors[2])},gain:{value:p.gain},dayFloor:{value:p.day},noiseMap:{value:this.noise},ringMap:{value:this.noise},ringReady:{value:0},ringRadii:{value:new T.Vector2(0,0)},colatitude:{value:p.angle*D},baseHeight:{value:p.base},curtainHeight:{value:p.height},poleBasis:{value:new T.Matrix3()},layer:{value:0},kind:{value:p.kind==="oval"?0:p.kind==="patch"?1:p.kind==="surface"?3:2},halo:{value:0}};
    }
    create(model,tier){
      if(!this.noise&&!this.compatible)this.noise=noiseTexture();
      const p=profiles[model.body.id],group=new T.Group(),materials=[],meshes=[],seed=Object.keys(profiles).indexOf(model.body.id)*.713;
      group.name="Auroras "+model.body.id;group.visible=false;model.axis.add(group);
      const add=(geometry,vs,fs,uniforms)=>{
        const material=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms,side:T.DoubleSide,transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
        const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=p.kind==="oval"?5:4;group.add(mesh);materials.push(material);meshes.push(mesh);return mesh;
      };
      if(!this.compatible){
        if(p.kind==="oval"){
          const s=tiers[tier],north=axis(p);
          for(const sign of [1,-1])for(let layer=0;layer<s.layers;layer++){
            const u=this.uniforms(p,seed+layer*.19);u.poleBasis.value.copy(basis(north.clone().multiplyScalar(sign)));u.colatitude.value+=(layer-(s.layers-1)/2)*.005;u.gain.value=p.gain/s.layers*(tier==="light"?1.07:1);u.layer.value=layer;
            add(this.geometry(tier),curtainVertex,curtainFragment,u);
          }
        }
        const u=this.uniforms(p,seed);
        if(p.kind==="oval")u.gain.value*=.5;
        const geo=new T.SphereGeometry(1+p.base+(p.kind==="surface"?0:p.height*.18),tier==="high"?80:40,tier==="high"?48:24);
        const shell=add(geo,shellVertex,shellFragment,u);shell.userData.ownedGeometry=true;
      }
      const effect={model,profile:p,group,materials,meshes,tier,lastVisible:false,seed,time:0,eye:new T.Vector3(),sun:new T.Vector3(),pole:axis(p)};this.effects.set(model.body.id,effect);return effect;
    }
    remove(effect){for(const mesh of effect.meshes){if(mesh.userData.ownedGeometry)mesh.geometry.dispose();mesh.material.dispose();}effect.group.removeFromParent();this.effects.delete(effect.model.body.id);}
    update(model,camera,now,onScreen){
      const p=profiles[model.body.id];if(!p)return;
      let effect=this.effects.get(model.body.id);
      const visible=this.input.checked&&!this.input.disabled&&model.group.visible&&onScreen&&model.angularRadiusPx>7;
      if(!visible){if(effect){effect.lastVisible=false;effect.group.visible=false;}return;}
      const tier=this.tier();if(effect&&effect.tier!==tier){this.remove(effect);effect=null;}
      if(!effect)effect=this.create(model,tier);
      effect.lastVisible=true;effect.time=now;effect.group.visible=!this.compatible;
      model.axis.updateWorldMatrix(true,false);
      effect.eye.copy(camera.position);model.axis.worldToLocal(effect.eye);
      const rotation=model.axis.getWorldQuaternion(new T.Quaternion()).invert();
      effect.sun.copy(model.group.position).negate().normalize().applyQuaternion(rotation);
      for(const material of effect.materials){
        const u=material.uniforms;u.time.value=now;u.eyeLocal.value.copy(effect.eye);u.sunLocal.value.copy(effect.sun);
        if(model.body.id==="saturn"&&model.ring){u.ringRadii.value.set(model.body.ring[0],model.body.ring[1]);u.ringMap.value=model.ring.material.map||this.noise;u.ringReady.value=model.ring.material.map?1:0;}
      }
    }
    unblocked(p,eye){const direction=eye.clone().sub(p).normalize(),b=p.dot(direction),c=p.lengthSq()-1,d=b*b-c;return !(d>0&&-b-Math.sqrt(d)>.00008);}
    night(p,effect){const lit=T.MathUtils.smoothstep(p.clone().normalize().dot(effect.sun),-.16,.23);return 1-lit*(1-effect.profile.day);}
    point(effect,u,v,sign,layer=0){
      const p=effect.profile,a=u*2*Math.PI,t=effect.time,theta=p.angle*D+Math.sin(a*3+t*.09+effect.seed)*.008+Math.sin(a*7-t*.12+effect.seed*2)*.004+layer*.012;
      const h=p.height*v*(.73+.17*Math.sin(a*11+effect.seed)+.10*Math.sin(a*23-t*.12));
      return new T.Vector3(Math.sin(theta)*Math.cos(a),Math.cos(theta),-Math.sin(theta)*Math.sin(a)).multiplyScalar(1+p.base+h).applyMatrix3(basis(effect.pole.clone().multiplyScalar(sign)));
    }
    project(effect,p,camera,w,h){const v=effect.model.axis.localToWorld(p.clone()).project(camera);return {x:(v.x+1)*w/2,y:(1-v.y)*h/2,z:v.z};}
    paint(camera,w,h){
      if(!this.compatible||!this.input.checked||this.input.disabled)return;
      if(this.lastPaint===this.renderer.last)return;this.lastPaint=this.renderer.last;
      const ctx=this.renderer.context;ctx.save();ctx.globalCompositeOperation="lighter";
      for(const effect of this.effects.values()){
        if(!effect.lastVisible)continue;
        const p=effect.profile;
        if(p.kind==="oval"){
          for(const sign of [1,-1])for(let j=0;j<96;j++){
            const u=j/96,base=this.point(effect,u,.04,sign),top=this.point(effect,u,.9,sign);
            if(!this.unblocked(base,effect.eye)||!this.unblocked(top,effect.eye))continue;
            const a=this.project(effect,base,camera,w,h),b=this.project(effect,top,camera,w,h);
            if(a.z< -1||a.z>1)continue;
            const strength=(.28+.72*Math.pow(.5+.5*Math.sin(j*2.31+effect.seed),3))*p.gain*this.night(base,effect)*.65;
            const gradient=ctx.createLinearGradient(a.x,a.y,b.x,b.y);gradient.addColorStop(0,p.colors[1]);gradient.addColorStop(1,p.colors[2]);
            ctx.globalAlpha=strength;ctx.strokeStyle=gradient;ctx.lineWidth=Math.max(.65,effect.model.angularRadiusPx*.006);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
          }
        }else{
          for(let lat=-78;lat<=78;lat+=6)for(let lon=0;lon<360;lon+=7){
            const point=new T.Vector3(...root.Physics.surface(lat,lon,1+p.base));
            if(!this.unblocked(point,effect.eye))continue;
            const align=Math.abs(point.clone().normalize().dot(effect.pole));
            const field=p.kind==="patch"?Math.exp((align-1)/.035):p.kind==="surface"?T.MathUtils.smoothstep(align,.7,.94)*(.5+.5*Math.sin(lon*.12+lat*.18)):.15+.85*Math.pow(.5+.5*Math.sin(lon*.2+lat*.12+effect.time*.05),2);
            const opacity=field*p.gain*this.night(point,effect)*.3;if(opacity<.008)continue;
            const q=this.project(effect,point,camera,w,h);if(q.z< -1||q.z>1)continue;
            const size=Math.max(2,effect.model.angularRadiusPx*.09),g=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,size);g.addColorStop(0,p.colors[1]);g.addColorStop(1,"transparent");
            ctx.globalAlpha=opacity;ctx.fillStyle=g;ctx.fillRect(q.x-size,q.y-size,size*2,size*2);
          }
        }
      }
      ctx.restore();
    }
    getState(){return {enabled:this.input.checked,quality:this.quality.value,resolvedQuality:this.tier(),renderer:this.compatible?"canvas":"webgl",supported:Object.keys(profiles),selected:this.selected?.id,profile:profiles[this.selected?.id]||null,visible:[...this.effects.values()].filter(e=>e.lastVisible&&e.model.group.visible&&this.input.checked&&!this.input.disabled).map(e=>({id:e.model.body.id,tier:e.tier,kind:e.profile.kind,vertices:e.meshes.reduce((n,m)=>n+m.geometry.attributes.position.count,0)}))};}
  }
  root.AuroraProfiles=Object.freeze(profiles);root.PlanetaryAuroras=Auroras;
})(globalThis);
