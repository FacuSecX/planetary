/* Touch-only flight layout. The desktop class and its controls are left intact. */
(function(root){
  'use strict';
  if(!matchMedia('(pointer:coarse)').matches)return;
  document.body.classList.add('orbital-mobile');
  const viewport=document.querySelector('meta[name="viewport"]');
  if(viewport&&!viewport.content.includes('viewport-fit'))viewport.content+=',viewport-fit=cover';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=n=>Math.atan2(Math.sin(n),Math.cos(n));
  const levels={eco:1080,medium:2048,standard:4096,high:8192};
  const storageKey='planetary-mobile-quality-v2';
  let level='standard';
  try{
    const saved=localStorage.getItem(storageKey),legacy=localStorage.getItem('planetary-mobile-quality');
    if(Object.hasOwn(levels,saved))level=saved;
    else if(['eco','medium','standard'].includes(legacy))level=legacy;
    // Migrate the previous automatic 8K profile to 4K once. Later 8K is opt-in.
    localStorage.setItem(storageKey,level);
  }catch(_){}
  const quality=root.MobilePlanetQuality={
    get level(){return level;},
    get limit(){return levels[level];},
    get pixelRatio(){return Math.min(devicePixelRatio||1,level==='high'?2:1.5);},
    set(value){if(!Object.hasOwn(levels,value)||value===level)return;level=value;try{localStorage.setItem(storageKey,value);}catch(_){}root.dispatchEvent(new Event('mobileplanetqualitychange'));},
    options:'<option value="high">Máxima · hasta 8K</option><option value="standard">Alta · hasta 4K</option><option value="medium">Media · hasta 2K</option><option value="eco">Ligera · 1K</option>',
    plan(request,{body,maxTextureSize=8192,nativeMax=null}){
      const lunar=body==='m301',wanted=request==='preview'?1024:levels[request]||levels[level],file=root.SurfaceMaps?.[body]?.texture||root.Data?.bodies.find(b=>b.id===body)?.texture;
      const variants=root.TextureAssets?.[file]?.variants,source=nativeMax||(variants?Math.max(...Object.keys(variants).map(Number)):8192);
      const cap=Math.min(wanted,maxTextureSize,source,8192),size=(lunar?[512,1024,2048,4096,8192]:[512,1024,1080,2048,4096,5926,8192]).filter(n=>n<=cap).pop()||512;
      const normalSize=Math.min(size,lunar?8192:4096);
      return {size,normalSize,segments:size>=4096?192:96,ppd:size>=4096?4:1,textureBytes:Math.ceil((size*size+normalSize*normalSize)*8/3)};
    }
  };
  const Base=root.OrbitalFlyover;
  root.OrbitalFlyover=class MobileOrbitalFlyover extends Base{
    constructor(options){
      super(options);
      this.touches=new Map();
      const focusPanel=document.getElementById('focus-settings'),entries=document.createElement('div'),common=document.getElementById('focus-flyover'),iss=document.createElement('button');
      entries.className='mobile-flight-entries';iss.type='button';iss.id='focus-mobile-iss';iss.textContent='Ver la ISS espacial';common.textContent='Sobrevuelo orbital';entries.append(common,iss);focusPanel.prepend(entries);
      const closeFocusPanel=()=>{focusPanel.hidden=true;document.getElementById('focus-options').setAttribute('aria-expanded','false');};
      common.addEventListener('click',closeFocusPanel);iss.onclick=()=>{closeFocusPanel();this.openISS();};
      const title=this.$('flyover-title').parentElement,actions=this.dialog.querySelector('.flyover-top-actions'),footer=this.dialog.querySelector('.flyover-bottom');
      title.append(this.dialog.querySelector('.flyover-clock'));
      const controls=document.createElement('button');controls.id='flyover-mobile-controls';controls.type='button';controls.textContent='☷';controls.setAttribute('aria-label','Controles de vuelo');controls.setAttribute('aria-expanded','false');controls.setAttribute('aria-controls','flyover-mobile-panel');
      actions.prepend(controls);
      const close=this.$('flyover-close');close.innerHTML='<span aria-hidden="true">×</span>';close.setAttribute('aria-label','Volver al planetario');
      this.$('flyover-fullscreen').hidden=!document.fullscreenEnabled||!this.dialog.parentElement.requestFullscreen;
      const panel=document.createElement('section');panel.id='flyover-mobile-panel';panel.hidden=true;panel.setAttribute('aria-label','Controles de vuelo');
      panel.innerHTML='<div class="flyover-mobile-panel-title"><strong>Controles de vuelo</strong><button type="button" aria-label="Cerrar controles">×</button></div><div class="flyover-mobile-fields"></div><div class="flyover-mobile-camera" aria-label="Cámara"><button type="button" data-zoom="1.16" aria-label="Alejar cámara">−</button><button type="button" data-zoom="0.86" aria-label="Acercar cámara">+</button><button type="button" data-roll="KeyQ" aria-label="Inclinar cámara a la izquierda">↶</button><button type="button" data-roll="KeyE" aria-label="Inclinar cámara a la derecha">↷</button></div><p class="flyover-mobile-help">Un dedo para mirar · dos dedos para acercar e inclinar.</p><div class="flyover-mobile-utilities"></div>';
      this.dialog.append(panel);this.mobilePanel=panel;
      panel.querySelector('.flyover-mobile-fields').append(this.dialog.querySelector('.flyover-picker'),this.$('flyover-route-control'),this.dialog.querySelector('.flyover-rate-label'));
      const qualityLabel=document.createElement('label');qualityLabel.className='flyover-mobile-quality';qualityLabel.htmlFor='flyover-mobile-quality';qualityLabel.innerHTML='Calidad en móviles<select id="flyover-mobile-quality">'+quality.options+'</select><small>Se aplica al planetario y a los vuelos. Según el mapa y el dispositivo.</small>';
      panel.querySelector('.flyover-mobile-fields').append(this.$('flyover-ground-track'),this.$('flyover-ground-options'),qualityLabel);this.$('flyover-mobile-quality').value=quality.level;this.$('flyover-ground-track').removeAttribute('aria-haspopup');this.$('flyover-ground-options').setAttribute('role','group');
      this.$('flyover-mobile-quality').onchange=e=>quality.set(e.target.value);
      root.addEventListener('mobileplanetqualitychange',()=>{this.$('flyover-mobile-quality').value=quality.level;if(this.active){this.renderer.setPixelRatio(quality.pixelRatio);this.resize();this.generation++;this.pool.queue=[];this.pending=0;this.textureFailures=[];for(const job of this.mobileTextureJobs)this.queueMobileTexture(job);this.updateTextureStatus();}});
      const utilities=panel.querySelector('.flyover-mobile-utilities');
      utilities.append(this.$('flyover-reset'),this.$('flyover-iss-toggle'),this.dialog.querySelector('.flyover-hints'),this.$('flyover-texture-status'),this.$('flyover-music-toggle'),this.$('flyover-music-panel'));
      footer.querySelector(':scope > p').remove();
      controls.onclick=()=>this.showControls(panel.hidden);
      panel.querySelector('.flyover-mobile-panel-title button').onclick=()=>this.showControls(false,true);
      this.canvasDown=()=>this.showControls(false);
      this.dialog.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopImmediatePropagation();this.showControls(false,true);}},{capture:true});
      for(const button of panel.querySelectorAll('[data-zoom]'))button.onclick=()=>this.zoom(Number(button.dataset.zoom));
      for(const button of panel.querySelectorAll('[data-roll]')){
        button.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();button.setPointerCapture(e.pointerId);this.rollKey({code:button.dataset.roll,target:button,preventDefault(){}});});
        for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>this.rollHeld.delete(button.dataset.roll));
        button.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();this.rollKey({code:button.dataset.roll,target:button,preventDefault(){}});}});
        button.addEventListener('keyup',()=>this.rollHeld.delete(button.dataset.roll));
        button.addEventListener('blur',()=>this.rollHeld.delete(button.dataset.roll));
      }
      this.mobileResize=new ResizeObserver(()=>this.placeControls());this.mobileResize.observe(footer);
      root.addEventListener('resize',()=>{this.clearTouches();this.placeControls();});
      root.addEventListener('blur',()=>this.clearTouches());
      document.addEventListener('visibilitychange',()=>{if(document.hidden)this.clearTouches();});
    }
    showControls(open,focus=false){
      if(!this.mobilePanel)return;
      this.mobilePanel.hidden=!open;this.$('flyover-mobile-controls').setAttribute('aria-expanded',String(open));
      if(!open){this.showMusic(false);this.rollHeld.clear();}
      if(open)this.placeControls();
      if(focus)this.$('flyover-mobile-controls').focus({preventScroll:true});
    }
    renderISSRegion(geographic){
      const field=this.$('flyover-region'),label=geographic.kind==='land'?geographic.country+(geographic.detail?' · '+geographic.detail:''):(geographic.name||geographic.label);
      field.setAttribute('aria-label',geographic.label);
      if(field.dataset.mobileLocation!==label||!field.firstElementChild?.classList.contains('flyover-mobile-location')){
        field.dataset.mobileLocation=label;const text=document.createElement('span');text.className='flyover-mobile-location';text.textContent=label;field.replaceChildren(text);
      }
      this.fitLocalityText();
    }
    fitLocalityText(){
      const field=this.$('flyover-region'),text=field.firstElementChild;if(!text?.classList.contains('flyover-mobile-location'))return;
      const overflow=Math.max(0,Math.ceil(text.scrollWidth-field.clientWidth));
      text.style.setProperty('--locality-shift',(-overflow)+'px');text.style.setProperty('--locality-duration',Math.max(8,4+overflow/22)+'s');text.classList.toggle('locality-overflow',overflow>1);
    }
    placeControls(){
      if(!this.active)return;
      const footer=this.dialog.querySelector('.flyover-bottom').getBoundingClientRect();
      this.dialog.style.setProperty('--flight-hud-height',footer.height+'px');this.fitLocalityText();
      this.dialog.style.setProperty('--flight-panel-max',Math.max(120,footer.top-this.dialog.getBoundingClientRect().top-78)+'px');
    }
    initialize(){
      super.initialize();
      this.mobileISSLoading=false;this.mobileLastISSFrame=null;
      this.mobileTextureJobs=[];this.renderer.setPixelRatio(quality.pixelRatio);
      if(this.vehicle==='iss')this.shipLight.shadow.mapSize.set(1024,1024);
    }
    async prepareISS(){
      const pool=this.pool;this.mobileISSLoading=true;
      await super.prepareISS();
      if(!this.active||this.pool!==pool||!this.issReady)return;
      this.$('flyover-iss-loading').hidden=this.pending===0;
      if(this.pending)this.$('flyover-iss-message').textContent='Preparando la Tierra…';
      this.pumpTextures(pool);
    }
    pumpTextures(pool){
      if(this.vehicle==='iss'&&!this.craft?.group.userData.modelReady)return;
      super.pumpTextures(pool);
    }
    updateTextureStatus(){
      super.updateTextureStatus();
      if(this.mobileISSLoading&&this.issReady){this.$('flyover-iss-loading').hidden=this.pending===0;if(!this.pending)this.mobileISSLoading=false;}
    }
    frame(now,simulatedTime){
      if(this.vehicle==='iss'){
        if(this.mobileLastISSFrame!==null&&now-this.mobileLastISSFrame<1000/30-.5)return;
        this.mobileLastISSFrame=now;
      }
      super.frame(now,simulatedTime);
    }
    asset(file,max=8192){
      const cap=Math.min(max,quality.limit,this.renderer.capabilities.maxTextureSize,8192),lunar=root.SurfaceMaps?.m301,channel=file===lunar?.texture?'color':file===lunar?.normal?'normal':null;
      if(channel){const lod=lunar.lod.filter(item=>item.size<=cap).at(-1)||lunar.lod[0];return lod[channel];}
      return super.asset(file,cap);
    }
    load(file,apply,normal=false,max=4096){
      if(!file)return;const job={file,apply,normal,max,texture:null};this.mobileTextureJobs.push(job);this.queueMobileTexture(job);
    }
    queueMobileTexture(job){
      const limit=job.max<=1024?job.max:quality.limit;
      this.pending++;this.pool.queue.push({generation:this.generation,path:this.asset(job.file,limit),normal:job.normal,highDetail:true,apply:tex=>{const old=job.texture;job.texture=tex;job.apply(tex);if(old){this.textures.delete(old);old.dispose();}}});this.pumpTextures(this.pool);
    }
    resetView(resetRoll=true){
      super.resetView(resetRoll);
      const fit=Math.max(1,.7/(innerWidth/innerHeight));
      this.mobileFit=fit;this.zoom(fit);this.distance=this.goalDistance;
    }
    resize(){
      super.resize();if(!this.renderer)return;
      const fit=Math.max(1,.7/(this.width/this.height));
      if(this.mobileFit&&Math.abs(fit-this.mobileFit)>.001)this.zoom(fit/this.mobileFit);
      this.mobileFit=fit;this.placeControls();
    }
    changeBody(id){
      if(this.byId.get(id)?.radius>0&&(this.vehicle!=='iss'||id==='earth'))this.mobileTextureJobs=[];
      super.changeBody(id);
      this.canvas?.setAttribute('aria-label','Cámara anclada a '+(this.vehicle==='iss'?'la ISS':'Horizonte')+'. Un dedo para mirar; dos dedos para acercar e inclinar.');
      this.clearTouches();this.placeControls();
    }
    installInput(){
      this.touches=new Map();this.gesture=null;
      const canvas=this.canvas;
      canvas.addEventListener('contextmenu',e=>e.preventDefault());
      canvas.addEventListener('pointerdown',e=>{
        if(e.button!==0)return;
        this.canvasDown();canvas.setPointerCapture(e.pointerId);this.touches.set(e.pointerId,{x:e.clientX,y:e.clientY});this.gesture=this.readGesture();
      });
      canvas.addEventListener('pointermove',e=>{
        if(!this.touches.has(e.pointerId))return;
        const before=this.gesture;
        this.touches.set(e.pointerId,{x:e.clientX,y:e.clientY});const next=this.readGesture();
        if(before&&next&&before.count===next.count){
          if(next.count===1){this.goalYaw-=(next.x-before.x)*.005;this.goalPitch=clamp(this.goalPitch+(next.y-before.y)*.005,-1.5,1.5);}
          else if(next.count===2){if(next.distance>10&&before.distance>10){this.zoom(before.distance/next.distance);this.goalRoll=wrap(this.goalRoll+wrap(next.angle-before.angle));}}
        }
        this.gesture=next;
      });
      for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{this.touches.delete(e.pointerId);this.gesture=this.readGesture();});
      canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom(Math.exp(clamp(e.deltaY*.001,-.4,.4)));},{passive:false});
    }
    readGesture(){
      const points=[...this.touches.values()];if(points.length===1)return {...points[0],count:1};
      if(points.length===2){const [a,b]=points;return {count:2,distance:Math.hypot(b.x-a.x,b.y-a.y),angle:Math.atan2(b.y-a.y,b.x-a.x)};}
      return null;
    }
    clearTouches(){
      if(this.touches)for(const id of this.touches.keys())if(this.canvas?.hasPointerCapture(id))this.canvas.releasePointerCapture(id);
      this.touches?.clear();this.gesture=null;this.rollHeld?.clear();
    }
    close(keepFullscreen=false){this.clearTouches();this.showControls(false);super.close(keepFullscreen);this.mobileTextureJobs=[];}
  };
})(globalThis);
