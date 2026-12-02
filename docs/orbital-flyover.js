/* A cinematic circular flyover, not a free-fall orbit with an invented GM.
   The UTC clock is 1x. Only craft travel is normalized to 270 wall seconds.
   Separate near/far passes preserve metre-sized craft beside planetary radii. */
(function(root){
  'use strict';
  const T=root.THREE,P=root.Physics,TAU=Math.PI*2,PERIOD=270;
  const fmt=(n,d=1)=>Number.isFinite(n)?new Intl.NumberFormat('es-AR',{maximumFractionDigits:d}).format(n):'Sin dato verificado';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const clockText=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
  function parameters(body){
    if(!(body?.radius>0))throw Error('No hay un radio verificado para este cuerpo.');
    const radius=body.radius,ringEdge=(body.ring?.[1]||0)*radius;
    const orbitRadius=Math.max(radius+Math.max(radius,.12),ringEdge>0?ringEdge+radius*.12:0),altitude=orbitRadius-radius;
    const mu=body.gmKm3s2||root.JPLGravitationalParameters?.[root.JPLEphemeris.id(body.id)]||(body.massKg>0?6.67430e-20*body.massKg:null);
    const physicalSpeed=mu>0?Math.sqrt(mu/orbitRadius):null;
    return {radiusKm:radius,altitudeKm:altitude,orbitRadiusKm:orbitRadius,ringClearanceKm:ringEdge>0?orbitRadius-ringEdge:null,periodSeconds:PERIOD,travelSpeedKmS:TAU*orbitRadius/PERIOD,muKm3S2:mu||null,physicalSpeedKmS:physicalSpeed,physicalPeriodSeconds:physicalSpeed?TAU*orbitRadius/physicalSpeed:null,gravityMs2:mu>0?mu/orbitRadius**2*1000:null};
  }
  class OrbitalFlyover{
    constructor({bodies,onOpen=()=>{},onClose=()=>{},available=true}){
      this.bodies=bodies;this.byId=new Map(bodies.map(b=>[b.id,b]));this.onOpen=onOpen;this.onClose=onClose;this.available=available;this.active=false;this.generation=0;
      this.dialog=document.createElement('dialog');this.dialog.id='orbital-flyover';this.dialog.setAttribute('aria-labelledby','flyover-title');
      this.dialog.innerHTML=`<div class="flyover-stage"></div>
        <header class="flyover-top"><div><p class="flyover-eyebrow">HORIZONTE · EXPERIENCIA ORBITAL</p><h2 id="flyover-title">Sobrevuelo orbital</h2></div><div class="flyover-top-actions"><span class="flyover-clock">Reloj 1×</span><button id="flyover-close" type="button">Volver al planetario <span aria-hidden="true">×</span></button></div></header>
        <section class="flyover-picker" aria-label="Destino de sobrevuelo"><label for="flyover-body">Cuerpo a sobrevolar</label><select id="flyover-body"></select><p id="flyover-data-note"></p></section>
        <details class="flyover-about"><summary>Sobre este recorrido</summary><p>La nave completa una vuelta en 4 min 30 s. Su velocidad de recorrido se ajusta al radio del cuerpo y a la altitud; el reloj avanza a velocidad normal. Esta duración es una adaptación visual, no el período de una órbita física en caída libre.</p><p id="flyover-physical"></p></details>
        <footer class="flyover-bottom"><div class="flyover-status"><span id="flyover-light" class="flyover-light">Lado diurno</span><strong id="flyover-destination">Tierra</strong><span id="flyover-texture-status" role="status"></span></div><div class="flyover-metrics"><div><span>Altitud</span><strong id="flyover-altitude"></strong></div><div><span>Velocidad adaptada</span><strong id="flyover-speed"></strong></div><div><span>Vuelta adaptada</span><strong>4:30 min</strong></div></div><div class="flyover-progress"><span id="flyover-elapsed">0:00 / 4:30</span><div role="progressbar" aria-label="Progreso de la vuelta" aria-valuemin="0" aria-valuemax="270" aria-valuenow="0"><i id="flyover-progress-fill"></i></div></div><p>Arrastrá para mirar alrededor de la nave · rueda para acercar la cámara <button id="flyover-reset" type="button">Restablecer vista</button></p></footer>`;
      document.getElementById('scene-card').append(this.dialog);
      this.$=id=>this.dialog.querySelector('#'+id);this.stage=this.dialog.querySelector('.flyover-stage');
      this.select=this.$('flyover-body');
      const planets=bodies.filter(b=>!b.parent&&b.id!=='sun');
      for(const [label,list] of [['Planetas y planetas enanos',planets],...planets.map(p=>['Lunas de '+p.name,bodies.filter(b=>b.parent===p.id)])]){
        if(!list.length)continue;const group=document.createElement('optgroup');group.label=label;
        for(const b of list){const o=document.createElement('option');o.value=b.id;o.disabled=!(b.radius>0);o.textContent=b.name+(o.disabled?' · radio no determinado':'');group.append(o);}this.select.append(group);
      }
      this.$('flyover-close').onclick=()=>this.close();this.$('flyover-reset').onclick=()=>this.resetView();
      this.select.onchange=()=>this.changeBody(this.select.value);
      this.dialog.addEventListener('cancel',e=>{e.preventDefault();this.close();});
      this.dialog.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();this.close();}if(e.target===this.canvas){if(e.key==='ArrowLeft')this.goalYaw-=.12;if(e.key==='ArrowRight')this.goalYaw+=.12;if(e.key==='ArrowUp')this.goalPitch=clamp(this.goalPitch+.1,-1.1,1.3);if(e.key==='ArrowDown')this.goalPitch=clamp(this.goalPitch-.1,-1.1,1.3);if(e.key==='+'||e.key==='=')this.zoom(.9);if(e.key==='-')this.zoom(1.1);}});
      this.resizeObserver=new ResizeObserver(()=>{if(this.active)this.resize();});this.resizeObserver.observe(this.stage);
      this.visibility=()=>{if(this.active){this.lastWall=null;this.pointer=null;}};document.addEventListener('visibilitychange',this.visibility);root.addEventListener('blur',this.visibility);
    }
    open(id='earth'){
      if(this.active)return;
      if(!this.available){alert('Sobrevuelo orbital requiere gráficos WebGL. El planetario sigue disponible en modo compatible.');return;}
      this.opener=document.activeElement;this.onOpen();this.active=true;
      try{this.initialize();this.dialog.showModal();document.body.classList.add('flyover-active');this.resize();this.changeBody(this.byId.get(id)?.radius>0&&id!=='sun'?id:'earth');this.canvas.focus({preventScroll:true});}
      catch(e){this.close();throw e;}
    }
    initialize(){
      this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
      this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.05;this.renderer.autoClear=false;
      this.canvas=this.renderer.domElement;this.canvas.dataset.renderer='flyover';this.canvas.tabIndex=0;this.canvas.setAttribute('aria-label','Cámara anclada a Horizonte. Arrastrá para mirar alrededor; la rueda cambia la distancia a la nave.');this.stage.append(this.canvas);
      this.scene=new T.Scene();this.scene.background=new T.Color(0x020408);this.shipScene=new T.Scene();
      this.camera=new T.PerspectiveCamera(50,1,.001,1500);this.shipCamera=new T.PerspectiveCamera(50,1,.08,250);
      this.ambient=new T.AmbientLight(0x9aabc8,.045);this.scene.add(this.ambient);
      this.sunLight=new T.PointLight(0xfff5e8,3.5,0,0);this.scene.add(this.sunLight);
      this.shipAmbient=new T.HemisphereLight(0x9fa9bd,0x6e5947,.33);this.shipScene.add(this.shipAmbient);
      this.shipLight=new T.DirectionalLight(0xfff3e0,3.3);this.shipScene.add(this.shipLight);
      this.craft=new root.HorizonteCraft();this.shipScene.add(this.craft.group);
      const points=[];let seed=4219;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
      for(let k=0;k<1100;k++){const z=random()*2-1,a=random()*TAU,r=Math.sqrt(1-z*z);points.push(500*r*Math.cos(a),500*z,500*r*Math.sin(a));}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));this.stars=new T.Points(g,new T.PointsMaterial({color:0x97a4bd,size:.9,sizeAttenuation:false,transparent:true,opacity:.48,depthWrite:false}));this.scene.add(this.stars);
      this.sunDisc=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshBasicMaterial({color:0xfff5d8}));this.scene.add(this.sunDisc);
      this.pool={loader:new T.TextureLoader(),active:0,queue:[]};this.textures=new Set();this.resetView();this.installInput();this.lastWall=null;
      this.motion=new root.ContinuousMotion();this.lighting=new root.PlanetarySolarLighting(this.bodies,this.motion);
    }
    installInput(){
      this.canvas.addEventListener('contextmenu',e=>e.preventDefault());
      this.canvas.addEventListener('pointerdown',e=>{if(e.button!==0||this.pointer)return;this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY};this.canvas.setPointerCapture(e.pointerId);});
      this.canvas.addEventListener('pointermove',e=>{if(this.pointer?.id!==e.pointerId)return;this.goalYaw-=(e.clientX-this.pointer.x)*.005;this.goalPitch=clamp(this.goalPitch+(e.clientY-this.pointer.y)*.005,-1.1,1.3);this.pointer.x=e.clientX;this.pointer.y=e.clientY;});
      for(const name of ['pointerup','pointercancel','lostpointercapture'])this.canvas.addEventListener(name,e=>{if(this.pointer?.id===e.pointerId)this.pointer=null;});
      this.canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom(Math.exp(clamp(e.deltaY*.001,-.4,.4)));},{passive:false});
    }
    zoom(factor){this.goalDistance=clamp(this.goalDistance*factor,22,65);}
    resetView(){this.yaw=this.goalYaw=1.22;this.pitch=this.goalPitch=.08;this.distance=this.goalDistance=38;}
    resize(){if(!this.renderer)return;const r=this.stage.getBoundingClientRect();this.width=Math.max(1,r.width);this.height=Math.max(1,r.height);this.renderer.setSize(this.width,this.height,false);for(const c of [this.camera,this.shipCamera]){c.aspect=this.width/this.height;c.updateProjectionMatrix();}}
    asset(file,max=4096){const v=root.TextureAssets?.[file]?.variants;if(!v)return file;const key=Object.keys(v).map(Number).sort((a,b)=>a-b).filter(n=>n<=Math.min(max,this.renderer.capabilities.maxTextureSize)).pop();return v[key]||v[Math.min(...Object.keys(v).map(Number))];}
    load(file,apply,normal=false){
      if(!file)return;this.pending++;
      this.pool.queue.push({generation:this.generation,path:this.asset(file,normal?2048:4096),apply,normal});this.pumpTextures(this.pool);
    }
    pumpTextures(pool){
      if(!this.active||pool!==this.pool)return;
      while(pool.active<2&&pool.queue.length){
        const job=pool.queue.shift();if(job.generation!==this.generation)continue;pool.active++;
        const finish=()=>{pool.active--;this.pumpTextures(pool);};
        const valid=()=>this.active&&pool===this.pool&&job.generation===this.generation;
        pool.loader.load('assets/'+job.path,tex=>{
          if(valid()){tex.colorSpace=job.normal?T.NoColorSpace:T.SRGBColorSpace;tex.anisotropy=Math.min(4,this.renderer.capabilities.getMaxAnisotropy());this.textures.add(tex);job.apply(tex);this.pending--;this.updateTextureStatus();}else tex.dispose();finish();
        },undefined,()=>{if(valid()){this.pending--;this.textureFailures.push(job.path);this.updateTextureStatus();}finish();});
      }
    }
    updateTextureStatus(){this.$('flyover-texture-status').textContent=this.pending?'Preparando texturas…':this.textureFailures.length?'Algunos mapas no están disponibles':'';}
    disposeBody(){if(this.bodyModel){this.scene.remove(this.bodyModel.group);const geometries=new Set(),materials=new Set();this.bodyModel.group.traverse(n=>{if(n.geometry)geometries.add(n.geometry);if(n.material)for(const m of Array.isArray(n.material)?n.material:[n.material])materials.add(m);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());this.bodyModel=null;}this.textures?.forEach(t=>t.dispose());this.textures?.clear();}
    changeBody(id){
      const body=this.byId.get(id);if(!(body?.radius>0)||body.id==='sun')return;
      this.generation++;this.pool.queue=[];this.disposeBody();this.body=body;this.parameters=parameters(body);this.select.value=id;this.elapsed=0;this.lastWall=null;this.lastHud=0;this.state=null;this.plane=null;this.pending=0;this.textureFailures=[];this.resetView();
      this.family=this.bodies.filter(b=>b.parent===(body.parent||body.id)&&b.major&&b.id!==body.id);
      this.ephemerisBodies=[body,...(body.parent?[this.byId.get(body.parent)]:[]),...this.family];
      const group=new T.Group(),axis=new T.Group();group.add(axis);this.scene.add(group);
      const material=new T.MeshStandardMaterial({color:body.color||0xb6b6af,roughness:.97});
      const geometry=new T.SphereGeometry(1,192,96),mesh=new T.Mesh(geometry,material);mesh.userData.id=id;axis.add(mesh);
      const m=this.bodyModel={body,group,axis,mesh,atmospheres:[]};
      if(id==='earth'){m.nightLights=new root.EarthNightLights(m);this.load(body.nightTexture||'earth-night-2016.jpg',t=>m.nightLights.setMap(t),true);}
      this.lighting.bind(mesh,body);
      this.load(body.texture,t=>{material.map=t;material.color.set(0xffffff);material.needsUpdate=true;});
      if(body.normal)this.load(body.normal,t=>{material.normalMap=t;material.normalMapType=id==='m301'?T.ObjectSpaceNormalMap:T.TangentSpaceNormalMap;material.normalScale.setScalar(id==='earth'?.26:.5);material.needsUpdate=true;},true);
      if(id==='earth'){
        const clouds=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.58,depthWrite:false,roughness:1}));clouds.scale.setScalar(1.009);clouds.visible=false;axis.add(clouds);m.atmospheres.push(clouds);this.lighting.bind(clouds,body);
        this.load(body.cloudTexture||'clouds.jpg',t=>{t.colorSpace=T.NoColorSpace;clouds.material.alphaMap=t;clouds.material.needsUpdate=true;clouds.visible=true;},true);
      }
      const profile=root.Visuals.atmospheres[id];
      if(profile){const atmosphere=new T.Mesh(geometry,new T.ShaderMaterial({transparent:true,side:T.FrontSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color(profile.color).convertLinearToSRGB()},density:{value:profile.density},surfaceGlow:{value:profile.surfaceGlow},sunDirectionView:{value:new T.Vector3(1,0,0)}},vertexShader:root.Visuals.atmosphereVertex,fragmentShader:root.Visuals.atmosphereFragment}));atmosphere.scale.setScalar(profile.scale);atmosphere.renderOrder=3;axis.add(atmosphere);m.atmospheres.push(atmosphere);this.lighting.bind(atmosphere,body);}
      if(body.ring){const ringGeo=new T.RingGeometry(body.ring[0],body.ring[1],256),p=ringGeo.attributes.position;for(let i=0;i<p.count;i++)ringGeo.attributes.uv.setXY(i,(Math.hypot(p.getX(i),p.getY(i))-body.ring[0])/(body.ring[1]-body.ring[0]),.5);const ring=new T.Mesh(ringGeo,new T.MeshStandardMaterial({color:id==='saturn'?0xd5c5a7:0x7d9098,side:T.DoubleSide,transparent:true,opacity:id==='saturn'?.85:.2,roughness:1,depthWrite:false}));ring.rotation.x=Math.PI/2;axis.add(ring);m.ring=ring;this.lighting.bind(ring,body);if(id==='saturn')this.load('saturn-ring.png',t=>{ring.material.map=t;ring.material.needsUpdate=true;});}
      const p=this.parameters;this.$('flyover-destination').textContent=body.name;this.$('flyover-altitude').textContent=fmt(p.altitudeKm,2)+' km';this.$('flyover-speed').textContent=fmt(p.travelSpeedKmS,2)+' km/s';
      this.$('flyover-data-note').textContent='Radio: '+fmt(body.radius,2)+' km'+(body.radiusEstimated?' · estimado por la fuente':'')+(body.ring?' · por fuera de los anillos':'');
      this.$('flyover-physical').textContent=p.physicalPeriodSeconds?'A esta altitud, la órbita física calculada duraría '+fmt(p.physicalPeriodSeconds/60,1)+' min, con una velocidad de '+fmt(p.physicalSpeedKmS,2)+' km/s y una gravedad de '+fmt(p.gravityMs2,3)+' m/s².':'La masa o la gravedad de este cuerpo no están determinadas en el catálogo: se muestra el recorrido adaptado sin inventar un período físico.';
      root.JPLEphemeris.prepare(this.currentTime||Date.now(),this.ephemerisBodies).catch(()=>{});
      this.updateTextureStatus();
    }
    physicalState(ms,wall){
      const body=this.body,parent=body.parent?this.byId.get(body.parent):body,base=this.motion.sample(parent,ms,wall,null,null);
      if(!base)return null;
      const parentPoint=new T.Vector3(...P.render(base)).multiplyScalar(P.AU),center=parentPoint.clone();
      if(body.parent){const rel=this.motion.sample(body,ms,wall,parent,null);if(rel)center.add(new T.Vector3(...P.render(rel)));}
      this.lighting.positions.clear();this.lighting.states.clear();this.lighting.positions.set('sun',new T.Vector3());this.lighting.positions.set(body.id,center);if(body.parent)this.lighting.positions.set(parent.id,parentPoint);
      // Keep real family eclipses even though other bodies are not displayed.
      for(const moon of this.family){const relative=this.motion.sample(moon,ms,wall,parent,null);if(relative)this.lighting.positions.set(moon.id,parentPoint.clone().add(new T.Vector3(...P.render(relative))));}
      return this.lighting.state(body);
    }
    frame(now,ms){
      if(!this.active||!this.bodyModel)return;
      this.currentTime=ms;const dt=this.lastWall===null?0:Math.max(0,(now-this.lastWall)/1000);this.lastWall=now;
      if(document.hidden)return;
      root.JPLEphemeris.update(ms,this.ephemerisBodies,1);
      this.elapsed+=dt;this.renderAt(this.elapsed,ms,now,dt);
    }
    renderAt(seconds,ms,now=performance.now(),dt=1/60){
      const body=this.body,m=this.bodyModel,p=this.parameters,solar=this.physicalState(ms,now);if(!solar)return;
      const basis=P.basis(body,ms,body.parent?P.relative(body,ms,this.byId.get(body.parent)):null);m.axis.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(...basis.map(v=>new T.Vector3(...v))));
      if(!this.plane){const x=solar.direction.clone(),pole=new T.Vector3(...basis[1]),y=pole.addScaledVector(x,-pole.dot(x));if(y.lengthSq()<1e-8)y.set(0,1,0).addScaledVector(x,-x.y);if(y.lengthSq()<1e-8)y.set(1,0,0).addScaledVector(x,-x.x);y.normalize();this.plane={x,y};}
      const phase=TAU*(seconds/PERIOD)-Math.PI/3,radial=this.plane.x.clone().multiplyScalar(Math.cos(phase)).addScaledVector(this.plane.y,Math.sin(phase)),tangent=this.plane.x.clone().multiplyScalar(-Math.sin(phase)).addScaledVector(this.plane.y,Math.cos(phase)),back=tangent.clone().negate(),right=new T.Vector3().crossVectors(radial,back).normalize(),attitude=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,radial,back));
      const smoothing=1-Math.exp(-Math.min(.2,Math.max(0,dt))*12);this.yaw+=(this.goalYaw-this.yaw)*smoothing;this.pitch+=(this.goalPitch-this.pitch)*smoothing;this.distance+=(this.goalDistance-this.distance)*smoothing;
      // Orbit the craft about the flight-plane normal. Analytic up stays
      // perpendicular to the view, so crossing a side view never flips roll.
      const sy=Math.sin(this.yaw),cy=Math.cos(this.yaw),sp=Math.sin(this.pitch),cp=Math.cos(this.pitch);
      const offset=new T.Vector3(-sp,cp*sy,cp*cy).multiplyScalar(this.distance).applyQuaternion(attitude),look=new T.Vector3(),viewUp=new T.Vector3(-cp,-sp*sy,-sp*cy).applyQuaternion(attitude);
      this.shipCamera.position.copy(offset);this.shipCamera.up.copy(viewUp);this.shipCamera.lookAt(look);this.shipCamera.updateMatrixWorld(true);this.craft.group.quaternion.copy(attitude);
      const shipPosition=radial.clone().multiplyScalar(p.orbitRadiusKm/p.radiusKm);this.camera.position.copy(shipPosition).addScaledVector(offset,1/(p.radiusKm*1000));this.camera.quaternion.copy(this.shipCamera.quaternion);this.camera.up.copy(viewUp);this.camera.updateMatrixWorld(true);
      this.scene.updateMatrixWorld(true);this.shipScene.updateMatrixWorld(true);
      const sun=solar.direction;this.sunLight.position.copy(sun).multiplyScalar(100);this.sunDisc.position.copy(sun).multiplyScalar(500);this.sunDisc.scale.setScalar(500*solar.sunRadius/solar.sun.length());
      m.group.traverse(node=>{if(node.isMesh&&node.userData.solarLighting){this.lighting.updateMesh(node,body,this.camera);if(node.material.uniforms?.sunDirectionView)node.material.uniforms.sunDirectionView.value.copy(sun).transformDirection(this.camera.matrixWorldInverse);}});
      m.nightLights?.update(new T.Vector3(),true,now);
      const point=radial.clone().multiplyScalar(p.orbitRadiusKm),occluders=[{position:new T.Vector3(),radius:p.radiusKm},...solar.occluders];
      const visibility=root.PlanetarySolarLighting.visibility(solar.sun,solar.sunRadius,occluders,point);
      this.shipLight.position.copy(sun).multiplyScalar(50);this.shipLight.intensity=3.3*visibility;this.shipAmbient.intensity=.1+.22*visibility;
      this.renderer.setRenderTarget(null);this.renderer.clear();this.renderer.render(this.scene,this.camera);this.renderer.clearDepth();this.renderer.render(this.shipScene,this.shipCamera);
      this.state={active:true,body:body.id,elapsedSeconds:seconds,loopSeconds:((seconds%PERIOD)+PERIOD)%PERIOD,parameters:p,phase,radial:radial.toArray(),shipPositionKm:point.toArray(),cameraPositionMeters:offset.toArray(),cameraQuaternion:this.camera.quaternion.toArray(),craftQuaternion:attitude.toArray(),surfaceSolarCosine:radial.dot(sun),craftSunVisibility:visibility,texturePending:this.pending,textureFailures:this.textureFailures.slice(),utc:ms,clockRate:1};
      if(!this.lastHud||now-this.lastHud>150){this.lastHud=now;const loop=this.state.loopSeconds;this.$('flyover-elapsed').textContent=clockText(loop)+' / 4:30';this.$('flyover-progress-fill').style.width=(loop/PERIOD*100)+'%';this.dialog.querySelector('[role="progressbar"]').setAttribute('aria-valuenow',String(Math.floor(loop)));const cosine=this.state.surfaceSolarCosine;this.$('flyover-light').textContent=Math.abs(cosine)<.16?'Cruzando el terminador':cosine>0?'Lado diurno':'Lado nocturno';this.$('flyover-light').dataset.night=String(cosine<0);}
    }
    getState(){return this.active?this.state||{active:true,body:this.body?.id}:{active:false};}
    close(){
      if(!this.active)return;this.active=false;this.generation++;this.pointer=null;this.dialog.close();document.body.classList.remove('flyover-active');
      if(this.pool)this.pool.queue=[];
      this.disposeBody();this.craft?.dispose();for(const obj of [this.stars,this.sunDisc]){obj?.geometry.dispose();obj?.material.dispose();}this.renderer?.dispose();this.renderer?.forceContextLoss();this.canvas?.remove();this.renderer=null;this.craft=null;this.scene=this.shipScene=null;this.motion=this.lighting=null;this.lastWall=null;this.state=null;this.onClose();this.opener?.focus?.({preventScroll:true});
    }
    static parameters=parameters;
  }
  root.OrbitalFlyover=OrbitalFlyover;
})(globalThis);
