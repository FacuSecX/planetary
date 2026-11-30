/* Cielo J2000 dentro del visor principal; controles y recursos independientes. */
(function(root){
  "use strict";
  const T=root.THREE,D=root.CelestialCatalog,$=id=>document.getElementById(id),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const number=x=>new Intl.NumberFormat("es-AR",{maximumFractionDigits:1}).format(x);
  const direction=(ra,dec)=>{const a=ra*Math.PI/180,d=dec*Math.PI/180;return new T.Vector3(...root.Physics.render(root.Physics.fromEq([Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d)]))).normalize();};
  class SkyView{
    constructor({onOpen=()=>{},onClose=()=>{},onMode=()=>{},solar=null}={}){
      this.onOpen=onOpen;this.onClose=onClose;this.onMode=onMode;this.solar=solar;this.active=false;this.mode=null;this.generation=0;this.loading=0;
      this.card=$("scene-card");this.viewport=$("viewport");this.host=$("sky-stage");this.labelHost=$("sky-labels");this.info=$("sky-info");this.infoHome=document.querySelector(".info-card");this.infoHome.append(this.info);
      this.coarse=matchMedia("(pointer:coarse)").matches;this.reduced=matchMedia("(prefers-reduced-motion:reduce)").matches;
      this.pointers=new Map();this.textures=new Map();this.queue=[];
      for(const [id,mode] of [["enable-constellations","constellations"],["enable-galaxies","galaxies"]])$(id).addEventListener("change",event=>event.target.checked?this.open(mode):this.mode===mode&&this.close());
      $("sky-browse").addEventListener("click",()=>this.showPicker($("sky-picker").hidden));
      $("sky-exit").addEventListener("click",()=>this.close());
      $("sky-target").addEventListener("change",()=>{this.focusTarget($("sky-target").value);this.showPicker(false);});
      this.info.addEventListener("toggle",()=>{if(this.info.open)this.showPicker(false);});
      this.resizeObserver=new ResizeObserver(()=>{if(!this.resizeQueued){this.resizeQueued=true;requestAnimationFrame(()=>{this.resizeQueued=false;this.resize();});}});this.resizeObserver.observe(this.host);
      root.addEventListener("resize",()=>this.resize());root.addEventListener("blur",()=>this.pointers.clear());
      document.addEventListener("visibilitychange",()=>{if(document.hidden)this.pointers.clear();});
    }
    open(mode){
      if(!["constellations","galaxies"].includes(mode))return;
      if(!this.active){
        this.onOpen();this.active=true;
        this.savedHeaders=[$("view-label").textContent,$("scale-label").textContent,$("gesture-hint").textContent];
        this.savedControls=[...document.querySelectorAll('.layers input,.flare-settings input,.milky-way-settings select,#aurora-settings select,#lunar-controls select,#region-filters input,#advanced-time input,#advanced-time select,#advanced-time button,.time-controls button,.time-controls select,#search-form input,#search-form button,#overview,#moon-system,#compare-sizes,#comparison-settings-open,#free-camera,#focus-flight,#flight-controls input,#flight-controls select,#flight-controls button')].map(element=>({element,disabled:element.disabled,checked:element.type==="checkbox"?element.checked:null}));
        this.card.classList.add("sky-view");document.querySelector(".workspace").classList.add("sky-view");this.host.hidden=false;this.info.hidden=false;
        $("focus-settings").hidden=true;$("focus-options").setAttribute("aria-expanded","false");$("focus-search").hidden=true;$("focus-search-toggle").setAttribute("aria-expanded","false");
        $("touch-flight").hidden=true;
        try{this.initialize(mode);}catch(error){this.close();$("sky-status").textContent="No se pudo abrir el cielo. Volvé a intentarlo.";return;}
      }
      this.changeMode(mode);this.canvas.focus({preventScroll:true});
      $("focus-settings").hidden=true;$("focus-options").setAttribute("aria-expanded","false");
      if(!this.card.classList.contains("focus-mode"))this.card.scrollIntoView({block:"start",behavior:this.reduced?"instant":"smooth"});
    }
    initialize(mode){
      this.width=this.height=1;this.yaw=this.goalYaw=0;this.pitch=this.goalPitch=0;this.fov=this.goalFov=55;this.lastFrame=-Infinity;
      this.integrated=mode==="constellations"&&!!this.solar;this.card.classList.toggle("sky-constellations",this.integrated);
      if(this.integrated){this.renderer=null;this.canvas=document.createElement("canvas");this.context=this.canvas.getContext("2d");}
      else try{
        if(new URLSearchParams(location.search).get("sky-renderer")==="canvas")throw Error("compatible");
        this.renderer=new T.WebGLRenderer({antialias:!this.coarse,alpha:false,powerPreference:this.coarse?"low-power":"high-performance"});
        this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.NoToneMapping;this.renderer.setClearColor(0x070910);this.canvas=this.renderer.domElement;
      }catch(_){this.renderer=null;this.canvas=document.createElement("canvas");this.context=this.canvas.getContext("2d");if(!this.context)throw Error("canvas-unavailable");}
      this.canvas.className="sky-canvas";this.canvas.tabIndex=0;this.canvas.setAttribute("aria-label","Cielo: arrastrá para mirar, usá la rueda o la pinza para acercarte. Tocá una estrella o galaxia para conocerla.");this.host.prepend(this.canvas);
      this.scene=this.integrated?new T.Group():new T.Scene();this.camera=this.integrated?this.solar.camera:new T.PerspectiveCamera(this.fov,1,.1,1000);this.nodes=[];this.groupLabels=[];
      if(this.integrated){this.solar.scene.add(this.scene);this.scene.visible=!this.solar.compatible;}
      else this.backdrop=new root.PlanetaryMilkyWay({scene:this.scene,camera:this.camera,renderer:this.renderer,mobile:this.coarse,standalone:true,gain:1.8,skyStyle:$("milky-way-style").value});
      this.installGestures();this.resize();
    }
    clearScene(){
      this.generation++;this.queue=[];
      for(const item of this.textures.values())item.texture.dispose();this.textures.clear();
      for(const node of this.nodes||[]){node.mesh?.material.dispose();node.mesh?.geometry.dispose();}
      this.starGeometry?.dispose();this.starMaterial?.dispose();this.lineGeometry?.dispose();this.lineMaterial?.dispose();
      this.starGeometry=this.starMaterial=this.lineGeometry=this.lineMaterial=null;
      this.scene?.clear();if(this.backdrop?.mesh)this.scene.add(this.backdrop.mesh);if(this.backdrop?.field)this.scene.add(this.backdrop.field);this.nodes=[];this.groupLabels=[];this.labelHost.replaceChildren();
    }
    changeMode(mode){
      if(this.integrated!==(mode==="constellations"&&!!this.solar)){this.destroyView();this.initialize(mode);}
      this.clearScene();this.mode=mode;this.selected=null;
      for(const item of this.savedControls){item.element.disabled=true;if(item.checked!==null)item.element.checked=mode==="constellations"?(item.element.id==="milky-way"?true:["moon-orbits","all-moons","atmospheres"].includes(item.element.id)?item.checked:false):false;}
      this.onMode(mode);
      $("enable-constellations").checked=mode==="constellations";$("enable-galaxies").checked=mode==="galaxies";
      $("view-label").textContent=mode==="constellations"?"CONSTELACIONES":"GALAXIAS";$("scale-label").textContent="CIELO · J2000";
      $("gesture-hint").textContent="Arrastrá para mirar · pinza o rueda para acercarte · tocá un objeto";
      $("sky-browse").textContent=mode==="constellations"?"Constelaciones":"Galaxias";
      $("sky-target-label").textContent=mode==="constellations"?"Elegir constelación":"Elegir galaxia";
      const options=mode==="constellations"?D.constellations:D.galaxies;
      $("sky-target").replaceChildren(...options.slice().sort((a,b)=>a.name.localeCompare(b.name,"es")).map(object=>{const option=document.createElement("option");option.value=object.id;option.textContent=object.name;return option;}));
      if(mode==="constellations")this.buildConstellations();else this.buildGalaxies();
      $("sky-status").textContent=mode==="constellations"?`${D.constellations.length} constelaciones · ${D.stars.length} estrellas de sus figuras`:`${D.galaxies.length} galaxias con fotografías astronómicas`;
      this.focusTarget(mode==="constellations"?"Sgr":"m31",true);this.showPicker(false);this.resize();
      this.info.open=innerWidth>900&&!this.card.classList.contains("focus-mode");
    }
    makeLabel(text,kind="star"){
      const element=document.createElement("span");element.className="sky-label sky-label-"+kind;element.textContent=text;element.hidden=true;this.labelHost.append(element);return element;
    }
    buildConstellations(){
      const positions=[],colors=[],sizes=[];
      this.nodes=D.stars.map(star=>{
        const position=direction(star.ra,star.dec).multiplyScalar(400),color=root.PlanetaryStellarRenderer.color(star),size=clamp(23*Math.pow(1.35,2-star.magnitude),12,64);
        positions.push(...position.toArray());colors.push(color.r,color.g,color.b);sizes.push(size);
        return {data:star,position,label:this.makeLabel(star.name),radiusPx:size*.3};
      });
      this.starGeometry=new T.BufferGeometry();this.starGeometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));this.starGeometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));this.starGeometry.setAttribute("pointSize",new T.Float32BufferAttribute(sizes,1));
      this.starMaterial=new T.ShaderMaterial({transparent:true,depthTest:this.integrated,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,vertexColors:true,uniforms:{pixelRatio:{value:this.pixelRatio||1}},
        vertexShader:`attribute float pointSize;uniform float pixelRatio;varying vec3 tint;void main(){tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=pointSize*pixelRatio;}`,
        fragmentShader:`varying vec3 tint;void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=length(p);if(r>1.)discard;float halo=exp(-r*r*5.)*.65;float core=exp(-r*r*100.);float rays=(exp(-abs(p.x)*55.)+exp(-abs(p.y)*55.))*exp(-r*5.)*.3;float alpha=clamp(halo+core+rays,0.,1.)*(1.-smoothstep(.72,1.,r));gl_FragColor=vec4(mix(tint,vec3(1.),core*.7),alpha);#include <colorspace_fragment>}`.replace(';#include',';\n#include')});
      this.scene.add(new T.Points(this.starGeometry,this.starMaterial));
      const byId=new Map(this.nodes.map(node=>[node.data.id,node])),vertices=[];
      for(const group of D.constellations){
        for(const path of group.paths)for(let i=1;i<path.length;i++)vertices.push(...byId.get(path[i-1]).position.toArray(),...byId.get(path[i]).position.toArray());
        this.groupLabels.push({data:group,position:direction(group.ra,group.dec).multiplyScalar(400),label:this.makeLabel(group.name,"constellation")});
      }
      this.lineGeometry=new T.BufferGeometry();this.lineGeometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));this.lineMaterial=new T.LineBasicMaterial({color:0x859bc9,transparent:true,opacity:.36,depthTest:this.integrated,depthWrite:false,toneMapped:false});this.scene.add(new T.LineSegments(this.lineGeometry,this.lineMaterial));
    }
    buildGalaxies(){
      this.nodes=D.galaxies.map(galaxy=>{
        const position=direction(galaxy.ra,galaxy.dec).multiplyScalar(400),angle=Math.max(.8,galaxy.angularArcmin[0]/60),width=2*400*Math.tan(angle*Math.PI/360);
        const material=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,depthTest:false,toneMapped:false,opacity:0,blending:T.AdditiveBlending,side:T.DoubleSide});
        // Project the light distribution onto the sky sphere, rather than a camera-facing rectangle.
        const center=position.clone().normalize(),east=new T.Vector3().crossVectors(direction(0,90),center).normalize(),north=new T.Vector3().crossVectors(center,east).normalize();
        const vertices=[],uvs=[],indices=[],columns=this.coarse?16:32,rows=this.coarse?12:24;
        for(let y=0;y<=rows;y++)for(let x=0;x<=columns;x++){
          const u=x/columns,v=y/rows,p=center.clone().addScaledVector(east,(u-.5)*width/400).addScaledVector(north,(v-.5)*width/galaxy.aspect/400).normalize().multiplyScalar(400);
          vertices.push(...p.toArray());uvs.push(u,v);
          if(x<columns&&y<rows){const i=y*(columns+1)+x;indices.push(i,i+1,i+columns+1,i+1,i+columns+2,i+columns+1);}
        }
        const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));geometry.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);
        const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=2;this.scene.add(mesh);
        return {data:galaxy,position,mesh,angle,label:this.makeLabel(galaxy.name,"galaxy"),requested:false};
      });
    }
    focusTarget(id,instant=false){
      const data=(this.mode==="constellations"?D.constellations:D.galaxies).find(object=>object.id===id);if(!data)return;
      this.targetId=id;$("sky-target").value=id;const vector=direction(data.ra,data.dec);this.goalYaw=Math.atan2(vector.x,-vector.z);this.goalPitch=Math.asin(vector.y);
      if(this.integrated){if(!instant)this.solar.focus(vector);this.showInfo(data,"constellation",false);return;}
      this.goalFov=this.mode==="constellations"?clamp(data.span,24,105):clamp(Math.max(.8,data.angularArcmin[0]/60)*2.8,2.4,15);
      if(instant||this.reduced){this.yaw=this.goalYaw;this.pitch=this.goalPitch;this.fov=this.goalFov;this.updateCamera();}
      this.showInfo(data,this.mode==="constellations"?"constellation":"galaxy",false);
    }
    showInfo(data,kind,expand=true){
      this.selected=kind==="star"?data.id:null;this.infoKind=kind;this.infoId=data.id;
      $("sky-info-name").textContent=data.name;$("sky-info-kind").textContent=kind==="star"?"ESTRELLA":kind==="galaxy"?data.type:"CONSTELACIÓN";
      let facts=[],notes="",sources=[];
      const groupName=id=>D.constellations.find(g=>g.id===id)?.name||id;
      if(kind==="star"){
        facts=[["Distancia a la Tierra",data.distanceLy?`≈ ${number(data.distanceLy)} años luz`:"No disponible en el catálogo"],["Masa",data.massSolar?`≈ ${typeof data.massSolar==="number"?number(data.massSolar):data.massSolar} masas solares`:"No disponible en el catálogo"],["Diámetro",data.radiusSolar?`≈ ${number(data.radiusSolar*2*695700)} km (${number(data.radiusSolar)} veces el diámetro solar)`:"No disponible en el catálogo"],[data.temperatureEstimated?"Temperatura estimada por color":"Temperatura efectiva",data.temperatureK?`≈ ${number(data.temperatureK)} K`:"No disponible en el catálogo"],["Tipo espectral",data.spectral||"No disponible"],["Magnitud aparente",number(data.magnitude)],["Constelación",data.constellations.map(groupName).join(" · ")]];
        notes=(data.note||"")+(data.temperatureEstimated?" Temperatura aproximada a partir del índice B−V; puede verse afectada por extinción y variabilidad.":"");
        sources=[...(data.sources||[]),"https://github.com/astronexus/HYG-Database",...(data.temperatureEstimated?["https://www.uv.es/ferbaro/papers/new.pdf"]:[])];
      }else if(kind==="galaxy"){
        facts=[["Distancia a la Tierra",`≈ ${number(data.distanceLy/1e6)} millones de años luz`],["Catálogo",data.catalogId],["Constelación",groupName(data.constellation)],["Extensión angular catalogada",`${number(data.angularArcmin[0])} × ${number(data.angularArcmin[1])} minutos de arco`],["Diámetro aproximado",`≈ ${number(2*data.distanceLy*Math.tan(data.angularArcmin[0]/60*Math.PI/360))} años luz`]];
        notes=data.note+" Créditos: "+data.credit;sources=[data.source,data.imagePage||data.source,"https://github.com/mattiaverga/OpenNGC"];
      }else{
        facts=[["Estrellas representadas",String(new Set(data.paths.flat()).size)],["Figura celeste",data.name]];notes="Las líneas son una guía convencional para reconocer la figura. Sus estrellas están a distancias diferentes y no están unidas físicamente. Tocá una estrella para ver sus datos.";sources=["https://www.iau.org/public/themes/constellations/","https://github.com/ofrohn/d3-celestial"];
      }
      $("sky-info-facts").replaceChildren(...facts.map(([key,value])=>{const row=document.createElement("div"),dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=key;dd.textContent=value;row.append(dt,dd);return row;}));
      $("sky-info-note").textContent=notes;$("sky-info-sources").replaceChildren(...[...new Set(sources)].map((url,i)=>{const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Fuente "+(i+1);return a;}));
      if(expand)this.info.open=true;
    }
    showPicker(open){$("sky-picker").hidden=!open;$("sky-browse").setAttribute("aria-expanded",String(open));if(open)this.info.open=false;}
    resize(){
      if(!this.active||!this.canvas)return;
      const floating=innerWidth<=900||this.card.classList.contains("focus-mode"),parent=floating?this.host:this.infoHome;
      if(this.info.parentElement!==parent){parent.append(this.info);if(floating)this.info.open=false;}this.info.classList.toggle("floating",floating);
      const rect=this.host.getBoundingClientRect();this.width=Math.max(1,rect.width);this.height=Math.max(1,rect.height);
      this.pixelRatio=Math.min(devicePixelRatio||1,this.coarse?1.25:1.5,Math.sqrt((this.coarse?850000:2200000)/(this.width*this.height)));
      if(this.renderer){this.renderer.setPixelRatio(this.pixelRatio);this.renderer.setSize(this.width,this.height,false);}else{this.canvas.width=Math.round(this.width);this.canvas.height=Math.round(this.height);}
      if(this.starMaterial)this.starMaterial.uniforms.pixelRatio.value=this.pixelRatio;this.updateCamera();
    }
    updateCamera(){if(!this.camera||this.integrated)return;this.camera.aspect=this.width/this.height;this.camera.fov=this.fov;this.camera.lookAt(new T.Vector3(Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),-Math.cos(this.yaw)*Math.cos(this.pitch)));this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);}
    zoom(factor){if(this.integrated)this.solar.zoom(factor);else if(this.active)this.goalFov=clamp(this.goalFov*factor,.65,110);}
    installGestures(){
      const canvas=this.canvas;canvas.style.touchAction="none";
      canvas.addEventListener("pointerdown",event=>{this.showPicker(false);canvas.focus({preventScroll:true});this.pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});if(this.pointers.size===1){this.travel=0;this.multi=false;}else this.multi=true;this.pinch=this.pinchDistance();try{canvas.setPointerCapture(event.pointerId);}catch(_){};});
      canvas.addEventListener("pointermove",event=>{const old=this.pointers.get(event.pointerId);if(!old)return;const dx=event.clientX-old.x,dy=event.clientY-old.y;this.travel+=Math.hypot(dx,dy);this.pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});if(this.pointers.size>1){const next=this.pinchDistance();if(this.pinch&&next)this.zoom(this.pinch/next);this.pinch=next;}else if(this.integrated){this.solar.rotate(dx,dy);}else{this.yaw=this.goalYaw-=dx*.004*this.fov/55;this.pitch=this.goalPitch=clamp(this.goalPitch+dy*.004*this.fov/55,-1.565,1.565);this.updateCamera();}});
      canvas.addEventListener("pointerup",event=>{if(!this.pointers.has(event.pointerId))return;if(!this.multi&&this.travel<8)this.pick(event.clientX,event.clientY);this.pointers.delete(event.pointerId);this.pinch=this.pinchDistance();});
      for(const type of ["pointercancel","lostpointercapture"])canvas.addEventListener(type,event=>{this.pointers.delete(event.pointerId);this.pinch=this.pinchDistance();});
      canvas.addEventListener("wheel",event=>{event.preventDefault();this.zoom(Math.exp(clamp(event.deltaY*.001,-.7,.7)));},{passive:false});canvas.addEventListener("contextmenu",event=>event.preventDefault());
      canvas.addEventListener("keydown",event=>{
        const key=event.key.toLowerCase(),dx={arrowleft:1,a:1,arrowright:-1,d:-1}[key],dy={arrowup:1,w:1,arrowdown:-1,s:-1}[key];
        if(dx||dy){event.preventDefault();event.stopPropagation();if(this.integrated){this.solar.rotate(-(dx||0)*20,-(dy||0)*20);return;}this.goalYaw+=(dx||0)*.08*this.fov/55;this.goalPitch=clamp(this.goalPitch+(dy||0)*.08*this.fov/55,-1.565,1.565);}
        else if(["+","=","-","home","escape"].includes(key)){event.preventDefault();event.stopPropagation();if(key==="escape")this.close();else if(key==="home")this.focusTarget(this.targetId);else this.zoom(key==="-"?1.25:.8);}
      });
    }
    pinchDistance(){const p=[...this.pointers.values()];return p.length<2?null:Math.max(1,Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y));}
    pick(clientX,clientY){
      const rect=this.canvas.getBoundingClientRect(),x=clientX-rect.left,y=clientY-rect.top,tolerance=this.coarse?22:13;
      const hits=this.nodes.filter(node=>node.screen?.visible).map(node=>{const s=node.screen;let gap=Math.max(0,Math.hypot(s.x-x,s.y-y)-(this.mode==="galaxies"?s.radius:3));if(!node.label.hidden){const b=node.label.getBoundingClientRect();gap=Math.min(gap,Math.hypot(Math.max(b.left-clientX,0,clientX-b.right),Math.max(b.top-clientY,0,clientY-b.bottom)));}return {node,gap};}).filter(hit=>hit.gap<=tolerance).sort((a,b)=>a.gap-b.gap);
      if(hits.length)this.showInfo(hits[0].node.data,this.mode==="galaxies"?"galaxy":"star");
    }
    project(position){const world=this.integrated?position.clone().applyMatrix4(this.scene.matrixWorld):position;const view=world.clone().applyMatrix4(this.camera.matrixWorldInverse),p=world.clone().project(this.camera),x=(p.x+1)*this.width/2,y=(1-p.y)*this.height/2;return {x,y,visible:view.z<0&&p.z>=-1&&p.z<=1&&Math.abs(p.x)<1.08&&Math.abs(p.y)<1.08&&!(this.integrated&&(this.occluders||[]).some(body=>Math.hypot(x-body.x,y-body.y)<body.r))};}
    requestTexture(node){
      if(node.requested||!this.active)return;node.requested=true;this.queue.push({node,generation:this.generation});this.pumpTextures();
    }
    pumpTextures(){
      while(this.active&&this.loading<2&&this.queue.length){const job=this.queue.shift();if(job.generation!==this.generation)continue;this.loading++;
        const file=`assets/sky/${job.node.data.image}-${this.coarse?768:1536}.webp?v=${job.node.data.imageVersion||"2.1"}`;
        new T.TextureLoader().load(file,texture=>{this.loading--;if(!this.active||job.generation!==this.generation){texture.dispose();this.pumpTextures();return;}texture.colorSpace=T.SRGBColorSpace;job.node.mesh.material.map=texture;job.node.mesh.material.opacity=1;job.node.mesh.material.needsUpdate=true;this.textures.set(job.node.data.id,{texture,node:job.node,last:performance.now()});this.pumpTextures();},undefined,()=>{this.loading--;job.node.failed=true;$("sky-status").textContent="Una fotografía no pudo cargarse. Sus datos siguen disponibles.";this.pumpTextures();});
      }
    }
    frame(now){
      if(!this.active||document.hidden)return;
      const dt=Number.isFinite(this.lastFrame)?clamp((now-this.lastFrame)/1000,0,.1):0,dy=Math.atan2(Math.sin(this.goalYaw-this.yaw),Math.cos(this.goalYaw-this.yaw));
      const moving=this.pointers.size||Math.abs(dy)+Math.abs(this.goalPitch-this.pitch)+Math.abs(this.goalFov-this.fov)>.0001;
      if(this.coarse&&!moving&&now-this.lastFrame<30)return;this.lastFrame=now;const k=this.reduced?1:1-Math.exp(-dt*13);
      if(this.integrated){this.yaw=this.goalYaw;this.pitch=this.goalPitch;this.fov=this.camera.fov;this.scene.position.copy(this.camera.position);this.scene.scale.setScalar(this.camera.far*.72/400);this.scene.updateMatrixWorld(true);this.occluders=this.solar.occluders();}
      else{this.yaw+=dy*k;this.pitch+=(this.goalPitch-this.pitch)*k;this.fov+=(this.goalFov-this.fov)*k;this.updateCamera();this.backdrop.update();}
      const visible=[];
      for(const node of this.nodes){node.screen=this.project(node.position);node.label.hidden=true;if(node.mesh)node.mesh.visible=node.screen.visible;
        if(node.screen.visible){node.screen.radius=this.mode==="galaxies"?this.height*Math.tan(node.angle*Math.PI/360)/Math.tan(this.fov*Math.PI/360):node.radiusPx;visible.push(node);}
      }
      const boxes=[],put=(node,width,offset=10)=>{const s=node.screen||this.project(node.position);if(!s.visible)return false;const left=clamp(s.x+offset,4,Math.max(4,this.width-width-4)),top=clamp(s.y+offset,4,this.height-25),box={left,top,width,height:22};if(boxes.some(b=>left<b.left+b.width+5&&left+width+5>b.left&&top<b.top+b.height+3&&top+22>b.top))return false;boxes.push(box);node.label.style.transform=`translate(${left}px,${top}px)`;node.label.hidden=false;return true;};
      if(this.mode==="constellations"){
        let count=0;for(const node of visible.slice().sort((a,b)=>Number(b.data.id===this.selected)-Number(a.data.id===this.selected)||a.data.magnitude-b.data.magnitude)){
          if(count>=(this.coarse?7:16))break;if(node.data.id!==this.selected&&node.data.magnitude>(this.fov<30?5:3.6))continue;
          if(put(node,clamp(node.data.name.length*7+8,45,150)))count++;
        }
        let groupCount=0;for(const group of this.groupLabels.slice().sort((a,b)=>Number(b.data.id===this.targetId)-Number(a.data.id===this.targetId))){group.label.hidden=true;if(groupCount>=(this.coarse?2:5))continue;if(put(group,clamp(group.data.name.length*8+15,70,170),-25))groupCount++;}
      }else{
        const limit=this.coarse?3:4,wanted=visible.slice().sort((a,b)=>Number(b.data.id===this.infoId)-Number(a.data.id===this.infoId)||b.screen.radius-a.screen.radius).slice(0,limit),ids=new Set(wanted.map(node=>node.data.id));
        for(const [id,item] of this.textures)if(!ids.has(id)&&this.textures.size>=limit){item.node.mesh.material.map=null;item.node.mesh.material.opacity=0;item.node.requested=false;item.node.mesh.material.needsUpdate=true;item.texture.dispose();this.textures.delete(id);}
        for(const node of wanted){const item=this.textures.get(node.data.id);if(item)item.last=now;else this.requestTexture(node);}
        for(const node of visible)put(node,clamp(node.data.name.length*7+10,80,190),Math.min(70,node.screen.radius*.65)+7);
      }
      if(this.integrated&&!this.solar.compatible)this.context.clearRect(0,0,this.width,this.height);
      else if(this.renderer)this.renderer.render(this.scene,this.camera);else this.paintCanvas(visible);
    }
    paintCanvas(visible){
      const ctx=this.context;if(this.integrated)ctx.clearRect(0,0,this.width,this.height);else{ctx.fillStyle="#070910";ctx.fillRect(0,0,this.width,this.height);this.backdrop.paint(ctx,this.camera,this.width,this.height);}
      if(this.mode==="constellations"){
        const lookup=new Map(this.nodes.map(node=>[node.data.id,node]));ctx.strokeStyle="#8199cc66";ctx.lineWidth=1;
        for(const group of D.constellations)for(const path of group.paths)for(let i=1;i<path.length;i++){const a=lookup.get(path[i-1]).screen,b=lookup.get(path[i]).screen;if(!a.visible||!b.visible)continue;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
        for(const node of visible){const s=node.screen,r=node.radiusPx*1.6,g=ctx.createRadialGradient(s.x,s.y,0,s.x,s.y,r);g.addColorStop(0,"#ffffff");g.addColorStop(.12,"#d7e6ffdd");g.addColorStop(.35,"#8cadf744");g.addColorStop(1,"#8cadf700");ctx.fillStyle=g;ctx.beginPath();ctx.arc(s.x,s.y,r,0,Math.PI*2);ctx.fill();}
      }else {ctx.save();ctx.globalCompositeOperation="lighter";for(const node of visible){const image=node.mesh.material.map?.image,s=node.screen,r=s.radius;if(image)ctx.drawImage(image,s.x-r,s.y-r/node.data.aspect,2*r,2*r/node.data.aspect);else{ctx.fillStyle="#97abd9";ctx.beginPath();ctx.arc(s.x,s.y,3,0,Math.PI*2);ctx.fill();}}ctx.restore();}
      if(this.integrated&&this.solar.compatible){ctx.save();ctx.globalCompositeOperation="destination-out";for(const p of this.solar.occluders()){ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}ctx.restore();}
    }
    destroyView(){this.clearScene();this.scene?.removeFromParent();this.backdrop?.dispose();this.backdrop=null;this.renderer?.dispose();this.renderer?.forceContextLoss();this.canvas?.remove();this.canvas=this.renderer=this.context=this.camera=this.scene=null;}
    close(){
      if(!this.active)return;this.active=false;this.pointers.clear();this.destroyView();
      this.host.hidden=true;this.info.hidden=true;this.infoHome.append(this.info);this.card.classList.remove("sky-view","sky-constellations");document.querySelector(".workspace").classList.remove("sky-view");
      for(const item of this.savedControls||[]){item.element.disabled=item.disabled;if(item.checked!==null)item.element.checked=item.checked;}
      [$("view-label").textContent,$("scale-label").textContent,$("gesture-hint").textContent]=this.savedHeaders;
      $("enable-constellations").checked=$("enable-galaxies").checked=false;this.mode=null;this.onMode(null);this.showPicker(false);this.onClose();
      $("sky-status").textContent="";
    }
    getState(){return {active:this.active,mode:this.mode,target:this.targetId,selected:this.infoId,infoKind:this.infoKind,renderer:this.renderer?"webgl":"canvas",integrated:this.integrated,background:this.integrated?this.solar.background():this.backdrop?.getState()||null,fov:this.fov,yaw:this.yaw,pitch:this.pitch,pixelRatio:this.pixelRatio,constellations:D.constellations.length,stars:D.stars.length,galaxies:D.galaxies.length,cachedTextures:this.textures.size,loading:this.loading,visible:(this.nodes||[]).filter(node=>node.screen?.visible).map(node=>({id:node.data.id,name:node.data.name,...node.screen,labelVisible:!node.label.hidden}))};}
  }
  root.PlanetarySkyView=SkyView;
})(window);
