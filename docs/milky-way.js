/* Cielo envolvente local: calidad limitada por dispositivo y restauración de capas. */
(function(root){
  "use strict";
  const T=root.THREE, SIZES=[1080,2048,4096,8192], TAU=Math.PI*2;
  class MilkyWay {
    constructor({scene,camera,renderer,stars=null,mobile=false,standalone=false,gain=2.3,skyStyle="natural"}){
      this.scene=scene;this.camera=camera;this.renderer=renderer;this.stars=stars;
      this.mobile=mobile;this.standalone=standalone;this.compatible=!renderer?.isWebGLRenderer;this.gain=gain;
      this.input=standalone?{checked:true}:document.getElementById("milky-way");this.quality=standalone?{value:"auto",options:[]}:document.getElementById("milky-way-quality");
      this.style=standalone?{value:skyStyle}:document.getElementById("milky-way-style");
      this.panel=standalone?{}:document.getElementById("milky-way-settings");this.status=standalone?{}:document.getElementById("milky-way-status");
      this.starOpacity=stars?.material.opacity||0;this.sourceWidth=0;this.loading=false;this.suspended=false;this.generation=0;
      const hardware=renderer?.capabilities?.maxTextureSize||2048;
      this.limit=mobile?Math.min(4096,hardware):this.compatible?2048:hardware;
      for(const option of this.quality.options)if(Number(option.value)>this.limit)option.disabled=true;
      if(!standalone){
        this.quality.options[0].textContent="Automático · "+(this.desiredSize()>=4096?"4K":this.desiredSize()>=2048?"2K":"HD");
        this.input.addEventListener("change",()=>this.sync());
        this.quality.addEventListener("change",()=>{this.failed=false;if(this.input.checked&&!this.suspended)this.load();});
        this.style.addEventListener("change",()=>{this.failed=false;if(this.input.checked&&!this.suspended)this.load();});
      }
      // A galactic panorama is oriented on the celestial sphere, independent of camera translation.
      const direction=(ra,dec)=>new T.Vector3(...root.Physics.render(root.Physics.fromEq([
        Math.cos(dec*Math.PI/180)*Math.cos(ra*Math.PI/180),Math.cos(dec*Math.PI/180)*Math.sin(ra*Math.PI/180),Math.sin(dec*Math.PI/180)]))).normalize();
      const gx=direction(266.405,-28.936),gz=direction(192.8595,27.1283),gy=new T.Vector3().crossVectors(gz,gx).normalize();
      gx.crossVectors(gy,gz).normalize();
      this.basis=new T.Matrix3().set(gx.x,gx.y,gx.z,gy.x,gy.y,gy.z,gz.x,gz.y,gz.z);
      if(this.compatible){if(renderer)renderer.backgroundPainter=(ctx,cam,w,h)=>this.paint(ctx,cam,w,h);}
      else {
        const material=new T.ShaderMaterial({
          uniforms:{skyMap:{value:null},galactic:{value:this.basis},skyGain:{value:gain},blueStyle:{value:0},blurRadius:{value:0}},
          // Keep the sky on the far plane even when close-up cameras use a tiny near plane.
          vertexShader:"varying vec3 ray;void main(){ray=position;vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip.xyww;}",
          fragmentShader:`uniform sampler2D skyMap;uniform mat3 galactic;uniform float skyGain,blueStyle,blurRadius;varying vec3 ray;
            void main(){vec3 g=normalize(galactic*normalize(ray));
              vec2 uv=vec2(.5-atan(g.y,g.x)/6.28318530718,.5+asin(clamp(g.z,-1.,1.))/3.14159265359);
              vec3 sampleColor=texture2D(skyMap,uv).rgb;
              if(blueStyle<.5&&blurRadius>0.){
                sampleColor=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)sampleColor+=texture2D(skyMap,uv+vec2(float(x),float(y))*blurRadius).rgb/9.;
              }
              vec3 light=mix((1.-exp(-sampleColor*skyGain))*.8,max(vec3(0.),sampleColor-vec3(.008))*1.15,blueStyle);
              vec3 c=clamp(vec3(.02745,.03529,.06275)+light,0.,1.);
              vec3 linear=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));
              gl_FragColor=vec4(linear,1.);
              #include <colorspace_fragment>
            }`,
          side:T.BackSide,depthTest:false,depthWrite:false,toneMapped:false
        });
        this.mesh=new T.Mesh(new T.SphereGeometry(1,64,32),material);
        this.mesh.visible=false;this.mesh.renderOrder=-1000;this.mesh.frustumCulled=false;scene.add(this.mesh);
      }
      this.fieldDirections=[];this.fieldBuilt=false;
      this.sync();
    }
    autoSize(){return this.mobile?4096:this.compatible?2048:navigator.deviceMemory&&navigator.deviceMemory<=4?2048:4096;}
    desiredSize(){const wanted=this.quality.value==="auto"?this.autoSize():Number(this.quality.value);return SIZES.filter(size=>size<=Math.min(wanted,this.limit)).pop()||1080;}
    sync(){
      this.panel.hidden=!this.input.checked;
      if(this.suspended)return;
      if(!this.input.checked){this.release();this.failed=false;this.status.textContent="";}
      else if((!this.texture||this.loadedStyle!==this.style.value)&&!this.loading&&!this.failed)this.load();
      this.visibility();
    }
    release(){
      this.generation++;this.controller?.abort();this.controller=null;this.loading=false;
      this.texture?.dispose();if(this.texture)this.texture.image=null;this.texture=null;this.image=null;this.pixels=null;this.pixelLevels=null;this.raster=null;this.rasterKey=null;this.sourceWidth=0;
      if(this.mesh)this.mesh.material.uniforms.skyMap.value=null;
    }
    async load(){
      this.release();this.failed=false;this.loading=true;this.status.textContent="Cargando Vía Láctea…";
      this.visibility();const generation=this.generation,controller=new AbortController();this.controller=controller;
      const desired=this.desiredSize(),choices=SIZES.filter(size=>size<=desired).reverse();
      const style=this.style.value;if(this.mesh)this.mesh.material.uniforms.blueStyle.value=style==="blue"?1:0;
      for(const size of choices){
        let url;
        try{
          const response=await fetch(new URL("assets/milky-way/"+(style==="blue"?"milky-way-":"galactic-sky-")+size+".webp",document.baseURI),{signal:controller.signal});
          if(!response.ok)throw Error("Cielo no disponible");
          const blob=await response.blob();url=URL.createObjectURL(blob);
          const image=new Image();image.src=url;await image.decode();
          if(generation!==this.generation)return;
          if(image.naturalWidth!==size||image.naturalHeight!==size/2)throw Error("Tamaño de cielo inválido");
          this.image=image;this.sourceWidth=size;this.loadedStyle=style;
          const texture=new T.Texture(image);texture.colorSpace=T.NoColorSpace;texture.wrapS=T.RepeatWrapping;texture.wrapT=T.ClampToEdgeWrapping;texture.needsUpdate=true;
          this.texture=texture;
          if(style!=="blue"&&!this.fieldBuilt){this.buildStars();this.fieldBuilt=true;}
          if(this.mesh)this.mesh.material.uniforms.skyMap.value=texture;
          else {
            const canvas=document.createElement("canvas");canvas.width=size;canvas.height=size/2;
            const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,0,0);
            this.pixels=ctx.getImageData(0,0,size,size/2).data;
            this.pixelLevels=[{width:size,pixels:this.pixels}];
            for(const reduced of [Math.round(size/4),Math.round(size/16)]){canvas.width=reduced;canvas.height=Math.ceil(reduced/2);ctx.drawImage(image,0,0,canvas.width,canvas.height);this.pixelLevels.push({width:reduced,pixels:ctx.getImageData(0,0,canvas.width,canvas.height).data});}
          }
          this.loading=false;this.controller=null;
          this.status.textContent=(size===1080?"HD":size===2048?"2K":size===4096?"4K":"8K")+" · cielo envolvente"+(size<desired?" · calidad de respaldo":"");
          this.visibility();return;
        }catch(error){if(generation!==this.generation||error.name==="AbortError")return;}
        finally{if(url)URL.revokeObjectURL(url);}
      }
      if(generation===this.generation){this.loading=false;this.controller=null;this.failed=true;this.status.textContent="No se pudo cargar el cielo. Desactivá y volvé a activar para reintentar.";this.visibility();}
    }
    visibility(){
      const visible=this.input.checked&&!this.suspended&&!!this.texture;
      if(this.mesh)this.mesh.visible=visible;
      this.visible=visible;if(this.stars)this.stars.material.opacity=visible?this.starOpacity*.12:this.starOpacity;
      if(this.field)this.field.visible=visible&&this.loadedStyle!=="blue";
    }
    update({suspended=false}={}){
      if(this.suspended!==suspended){this.suspended=suspended;this.sync();this.visibility();}
      if(this.mesh&&this.visible){this.mesh.position.copy(this.camera.position);this.mesh.scale.setScalar(this.camera.far*.65);this.mesh.updateMatrixWorld(true);}
      if(this.mesh)this.mesh.material.uniforms.blurRadius.value=Math.max(0,1-this.camera.fov/18)*.006;
      if(this.field&&this.field.visible){this.field.position.copy(this.camera.position);this.field.scale.setScalar(this.camera.far*.6);this.field.material.uniforms.pixelRatio.value=this.renderer.getPixelRatio();this.field.updateMatrixWorld(true);}
    }
    buildStars(){
      const data=root.CelestialStarField?.stars||[],limit=Math.min(data.length/4,this.mobile?14000:40000);this.fieldDirections=[];
      const points=[],colors=[],sizes=[];
      for(let i=0;i<limit;i++){
        const at=i*4,ra=data[at]*Math.PI/180,dec=data[at+1]*Math.PI/180,mag=data[at+2],bv=data[at+3];
        const position=new T.Vector3(...root.Physics.render(root.Physics.fromEq([Math.cos(dec)*Math.cos(ra),Math.cos(dec)*Math.sin(ra),Math.sin(dec)])));
        const temperature=4600*(1/(.92*bv+1.7)+1/(.92*bv+.62)),color=root.PlanetaryStellarRenderer.color({temperatureK:Math.max(2500,Math.min(40000,temperature))});
        const size=Math.max(1.2,Math.min(5.5,5.2-mag*.4));points.push(...position.toArray());colors.push(color.r,color.g,color.b);sizes.push(size);
        if(this.compatible&&i<(this.mobile?6000:10000))this.fieldDirections.push({position,size});
      }
      if(this.compatible)return;
      const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(points,3));geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));geometry.setAttribute("pointSize",new T.Float32BufferAttribute(sizes,1));
      const material=new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending,toneMapped:false,uniforms:{pixelRatio:{value:1}},
        vertexShader:`attribute float pointSize;uniform float pixelRatio;varying vec3 tint;void main(){tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=pointSize*pixelRatio;}`,
        fragmentShader:`varying vec3 tint;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float alpha=exp(-r*r*7.)*.8*(1.-smoothstep(.7,1.,r));gl_FragColor=vec4(tint,alpha);\n#include <colorspace_fragment>}`});
      this.field=new T.Points(geometry,material);this.field.visible=false;this.field.frustumCulled=false;this.field.renderOrder=1;this.scene.add(this.field);
    }
    paint(ctx,camera,width,height){
      if(!this.visible||!this.pixels)return;
      const key=[...camera.quaternion.toArray().map(n=>n.toFixed(4)),camera.fov,camera.aspect,width,height,this.sourceWidth].join(",");
      if(this.rasterKey!==key){
        const w=Math.max(1,Math.floor(Math.min(320,width,Math.sqrt(65000*width/height)))),h=Math.max(1,Math.round(w*height/width));
        const canvas=this.raster||document.createElement("canvas");canvas.width=w;canvas.height=h;
        const level=this.pixelLevels[this.loadedStyle==="blue"?0:camera.fov<10?2:camera.fov<25?1:0];
        const output=canvas.getContext("2d"),data=output.createImageData(w,h),pixels=level.pixels,sw=level.width,sh=Math.ceil(sw/2);
        const rotation=camera.matrixWorld.elements,b=this.basis.elements,tan=Math.tan(camera.fov*Math.PI/360),base=[7,9,16];
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const rx=((x+.5)/w*2-1)*tan*camera.aspect,ry=(1-(y+.5)/h*2)*tan;
          const wx=rotation[0]*rx+rotation[4]*ry-rotation[8],wy=rotation[1]*rx+rotation[5]*ry-rotation[9],wz=rotation[2]*rx+rotation[6]*ry-rotation[10];
          const gx=b[0]*wx+b[3]*wy+b[6]*wz,gy=b[1]*wx+b[4]*wy+b[7]*wz,gz=b[2]*wx+b[5]*wy+b[8]*wz;
          const u=((.5-Math.atan2(gy,gx)/TAU)%1+1)%1,v=.5-Math.asin(Math.max(-1,Math.min(1,gz/Math.hypot(gx,gy,gz))))/Math.PI;
          const sx=u*sw,sy=Math.min(sh-1,Math.max(0,v*sh)),ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
          const a=(iy*sw+ix)*4,c=(Math.min(sh-1,iy+1)*sw+ix)*4,ar=(iy*sw+(ix+1)%sw)*4,cr=(Math.min(sh-1,iy+1)*sw+(ix+1)%sw)*4,at=(y*w+x)*4;
          for(let k=0;k<3;k++){const value=((pixels[a+k]*(1-fx)+pixels[ar+k]*fx)*(1-fy)+(pixels[c+k]*(1-fx)+pixels[cr+k]*fx)*fy)/255;data.data[at+k]=Math.min(255,base[k]+(this.loadedStyle==="blue"?Math.max(0,value-.008)*293.25:(1-Math.exp(-value*this.gain))*204));}
          data.data[at+3]=255;
        }
        output.putImageData(data,0,0);this.raster=canvas;this.rasterKey=key;
      }
      ctx.drawImage(this.raster,0,0,width,height);
      if(this.loadedStyle!=="blue"){
        const rotation=camera.matrixWorldInverse.elements,tan=Math.tan(camera.fov*Math.PI/360),scale=height/(2*tan);
        ctx.fillStyle="#d7dced";
        for(const {position:p,size} of this.fieldDirections){
          const x=rotation[0]*p.x+rotation[4]*p.y+rotation[8]*p.z,y=rotation[1]*p.x+rotation[5]*p.y+rotation[9]*p.z,z=rotation[2]*p.x+rotation[6]*p.y+rotation[10]*p.z;
          if(z>=0)continue;const sx=width/2-x/z*scale,sy=height/2+y/z*scale;
          if(sx>=0&&sx<=width&&sy>=0&&sy<=height){ctx.globalAlpha=.55;ctx.fillRect(sx,sy,Math.max(.7,size*.35),Math.max(.7,size*.35));}
        }ctx.globalAlpha=1;
      }
    }
    getState(){return {enabled:this.input.checked,suspended:this.suspended,visible:this.visible,loading:this.loading,sourceWidth:this.sourceWidth,quality:this.quality.value,style:this.style.value,fieldStars:this.field?.geometry.attributes.position.count||this.fieldDirections.length,limit:this.limit,cachedTextures:this.texture?1:0};}
    dispose(){this.release();this.mesh?.removeFromParent();this.mesh?.geometry.dispose();this.mesh?.material.dispose();this.field?.removeFromParent();this.field?.geometry.dispose();this.field?.material.dispose();if(this.compatible&&this.renderer)this.renderer.backgroundPainter=null;}
  }
  root.PlanetaryMilkyWay=MilkyWay;
})(globalThis);
