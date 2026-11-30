/* Three.js / WebGL: fotosfera emisiva, convección y arcos de plasma ilustrativos. */
(function (root) {
  "use strict";
  const T = root.THREE;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const hash = (x, y) => {
    let n = Math.imul(x + 137, 374761393) ^ Math.imul(y + 227, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  function color(body) {
    // Tonos visuales aproximados de cuerpos negros; sin desaturación global de ACES.
    const stops = [[2500,"#ff7841"],[3050,"#ff985c"],[3650,"#ffb177"],
      [4300,"#ffd09e"],[5772,"#fff1d6"],[8000,"#e6edff"],[10000,"#cddfff"],[20000,"#b4ccff"],[40000,"#a8c4ff"]];
    const k = body.temperatureK || 5772;
    for (let i=1;i<stops.length;i++) if(k<=stops[i][0])
      return new T.Color(stops[i-1][1]).lerp(new T.Color(stops[i][1]),clamp((k-stops[i-1][0])/(stops[i][0]-stops[i-1][0]),0,1));
    return new T.Color(stops[stops.length-1][1]);
  }
  const surfaceVertex = `varying vec3 localPoint; varying vec3 eyeNormal; varying vec3 toEye;varying vec2 surfaceUv;
    void main(){localPoint=position;surfaceUv=uv;eyeNormal=normalize(normalMatrix*normal);
      vec4 p=modelViewMatrix*vec4(position,1.);toEye=-p.xyz;
      gl_Position=projectionMatrix*p;}`;
  const field = `uniform sampler2D plasmaMap;
    vec4 field(vec3 p){vec3 w=pow(abs(normalize(p)),vec3(4.));w/=max(.001,w.x+w.y+w.z);
      return texture2D(plasmaMap,p.yz)*w.x+texture2D(plasmaMap,p.zx)*w.y+texture2D(plasmaMap,p.xy)*w.z;}`;
  const atmosphereFragment = `uniform vec3 tint;uniform float time,seed;varying vec3 localPoint;varying vec3 eyeNormal;varying vec3 toEye;
    ${field}
    void main(){float mu=abs(dot(normalize(eyeNormal),normalize(toEye)));
      float envelope=smoothstep(.0,.14,mu)*(1.-smoothstep(.34,.66,mu));
      vec4 n=field(normalize(localPoint)*4.+vec3(time*.01,seed,0.));
      float strands=pow(smoothstep(.35,.8,n.g),2.);
      gl_FragColor=vec4(tint,envelope*(.035+.16*strands));
      #include <colorspace_fragment>
    }`;
  const loopVertex = `attribute float along,phase;varying float vAlong,vPhase;varying vec3 nView,eView;
    void main(){vAlong=along;vPhase=phase;vec4 p=modelViewMatrix*vec4(position,1.);
      nView=normalize(normalMatrix*normal);eView=-p.xyz;gl_Position=projectionMatrix*p;}`;
  const loopFragment = `uniform vec3 tint;uniform float time,core;varying float vAlong,vPhase;varying vec3 nView,eView;
    void main(){float face=pow(abs(dot(normalize(nView),normalize(eView))),1.5);
      float stream=.48+.52*pow(.5+.5*sin(vAlong*28.-time*1.6+vPhase),2.);
      float life=.7+.3*sin(time*.19+vPhase);
      float alpha=face*life*stream*(core>.5?.85:.20);
      vec3 rgb=mix(tint,vec3(1.),core*.12);
      gl_FragColor=vec4(rgb,alpha);
      #include <colorspace_fragment>
    }`;
  function atlas(coarse) {
    const size=coarse?256:512, grid=16, values=new Uint8Array(size*size*4);
    const smooth=n=>n*n*(3-2*n), mod=n=>(n%grid+grid)%grid;
    function noise(x,y,frequency) {
      x*=frequency;y*=frequency;const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
      const wrap=n=>(n%frequency+frequency)%frequency;
      const a=hash(wrap(i),wrap(j)),b=hash(wrap(i+1),wrap(j)),c=hash(wrap(i),wrap(j+1)),d=hash(wrap(i+1),wrap(j+1));
      return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
      const gx=x/size*grid,gy=y/size*grid,ix=Math.floor(gx),iy=Math.floor(gy);
      let first=10,second=10;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++) {
        const cx=ix+dx,cy=iy+dy;
        const px=cx+.15+.7*hash(mod(cx),mod(cy)),py=cy+.15+.7*hash(mod(cx)+31,mod(cy)+47);
        const distance=Math.hypot(gx-px,gy-py);
        if(distance<first){second=first;first=distance;}else if(distance<second)second=distance;
      }
      const i=(y*size+x)*4;
      values[i]=Math.round(255*clamp((second-first)*2.7,0,1));
      values[i+1]=Math.round(255*(noise(x/size,y/size,8)*.65+noise(x/size,y/size,32)*.35));
      values[i+2]=Math.round(255*noise(x/size,y/size,4));
      values[i+3]=Math.round(255*noise(x/size,y/size,16));
    }
    const texture=new T.DataTexture(values,size,size,T.RGBAFormat);
    texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;
    texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
    return texture;
  }
  function loopGeometry(seed,coarse,thickness) {
    const positions=[],normals=[],along=[],phases=[],indices=[];
    const count=coarse?6:12,segments=coarse?28:44,sides=coarse?5:8;
    for(let loop=0;loop<count;loop++) {
      const bundle=Math.floor(loop/3),strand=loop%3;
      const a=bundle/(count/3)*Math.PI*2+seed*.17+hash(bundle,14)*.4;
      const radial=new T.Vector3(Math.cos(a),Math.sin(a),Math.sin(seed+loop*1.7)*.35).normalize();
      const tangent=new T.Vector3(-Math.sin(a),Math.cos(a),.12*Math.cos(loop)).normalize();
      tangent.addScaledVector(radial,-tangent.dot(radial)).normalize();
      const normal=new T.Vector3().crossVectors(radial,tangent).normalize();
      const height=.14+.24*hash(bundle+Math.floor(seed*10),14)+strand*.018,width=.11+.10*hash(bundle,29)+strand*.008;
      const point=u=>radial.clone().multiplyScalar(Math.cos((u-.5)*width*2))
        .addScaledVector(tangent,Math.sin((u-.5)*width*2)).multiplyScalar(1.+height*Math.pow(Math.sin(Math.PI*clamp(u,0,1)),.82));
      const base=positions.length/3;
      for(let step=0;step<=segments;step++) {
        const u=step/segments,p=point(u),direction=point(clamp(u+.001,0,1)).sub(point(clamp(u-.001,0,1))).normalize();
        const across=new T.Vector3().crossVectors(direction,normal).normalize();
        const radius=thickness*(.65+.35*Math.sin(Math.PI*u));
        for(let side=0;side<=sides;side++) {
          const angle=side/sides*Math.PI*2,n=normal.clone().multiplyScalar(Math.cos(angle)).addScaledVector(across,Math.sin(angle));
          const v=p.clone().addScaledVector(n,radius);positions.push(...v.toArray());normals.push(...n.toArray());along.push(u);phases.push(loop*2.19+seed);
          if(step<segments && side<sides){const i=base+step*(sides+1)+side;indices.push(i,i+sides+1,i+1,i+1,i+sides+1,i+sides+2);}
        }
      }
    }
    const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute("normal",new T.Float32BufferAttribute(normals,3));geometry.setAttribute("along",new T.Float32BufferAttribute(along,1));
    geometry.setAttribute("phase",new T.Float32BufferAttribute(phases,1));geometry.setIndex(indices);geometry.computeBoundingSphere();return geometry;
  }
  class StellarRenderer {
    constructor(coarse) {
      this.coarse=coarse;this.map=atlas(true);
      const solarVariants=root.TextureAssets["sun.jpg"]?.variants;this.surfaceMap=new T.TextureLoader().load("assets/"+(solarVariants?.[coarse?"1080":"4096"]||"sun.jpg"));
      this.surfaceMap.colorSpace=T.SRGBColorSpace;this.surfaceMap.wrapS=T.RepeatWrapping;
      this.observedMap=new T.TextureLoader().load("assets/stellar/sdo-aia304.jpg");this.observedMap.colorSpace=T.SRGBColorSpace;
      this.shellGeometry=new T.SphereGeometry(1,coarse?32:48,coarse?20:32);
      const canvas=document.createElement("canvas");canvas.width=canvas.height=128;
      const ctx=canvas.getContext("2d"),g=ctx.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,"rgba(255,255,255,.20)");g.addColorStop(.40,"rgba(255,255,255,.14)");
      g.addColorStop(.65,"rgba(255,255,255,.045)");g.addColorStop(1,"rgba(255,255,255,0)");
      ctx.fillStyle=g;ctx.fillRect(0,0,128,128);this.glow=new T.CanvasTexture(canvas);
      const near=document.createElement("canvas");near.width=near.height=256;
      const nearContext=near.getContext("2d"),rim=nearContext.createRadialGradient(128,128,0,128,128,128);
      rim.addColorStop(0,"rgba(255,255,255,1)");rim.addColorStop(.60,"rgba(255,255,255,.95)");
      rim.addColorStop(.73,"rgba(255,255,255,.55)");rim.addColorStop(.90,"rgba(255,255,255,.045)");rim.addColorStop(1,"rgba(255,255,255,0)");
      nearContext.fillStyle=rim;nearContext.fillRect(0,0,256,256);this.nearGlow=new T.CanvasTexture(near);
    }
    create(body) {
      let seed=0;for(const c of body.id)seed=(seed*31+c.charCodeAt(0))%997;
      seed/=97;
      const giant=(body.solarRadius||body.radius/695700)>10;
      const scale=body.id==="star-betelgeuse"?2.7:body.id==="star-antares"?3.7:giant?5.5:body.id==="star-proxima"?11:19;
      const temperature=body.temperatureK||5772;
      const profile=temperature>=7500?"hot":temperature>=5000?"natural":giant?"incandescent":"observed";
      const preset=root.StellarPresets[profile],anchor=color({temperatureK:preset.anchorK});
      const tint=color(body),paletteScale=new T.Vector3(tint.r/anchor.r,tint.g/anchor.g,tint.b/anchor.b);
      const offset=giant?new T.Vector2((seed*.13)%1,0):new T.Vector2();
      const uniforms={tint:{value:tint},time:{value:0},seed:{value:seed},plasmaMap:{value:this.map},surfaceMap:{value:this.surfaceMap},observedMap:{value:this.observedMap},warmth:{value:clamp((8500-(body.temperatureK||5772))/4000,0,1)},temperatureK:{value:body.temperatureK||5772},cellScale:{value:scale},activity:{value:giant?.85:1.1}};
      uniforms.spotStrength={value:temperature>=7500?0:giant?.65:.9};uniforms.spotPhase={value:body.id==="sun"?0:seed*.06};
      uniforms.paletteScale={value:paletteScale};uniforms.textureOffset={value:offset};
      const material=new T.ShaderMaterial({vertexShader:surfaceVertex,fragmentShader:preset.fragment,uniforms,toneMapped:false});
      const group=new T.Group(),shellMaterial=new T.ShaderMaterial({vertexShader:surfaceVertex,fragmentShader:atmosphereFragment,uniforms,
        transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.BackSide,toneMapped:false});
      const shell=new T.Mesh(this.shellGeometry,shellMaterial);shell.scale.setScalar(1.13);group.add(shell);
      const halo=new T.Sprite(new T.SpriteMaterial({map:this.glow,color:tint,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,opacity:giant?.85:(body.temperatureK||5772)>=7500?.85:.55}));
      halo.material.opacity=preset.halo*.7;halo.scale.set(5.2,5.2,1);group.add(halo);
      const rimHalo=new T.Sprite(new T.SpriteMaterial({map:this.nearGlow,color:tint,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,opacity:.5}));
      rimHalo.scale.set(2.8,2.8,1);group.add(rimHalo);
      const loops=[];
      for(const core of [0,1]) {
        const geometry=loopGeometry(seed,this.coarse,core?.0038:.016);
        const loopUniforms={tint:{value:tint},time:uniforms.time,core:{value:core}};
        const loopMaterial=new T.ShaderMaterial({vertexShader:loopVertex,fragmentShader:loopFragment,uniforms:loopUniforms,
          transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false});
        const mesh=new T.Mesh(geometry,loopMaterial);group.add(mesh);loops.push(mesh);
      }
      return {material,group,tint,seed,profile,cellScale:scale,
        update(time,radiusPx,gain=1){uniforms.time.value=time;shell.visible=false;halo.visible=rimHalo.visible=radiusPx>.25 && gain>0;halo.material.opacity=Math.min(.75,preset.halo*.7*gain);rimHalo.material.opacity=Math.min(.8,(profile==="hot"?.58:.5)*gain);loops.forEach(loop=>loop.visible=preset.loops && radiusPx>32);},
        dispose(){shellMaterial.dispose();halo.material.dispose();rimHalo.material.dispose();for(const loop of loops){loop.geometry.dispose();loop.material.dispose();}}
      };
    }
    dispose(){this.map.dispose();this.surfaceMap.dispose();this.observedMap.dispose();this.glow.dispose();this.nearGlow.dispose();this.shellGeometry.dispose();}
  }
  StellarRenderer.color=color;
  root.PlanetaryStellarRenderer=StellarRenderer;
})(window);
