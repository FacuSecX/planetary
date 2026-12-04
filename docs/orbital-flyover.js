/* Circular reference orbits use verified GM. Cinematic presets change only
   craft travel; all illumination uses the live device clock. Three depth passes
   retain metre-sized craft and the real apparent size of nearby worlds. */
(function(root){
  'use strict';
  const T=root.THREE,P=root.Physics,TAU=Math.PI*2;
  const PRESETS=Object.freeze({low:1080,medium:540,high:270});
  const fmt=(n,d=1)=>Number.isFinite(n)?new Intl.NumberFormat('es-AR',{maximumFractionDigits:d}).format(n):'Sin dato verificado';
  const issSpeedFormat=new Intl.NumberFormat('es-AR',{minimumFractionDigits:4,maximumFractionDigits:4}),issKmhFormat=new Intl.NumberFormat('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1});
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const clockText=s=>{const n=Math.max(0,Math.ceil(s)),h=Math.floor(n/3600),m=Math.floor(n/60)%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`:`${m}:${String(n%60).padStart(2,'0')}`;};
  function parameters(body,mode='high'){
    if(!(body?.radius>0))throw Error('No hay un radio verificado para este cuerpo.');
    const radius=body.radius,ringEdge=(body.ring?.[1]||0)*radius;
    const orbitRadius=Math.max(radius+Math.max(radius,.12),ringEdge>0?ringEdge+radius*.12:0),altitude=orbitRadius-radius;
    const mu=body.gmKm3s2||root.JPLGravitationalParameters?.[root.JPLEphemeris.id(body.id)]||(body.massKg>0?6.67430e-20*body.massKg:null);
    const physicalSpeed=mu>0?Math.sqrt(mu/orbitRadius):null,physicalPeriod=physicalSpeed?TAU*orbitRadius/physicalSpeed:null;
    const parentMu=body.parent?root.JPLGravitationalParameters?.[root.JPLEphemeris.id(body.parent)]:null;
    const hillRadius=mu>0&&parentMu>0&&body.a>0?body.a*(1-(body.e||0))*Math.cbrt(mu/(3*parentMu)):null;
    const realAvailable=!!physicalPeriod&&(!hillRadius||orbitRadius<hillRadius);
    if(mode==='real'&&!realAvailable)throw Error('No hay una órbita circular de referencia disponible a esta altitud.');
    if(mode!=='real'&&!Object.hasOwn(PRESETS,mode))throw Error('Velocidad de recorrido inválida.');
    const period=mode==='real'?physicalPeriod:PRESETS[mode];
    return {mode,realAvailable,hillRadiusKm:hillRadius,radiusKm:radius,altitudeKm:altitude,orbitRadiusKm:orbitRadius,ringClearanceKm:ringEdge>0?orbitRadius-ringEdge:null,periodSeconds:period,travelSpeedKmS:TAU*orbitRadius/period,muKm3S2:mu||null,physicalSpeedKmS:physicalSpeed,physicalPeriodSeconds:physicalPeriod,gravityMs2:mu>0?mu/orbitRadius**2*1000:null};
  }
  const EARTH_ROUTES=Object.freeze({
    polar:{name:'Polar',inclinationDegrees:90},
    argentina:{name:'Sobrevuelo Argentina',latitude:-32.8895,longitude:-68.8458,inclinationDegrees:35,descending:true},
    southAmerica:{name:'Sudamérica · 35°',latitude:-34.6037,longitude:-58.3816,inclinationDegrees:35},
    europeAsia:{name:'Europa y Asia · 55°',latitude:40.4168,longitude:-3.7038,inclinationDegrees:55}
  });
  const angleWrap=angle=>P.mod(angle+Math.PI,TAU)-Math.PI;
  function orbitPlane(body,basis,sunDirection,route='polar'){
    const pole=new T.Vector3(...basis[1]).normalize(),preset=body.id==='earth'?EARTH_ROUTES[route]:null;
    if(preset&&route!=='polar'){
      const orientation=new T.Matrix4().makeBasis(...basis.map(v=>new T.Vector3(...v)));
      const x=new T.Vector3(...P.surface(preset.latitude,preset.longitude)).applyMatrix4(orientation).normalize();
      const east=new T.Vector3().crossVectors(pole,x).normalize(),north=new T.Vector3().crossVectors(x,east).normalize();
      const sinHeading=clamp(Math.cos(preset.inclinationDegrees*Math.PI/180)/Math.cos(preset.latitude*Math.PI/180),-1,1);
      const y=east.multiplyScalar(sinHeading).addScaledVector(north,Math.sqrt(Math.max(0,1-sinHeading*sinHeading))*(preset.descending?-1:1)).normalize();
      return {x,y,phaseOffset:0,route,inclinationDegrees:preset.inclinationDegrees};
    }
    const x=sunDirection.clone().normalize(),y=pole.clone().addScaledVector(x,-pole.dot(x));
    if(y.lengthSq()<1e-8)y.set(0,1,0).addScaledVector(x,-x.y);
    if(y.lengthSq()<1e-8)y.set(1,0,0).addScaledVector(x,-x.x);
    return {x,y:y.normalize(),phaseOffset:-Math.PI/3,route:'polar',inclinationDegrees:90};
  }

  class OrbitalFlyover{
    constructor({bodies,music=null,sunSettings=()=>({enabled:true,gain:1.5}),onOpen=()=>{},onClose=()=>{},available=true}){
      this.bodies=bodies;this.byId=new Map(bodies.map(b=>[b.id,b]));this.music=music;this.sunSettings=sunSettings;this.onOpen=onOpen;this.onClose=onClose;this.available=available;this.active=false;this.generation=0;this.mode='real';this.vehicle='horizonte';this.earthRoute='argentina';this.cameraRoll=0;this.goalRoll=0;this.rollHeld=new Set();this.localTime=new root.PlanetaryLocalTime();
      this.dialog=document.createElement('dialog');this.dialog.id='orbital-flyover';this.dialog.setAttribute('aria-labelledby','flyover-title');
      this.dialog.innerHTML=`<div class="flyover-stage"></div>
        <header class="flyover-top"><div><p class="flyover-eyebrow">HORIZONTE · EXPERIENCIA ORBITAL</p><h2 id="flyover-title">Sobrevuelo orbital</h2></div><div class="flyover-top-actions"><span class="flyover-clock"><span id="flyover-clock-label">HORA REAL LOCAL</span><time id="flyover-local-time"></time></span><button id="flyover-iss-toggle" type="button">Ver la ISS espacial</button><button id="flyover-ground-track" type="button" aria-label="Trayectoria sobre la Tierra" title="Activar y ajustar trayectoria" aria-pressed="false" aria-expanded="false" aria-controls="flyover-ground-options" aria-haspopup="dialog" hidden><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 3v9m-3-3 3 3 3-3M4 20c4-5 12-5 16 0"/><circle cx="12" cy="17" r="2"/></svg><span class="track-label">Trayectoria sobre la Tierra</span><span class="track-value">Desactivada</span></button><button id="flyover-fullscreen" type="button" aria-label="Entrar en pantalla completa" title="Entrar en pantalla completa" aria-pressed="false"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path class="fullscreen-enter" d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/><path class="fullscreen-exit" d="M3 9h6V3m6 0v6h6M9 21v-6H3m18 0h-6v6"/></svg></button><button id="flyover-music-toggle" type="button" aria-expanded="false" aria-controls="flyover-music-panel">♫ Música</button><button id="flyover-close" type="button">Volver al planetario <span aria-hidden="true">×</span></button></div></header>
        <section id="flyover-ground-options" class="flyover-ground-options" role="dialog" aria-labelledby="flyover-ground-options-title" hidden><header><strong id="flyover-ground-options-title">Trayectoria de la ISS</strong><button id="flyover-ground-options-close" type="button" aria-label="Cerrar ajustes de trayectoria">×</button></header><label class="ground-enabled"><input id="flyover-ground-enabled" type="checkbox">Mostrar trayectoria</label><div id="flyover-ground-brightness-control" hidden><label for="flyover-ground-brightness">Brillo del trazo <output id="flyover-ground-brightness-value" for="flyover-ground-brightness">115%</output></label><input id="flyover-ground-brightness" type="range" min="50" max="200" step="5" value="115" aria-label="Brillo del trazo" aria-valuetext="115%"></div></section>
        <section class="flyover-picker" aria-label="Destino de sobrevuelo"><label for="flyover-body">Cuerpo a sobrevolar</label><select id="flyover-body"></select><span id="flyover-data-note"></span><button id="flyover-companion" type="button" hidden></button></section>
        <section id="flyover-music-panel" class="flyover-music-panel" aria-label="Música del planetario" hidden><span id="flyover-music-title"></span><div class="flyover-music-actions"><button id="flyover-music-prev" type="button" aria-label="Canción anterior">‹</button><button id="flyover-music-play" type="button">Reproducir</button><button id="flyover-music-next" type="button" aria-label="Canción siguiente">›</button><button id="flyover-music-mute" type="button">Silenciar</button></div><label>Volumen <input id="flyover-music-volume" type="range" min="0" max="100" step="1"></label></section>
        <div id="flyover-iss-loading" class="flyover-iss-loading" hidden><p id="flyover-iss-message" role="status"></p><button id="flyover-iss-retry" type="button" hidden>Reintentar</button></div><footer class="flyover-bottom"><div class="flyover-status"><span id="flyover-light" class="flyover-light">Lado diurno</span><strong id="flyover-destination">Tierra</strong><div id="flyover-geography" hidden><strong id="flyover-region">Localizando región…</strong><div class="flyover-coordinates"><span id="flyover-latitude"></span><span id="flyover-longitude"></span><time id="flyover-coordinate-time"></time></div></div><span id="flyover-texture-status" role="status"></span></div><div class="flyover-metrics"><label id="flyover-route-control" for="flyover-route">Trayectoria<select id="flyover-route"><option value="argentina" selected>Sobrevuelo Argentina</option><option value="polar">Polar</option><option value="southAmerica">Sudamérica · 35°</option><option value="europeAsia">Europa y Asia · 55°</option></select></label><label class="flyover-rate-label" for="flyover-rate">Velocidad<select id="flyover-rate"><option value="real">Velocidad real</option><option value="low">Baja · 18 min</option><option value="medium">Media · 9 min</option><option value="high" selected>Alta · 4 min 30 s</option></select></label><div><span>Altitud</span><strong id="flyover-altitude"></strong></div><div><span id="flyover-speed-label">Velocidad adaptada</span><strong id="flyover-speed"></strong><small id="flyover-speed-kmh" hidden></small></div><div id="flyover-remaining-control"><span>Tiempo restante</span><strong id="flyover-remaining" role="timer" aria-live="off"></strong></div></div><p>Arrastrá para mirar alrededor de la nave · rueda para acercar la cámara · Q/E para inclinar <button id="flyover-reset" type="button">Restablecer vista</button></p></footer>`;
      document.getElementById('scene-card').append(this.dialog);
      this.$=id=>this.dialog.querySelector('#'+id);this.stage=this.dialog.querySelector('.flyover-stage');this.select=this.$('flyover-body');
      const footer=this.dialog.querySelector('.flyover-bottom'),hints=document.createElement('span');hints.className='flyover-hints';
      footer.prepend(this.dialog.querySelector('.flyover-picker'));hints.append(this.$('flyover-data-note'),this.$('flyover-companion'));const source=document.createElement('a');source.id='flyover-iss-source';source.href='https://www.nasa.gov/general/spaceflight-nasa-gov-has-been-retired/';source.target='_blank';source.rel='noopener';source.hidden=true;hints.append(source);footer.lastElementChild.prepend(hints);
      const planets=bodies.filter(b=>!b.parent&&b.id!=='sun');
      for(const [label,list] of [['Planetas y planetas enanos',planets],...planets.map(p=>['Lunas de '+p.name,bodies.filter(b=>b.parent===p.id)])]){
        if(!list.length)continue;const group=document.createElement('optgroup');group.label=label;
        for(const b of list){const o=document.createElement('option');o.value=b.id;o.disabled=!(b.radius>0);o.textContent=b.name+(o.disabled?' · radio no determinado':'');group.append(o);}this.select.append(group);
      }
      this.$('flyover-fullscreen').onclick=()=>this.toggleFullscreen();document.addEventListener('fullscreenchange',()=>this.syncFullscreen());this.$('flyover-iss-toggle').onclick=()=>{const iss=this.vehicle==='iss';this.close(true);iss?this.open('earth'):this.openISS();};this.$('flyover-iss-retry').onclick=()=>this.openISS();this.$('flyover-close').onclick=()=>this.close();this.$('flyover-reset').onclick=()=>this.resetView();this.select.onchange=()=>this.changeBody(this.select.value);
      this.$('flyover-ground-track').onclick=e=>{
        if(matchMedia('(pointer:coarse)').matches){this.setGroundTrack(!this.groundTrack?.enabled);return;}
        const open=this.$('flyover-ground-options').hidden;
        if(!open){this.showGroundOptions(false);return;}
        if(!this.groundTrack?.enabled)this.setGroundTrack(true);this.showGroundOptions(true);
        if(e.detail===0&&!this.$('flyover-ground-options').hidden)this.$('flyover-ground-brightness').focus();
      };
      this.$('flyover-ground-enabled').onchange=e=>this.setGroundTrack(e.target.checked);
      this.$('flyover-ground-brightness').oninput=e=>this.setGroundBrightness(Number(e.target.value)/100);
      this.$('flyover-ground-options-close').onclick=()=>this.showGroundOptions(false,true);
      this.dialog.addEventListener('pointerdown',e=>{if(!matchMedia('(pointer:coarse)').matches&&!e.target.closest('#flyover-ground-options')&&!e.target.closest('#flyover-ground-track'))this.showGroundOptions(false);});
      this.$('flyover-route').onchange=()=>this.setRoute(this.$('flyover-route').value);
      this.$('flyover-rate').onchange=()=>this.setMode(this.$('flyover-rate').value);this.$('flyover-companion').onclick=()=>this.aimCompanion();
      this.$('flyover-music-toggle').onclick=()=>this.showMusic(this.$('flyover-music-panel').hidden);
      this.$('flyover-music-play').onclick=()=>{if(!this.music)return;this.music.wantPlay?this.music.pause():this.music.play();this.renderMusic();};
      for(const [id,step] of [['prev',-1],['next',1]])this.$('flyover-music-'+id).onclick=()=>{this.music?.select(this.music.index+step,this.music.wantPlay);this.renderMusic();};
      this.$('flyover-music-mute').onclick=()=>{if(this.music)this.music.setMuted(!this.music.audio.muted);this.renderMusic();};
      this.$('flyover-music-volume').oninput=e=>{this.music?.setVolume(Number(e.target.value)/100);this.renderMusic();};
      this.$('flyover-music-toggle').hidden=!music;
      this.dialog.addEventListener('pointerdown',e=>{if(!e.target.closest('.flyover-music-panel')&&!e.target.closest('#flyover-music-toggle'))this.showMusic(false);});
      this.dialog.addEventListener('cancel',e=>{e.preventDefault();document.fullscreenElement?this.leaveFullscreen():this.close();});
      this.dialog.addEventListener('keyup',e=>this.rollHeld.delete(e.code));
      this.dialog.addEventListener('keydown',e=>{e.stopPropagation();this.rollKey(e);if(e.key==='Escape'){e.preventDefault();if(!matchMedia('(pointer:coarse)').matches&&!this.$('flyover-ground-options').hidden){this.showGroundOptions(false,true);return;}if(document.fullscreenElement){this.leaveFullscreen();return;}if(!this.$('flyover-music-panel').hidden)this.showMusic(false);else this.close();}if(e.target===this.canvas){if(e.key==='ArrowLeft')this.goalYaw-=.12;if(e.key==='ArrowRight')this.goalYaw+=.12;if(e.key==='ArrowUp')this.goalPitch=clamp(this.goalPitch+.1,-1.5,1.5);if(e.key==='ArrowDown')this.goalPitch=clamp(this.goalPitch-.1,-1.5,1.5);if(e.key==='+'||e.key==='=')this.zoom(.9);if(e.key==='-')this.zoom(1.1);}});
      this.resizeObserver=new ResizeObserver(()=>{if(this.active)this.resize();});this.resizeObserver.observe(this.stage);
      this.visibility=()=>{if(this.active){this.lastWall=null;this.pointer=null;this.releaseRoll();this.localTime.refresh(performance.now(),true);}};document.addEventListener('visibilitychange',this.visibility);root.addEventListener('blur',this.visibility);
    }
    syncFullscreen(){
      const full=!!document.fullscreenElement,button=this.$('flyover-fullscreen'),label=full?'Salir de pantalla completa':'Entrar en pantalla completa';
      button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(full));button.title=label;button.dataset.full=String(full);
      if(!full&&!this.fullscreenPending)this.ownsFullscreen=false;
      if(this.active){
        // Fullscreen promotes the ancestor after the already-open modal. Put
        // the flight dialog above it again without recreating the scene.
        if(full&&this.dialog.open){
          const focused=document.activeElement;
          this.dialog.close();this.dialog.showModal();
          (this.dialog.contains(focused)?focused:this.canvas)?.focus({preventScroll:true});
        }
        this.resize();
      }
    }
    enterFullscreen(){
      if(document.fullscreenElement||this.fullscreenPending){this.syncFullscreen();return;}
      const target=this.dialog.parentElement;
      if(!target.requestFullscreen)return;
      this.ownsFullscreen=true;this.fullscreenPending=true;
      target.requestFullscreen({navigationUI:'hide'}).then(()=>{if(!this.active&&document.fullscreenElement===target)this.leaveFullscreen();}).catch(()=>{this.ownsFullscreen=false;}).finally(()=>{this.fullscreenPending=false;this.syncFullscreen();});
    }
    leaveFullscreen(){
      this.ownsFullscreen=false;
      if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    }
    toggleFullscreen(){document.fullscreenElement?this.leaveFullscreen():this.enterFullscreen();}

    openISS(){if(this.active)this.close(true);this.open('earth','iss');if(this.active)this.enterFullscreen();}
    async prepareISS(){
      const craft=this.craft;this.issData=new root.ISSOrbitData();this.issReady=false;this.issError=null;this.issNextRefresh=Date.now()+3600000;
      this.$('flyover-iss-loading').hidden=false;this.$('flyover-iss-retry').hidden=true;
      this.$('flyover-iss-message').textContent='Preparando la estación y la trayectoria de NASA…';
      this.issRegion=null;this.$('flyover-region').textContent='Comprobando ubicación…';this.$('flyover-latitude').textContent='Lat —';this.$('flyover-longitude').textContent='Lon —';this.$('flyover-coordinate-time').textContent='';const data=this.issData;
      for(const id of ['flyover-altitude','flyover-speed','flyover-remaining'])this.$(id).textContent='—';this.$('flyover-data-note').textContent='Comprobando posición…';
      const results=await Promise.allSettled([
        data.load(),
        root.ISSGeography.load().then(()=>root.ISSLocality.load()).catch(()=>null),
        craft.load(r=>{if(this.active&&this.craft===craft)this.$('flyover-iss-message').textContent=r===1?'Comprobando trayectoria de NASA…':'Preparando el modelo de la ISS'+(r?' · '+Math.round(r*100)+' %':'…');})
      ]);
      if(!this.active||this.craft!==craft)return;
      const failed=results.find(r=>r.status==='rejected');
      if(failed){this.issFailure(failed.reason?.message||'No se pudo preparar la ISS.');return;}
      this.issReady=true;this.issNode=this.issData.nextAscending(Date.now());this.$('flyover-iss-loading').hidden=true;
    }
    issFailure(message){
      this.issError=message;this.issReady=false;this.state={active:true,vehicle:'iss',version:5,trackingAvailable:false,error:message};
      this.$('flyover-iss-loading').hidden=false;this.$('flyover-iss-message').textContent=message+' No se muestra una posición inventada.';this.$('flyover-iss-retry').hidden=false;this.renderer?.clear();
    }
    async refreshISS(){
      const data=this.issData,craft=this.craft;this.issNextRefresh=Date.now()+3600000;
      try{await data.load();if(this.active&&this.craft===craft)this.issNode=data.nextAscending(Date.now());}catch(e){if(this.active&&this.craft===craft)this.$('flyover-iss-source').title='No se pudo comprobar la última actualización. '+e.message;}
    }
    issState(ms){
      const s=this.issData?.sample(ms);if(!s)return null;
      const position=new T.Vector3(...P.render(P.fromEq(s.position))),velocity=new T.Vector3(...P.render(P.fromEq(s.velocity))),pole=new T.Vector3(...P.basis(this.body,ms)[1]),normal=new T.Vector3().crossVectors(position,velocity).normalize();
      s.point=position;s.radial=position.clone().normalize();s.tangent=velocity.clone().addScaledVector(s.radial,-velocity.dot(s.radial)).normalize();s.inclinationDegrees=Math.acos(clamp(normal.dot(pole),-1,1))*180/Math.PI;
      // A higher visual viewpoint, over the very same geodetic coordinates.
      // Keep the NASA state/velocity, eclipse and all numerical data physical.
      s.visualAltitudeKm=Math.max(s.altitudeKm,this.body.radius*.55);
      const lat=s.latitude*Math.PI/180,lon=s.longitude*Math.PI/180,n=6378.137/Math.sqrt(1-6.6943799901413165e-3*Math.sin(lat)**2),b=P.basis(this.body,ms),h=s.visualAltitudeKm;
      s.displayPoint=new T.Vector3(...b[0]).multiplyScalar((n+h)*Math.cos(lat)*Math.cos(lon)).addScaledVector(new T.Vector3(...b[1]),(n*(1-6.6943799901413165e-3)+h)*Math.sin(lat)).addScaledVector(new T.Vector3(...b[2]),-(n+h)*Math.cos(lat)*Math.sin(lon));
      if(!this.issNode||ms>=this.issNode||ms<this.issLastSampleUTC||ms-this.issLastSampleUTC>60000)this.issNode=this.issData.nextAscending(ms);
      this.issLastSampleUTC=ms;
      s.remainingSeconds=this.issNode?Math.max(0,(this.issNode-ms)/1000):null;
      this.parameters={...this.parameters,mode:'real',altitudeKm:s.altitudeKm,orbitRadiusKm:position.length(),travelSpeedKmS:s.speedKmS,physicalSpeedKmS:s.speedKmS,periodSeconds:s.periodSeconds,physicalPeriodSeconds:s.periodSeconds,gravityMs2:398600.4418/position.lengthSq()*1000};
      return s;
    }
    renderISSRegion(geographic){
      const region=this.$('flyover-region');region.textContent=geographic.baseLabel||geographic.label;
      if(geographic.detail){const detail=document.createElement('span');detail.className='flyover-locality';detail.textContent=' · '+geographic.detail;region.append(detail);}
    }
    updateISSHud(s){
      this.$('flyover-altitude').textContent=fmt(s.altitudeKm,2)+' km';this.$('flyover-speed').textContent=issSpeedFormat.format(s.speedKmS)+' km/s';this.$('flyover-speed-kmh').textContent=issKmhFormat.format(s.speedKmS*3600)+' km/h';this.$('flyover-speed').title='Velocidad orbital calculada para la hora actual con la trayectoria publicada por NASA';
      this.$('flyover-remaining').textContent=s.remainingSeconds===null?'—':clockText(s.remainingSeconds);
      const base=root.ISSGeography.locate(s.latitude,s.longitude),geographic=root.ISSLocality.describe(base,s.latitude,s.longitude);this.issRegion=geographic;this.state.iss.region=geographic;this.renderISSRegion(geographic);this.$('flyover-region').title='Región geográfica aproximada · Natural Earth'+(geographic.city?' · '+geographic.city.name+' a '+fmt(geographic.city.distanceKm,1)+' km del punto bajo la ISS':'');
      this.$('flyover-latitude').textContent='Lat '+fmt(Math.abs(s.latitude),4)+'° '+(s.latitude<0?'S':'N');this.$('flyover-longitude').textContent='Lon '+fmt(Math.abs(s.longitude),4)+'° '+(s.longitude<0?'O':'E');
      const time=this.$('flyover-coordinate-time');time.dateTime=new Date(this.state.utc).toISOString();time.textContent=time.dateTime.slice(11,19)+' UTC';time.title='Coordenadas calculadas con la trayectoria NASA para este instante';
      const visibility=this.state.craftSunVisibility,light=this.$('flyover-light');light.textContent=visibility<.001?'Sombra terrestre':visibility<.999?'Penumbra':'ISS iluminada';light.dataset.night=String(visibility<.001);light.title='Porción visible del Sol desde la ISS: '+fmt(visibility*100,1)+' %';
      const source=this.$('flyover-iss-source');source.textContent='Trayectoria NASA · vista elevada';source.title='La vista se eleva a '+fmt(s.visualAltitudeKm,0)+' km para apreciar la Tierra. La posición geográfica, el reloj, la velocidad, la altitud indicada y los eclipses siguen los datos reales. Efeméride NASA publicada '+this.localTime.format(Date.parse(s.created))+'. Antigüedad: '+fmt(s.ageHours,1)+' h. No es telemetría GPS. La actitud del modelo es ilustrativa.';
    }

    open(id='earth',vehicle='horizonte'){
      if(this.active)return;
      if(!this.available){alert('Sobrevuelo orbital requiere gráficos WebGL. El planetario sigue disponible en modo compatible.');return;}
      this.vehicle=vehicle;this.mode='real';this.issReady=false;this.opener=document.activeElement;this.onOpen();this.active=true;
      try{this.initialize();this.dialog.showModal();document.body.classList.add('flyover-active');this.resize();this.changeBody(this.byId.get(id)?.radius>0&&id!=='sun'?id:'earth');this.renderMusic();this.canvas.focus({preventScroll:true});if(this.vehicle==='iss')this.prepareISS();this.syncFullscreen();}
      catch(e){this.close();throw e;}
    }
    initialize(){
      this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.05;this.renderer.autoClear=false;this.renderer.setClearColor(0x000000);
      this.canvas=this.renderer.domElement;this.canvas.dataset.renderer='flyover';this.canvas.tabIndex=0;this.canvas.setAttribute('aria-label','Cámara anclada a Horizonte. Arrastrá para mirar alrededor; la rueda cambia la distancia a la nave.');this.stage.append(this.canvas);
      this.glare=document.createElement('canvas');this.glare.className='flyover-glare';this.glare.setAttribute('aria-hidden','true');this.stage.append(this.glare);
      this.scene=new T.Scene();this.spaceScene=new T.Scene();this.shipScene=new T.Scene();
      this.camera=new T.PerspectiveCamera(50,1,.001,1500);this.spaceCamera=new T.PerspectiveCamera(50,1,.1,10000);this.shipCamera=new T.PerspectiveCamera(50,1,.08,250);
      for(const scene of [this.scene,this.spaceScene]){scene.add(new T.AmbientLight(0x9aabc8,.045));const light=new T.PointLight(0xfff5e8,3.5,0,0);light.position.set(100,0,0);scene.add(light);}
      this.shipAmbient=new T.HemisphereLight(0x9fa9bd,0x6e5947,.33);this.shipScene.add(this.shipAmbient);this.shipLight=new T.DirectionalLight(0xfff3e0,3.3);this.shipScene.add(this.shipLight);
      this.craft=this.vehicle==='iss'?new root.ISSCraft():new root.HorizonteCraft();this.shipScene.add(this.craft.group);if(this.vehicle==='iss'){this.shipCamera.far=1800;this.shipCamera.near=.3;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.shipLight.castShadow=true;this.shipLight.shadow.mapSize.set(2048,2048);Object.assign(this.shipLight.shadow.camera,{left:-85,right:85,top:85,bottom:-85,near:1,far:550});this.shipLight.shadow.bias=-.00008;}
      this.sunDisc=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshBasicMaterial({color:0xfff5d8}));this.spaceScene.add(this.sunDisc);
      this.desktopQuality=!matchMedia('(pointer:coarse)').matches;this.pool={loader:new T.TextureLoader(),active:0,queue:[]};this.textures=new Set();this.bodyModels=new Map();this.resetView();this.installInput();this.lastWall=null;
      this.earthLabels=null;this.motion=new root.ContinuousMotion();this.lighting=new root.PlanetarySolarLighting(this.bodies,this.motion);
    }
    installInput(){
      this.canvas.addEventListener('contextmenu',e=>e.preventDefault());
      this.canvas.addEventListener('pointerdown',e=>{if(e.button!==0||this.pointer)return;this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY};this.canvas.setPointerCapture(e.pointerId);});
      this.canvas.addEventListener('pointermove',e=>{if(this.pointer?.id!==e.pointerId)return;this.goalYaw-=(e.clientX-this.pointer.x)*.005;this.goalPitch=clamp(this.goalPitch+(e.clientY-this.pointer.y)*.005,-1.5,1.5);this.pointer.x=e.clientX;this.pointer.y=e.clientY;});
      for(const name of ['pointerup','pointercancel','lostpointercapture'])this.canvas.addEventListener(name,e=>{if(this.pointer?.id===e.pointerId)this.pointer=null;});
      this.canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom(Math.exp(clamp(e.deltaY*.001,-.4,.4)));},{passive:false});
    }
    setRoute(route){
      if(this.vehicle==='iss'||this.body?.id!=='earth'||!Object.hasOwn(EARTH_ROUTES,route))return false;
      this.earthRoute=route;this.plane=null;if(this.earthLabels)this.earthLabels.trackTime=null;this.elapsed=0;this.cycles=0;this.lastWall=null;this.lastOrbitTime=null;this.lastHud=0;this.updateSpeed();return true;
    }
    syncRoute(){const terrestrial=this.body.id==='earth'&&this.vehicle!=='iss';this.$('flyover-route-control').hidden=!terrestrial;this.$('flyover-route').value=this.earthRoute;}
    rollKey(event){
      if(!['KeyQ','KeyE'].includes(event.code)||event.ctrlKey||event.metaKey||event.altKey||/INPUT|SELECT|TEXTAREA/.test(event.target.tagName)||event.target.isContentEditable)return;
      event.preventDefault();
      if(!this.rollHeld.has(event.code))this.goalRoll=angleWrap(this.goalRoll+(event.code==='KeyQ'?1:-1)*Math.PI/90);
      this.rollHeld.add(event.code);
    }
    releaseRoll(){this.rollHeld.clear();this.goalRoll=this.cameraRoll;}
    clockHud(now,ms){
      this.localTime.refresh(now);const time=this.$('flyover-local-time');time.textContent=this.localTime.format(ms);time.dateTime=new Date(ms).toISOString();
      this.$('flyover-clock-label').textContent='HORA REAL LOCAL · '+this.localTime.offset(ms);
      this.dialog.querySelector('.flyover-clock').title='Reloj del dispositivo · '+(this.localTime.zone||'zona local')+' · independiente del tiempo del planetario';
    }

    zoom(factor){this.goalDistance=clamp(this.goalDistance*factor,this.vehicle==='iss'?110:22,this.vehicle==='iss'?600:65);}
    resetView(resetRoll=true){if(resetRoll){this.cameraRoll=this.goalRoll=0;this.rollHeld.clear();}this.yaw=this.goalYaw=this.vehicle==='iss'?.85:1.22;this.pitch=this.goalPitch=this.vehicle==='iss'?.35:.08;this.distance=this.goalDistance=this.vehicle==='iss'?230:38;}
    aimDirection(direction){if(!this.attitude)return;const local=direction.clone().negate().normalize().applyQuaternion(this.attitude.clone().invert());this.goalPitch=clamp(-Math.asin(clamp(local.x,-1,1)),-1.5,1.5);this.goalYaw=Math.atan2(local.y,local.z);}
    aimCompanion(){
      const item=this.companionStates?.find(b=>b.id===this.preferredCompanion);if(!item)return;
      const direction=new T.Vector3(...item.direction);this.aimDirection(direction);
      // Offset the companion vertically from the craft's silhouette, using
      // only the existing camera angles. Physical positions/sizes stay fixed.
      const local=direction.clone().applyQuaternion(this.attitude.clone().invert()),pitch=Math.asin(clamp(local.x,-1,1));
      this.goalPitch=clamp(pitch+(pitch+.24<=1.5?.24:-.24),-1.5,1.5);
    }
    resize(){if(!this.renderer)return;const r=this.stage.getBoundingClientRect();this.width=Math.max(1,r.width);this.height=Math.max(1,r.height);this.renderer.setSize(this.width,this.height,false);for(const c of [this.camera,this.spaceCamera,this.shipCamera]){c.aspect=this.width/this.height;c.updateProjectionMatrix();}const dpr=Math.min(devicePixelRatio||1,2);this.glare.width=Math.round(this.width*dpr);this.glare.height=Math.round(this.height*dpr);if(!matchMedia('(pointer:coarse)').matches&&!this.$('flyover-ground-options').hidden)this.showGroundOptions(true);}
    asset(file,max=4096){
      const cap=Math.min(max,this.renderer.capabilities.maxTextureSize),lunar=root.SurfaceMaps?.m301,channel=file===lunar?.texture?'color':file===lunar?.normal?'normal':null;
      if(channel&&this.desktopQuality){const lod=lunar.lod.filter(level=>level.size<=cap).at(-1)||lunar.lod[0];return lod[channel];}
      const v=root.TextureAssets?.[file]?.variants;if(!v)return file;const key=Object.keys(v).map(Number).sort((a,b)=>a-b).filter(n=>n<=Math.min(max,this.renderer.capabilities.maxTextureSize)).pop();return v[key]||v[Math.min(...Object.keys(v).map(Number))];}
    load(file,apply,normal=false,max=4096){
      if(!file)return;const earthDetail=this.vehicle==='iss'&&this.body?.id==='earth'&&[this.body.texture,this.body.normal,this.body.cloudTexture||'clouds.jpg',this.body.nightTexture].includes(file),role=root.TextureAssets?.[file]?.role,limit=this.desktopQuality?max:earthDetail?(role==='normal'?Math.min(max,4096):max):(normal?Math.min(max,2048):max);this.pending++;this.pool.queue.push({generation:this.generation,path:this.asset(file,limit),apply,normal,highDetail:this.desktopQuality||earthDetail});this.pumpTextures(this.pool);
    }
    pumpTextures(pool){
      if(!this.active||pool!==this.pool)return;
      while(pool.active<2&&pool.queue.length){
        const job=pool.queue.shift();if(job.generation!==this.generation)continue;pool.active++;
        const finish=()=>{pool.active--;this.pumpTextures(pool);},valid=()=>this.active&&pool===this.pool&&job.generation===this.generation;
        pool.loader.load('assets/'+job.path,tex=>{if(valid()){tex.colorSpace=job.normal?T.NoColorSpace:T.SRGBColorSpace;tex.anisotropy=Math.min(job.highDetail?16:4,this.renderer.capabilities.getMaxAnisotropy());this.textures.add(tex);job.apply(tex);this.pending--;this.updateTextureStatus();}else tex.dispose();finish();},undefined,()=>{if(valid()){this.pending--;this.textureFailures.push(job.path);this.updateTextureStatus();}finish();});
      }
    }
    updateTextureStatus(){this.$('flyover-texture-status').textContent=this.pending?'Preparando texturas…':this.textureFailures.length?'Algunos mapas no están disponibles':'';}
    disposeBody(){
      const geometries=new Set(),materials=new Set();for(const m of this.bodyModels?.values()||[]){m.group.removeFromParent();m.group.traverse(n=>{if(n.geometry)geometries.add(n.geometry);if(n.material)for(const mat of Array.isArray(n.material)?n.material:[n.material])materials.add(mat);});}
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());this.bodyModels?.clear();this.bodyModel=null;this.textures?.forEach(t=>t.dispose());this.textures?.clear();
    }
    createBody(body,primary=false){
      const id=body.id,group=new T.Group(),axis=new T.Group();group.add(axis);(primary?this.scene:this.spaceScene).add(group);
      const material=new T.MeshStandardMaterial({color:body.color||0xb6b6af,roughness:.97}),geometry=new T.SphereGeometry(1,primary?192:96,primary?96:48),mesh=new T.Mesh(geometry,material);mesh.userData.id=id;axis.add(mesh);
      const m={body,group,axis,mesh,atmospheres:[]};this.bodyModels.set(id,m);const max=primary?(this.desktopQuality?Infinity:this.vehicle==='iss'?8192:4096):1024;
      if(id==='earth'&&primary&&this.vehicle==='iss'){const a=6378.137/body.radius,e2=6.6943799901413165e-3,p=geometry.attributes.position,n=geometry.attributes.normal;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),N=a/Math.sqrt(1-e2*y*y);p.setXYZ(i,x*N,y*N*(1-e2),z*N);n.setXYZ(i,x,y,z);}p.needsUpdate=true;geometry.computeBoundingSphere();}
      if(id==='earth'){m.nightLights=new root.EarthNightLights(m);this.load(body.nightTexture||'earth-night-2016.jpg',t=>m.nightLights.setMap(t),true,max);}
      this.lighting.bind(mesh,body);this.load(body.texture,t=>{material.map=t;material.color.set(0xffffff);material.needsUpdate=true;},false,max);
      if(body.normal&&primary)this.load(body.normal,t=>{material.normalMap=t;material.normalMapType=id==='m301'?T.ObjectSpaceNormalMap:T.TangentSpaceNormalMap;material.normalScale.setScalar(id==='earth'?.26:.5);material.needsUpdate=true;},true,max);
      if(id==='earth'){
        const clouds=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.58,depthWrite:false,roughness:1}));clouds.scale.setScalar(1.009);clouds.visible=false;axis.add(clouds);m.atmospheres.push(clouds);this.lighting.bind(clouds,body);
        this.load(body.cloudTexture||'clouds.jpg',t=>{t.colorSpace=T.NoColorSpace;clouds.material.alphaMap=t;clouds.material.needsUpdate=true;clouds.visible=true;},true,max);
      }
      const profile=root.Visuals.atmospheres[id];
      if(profile){const atmosphere=new T.Mesh(geometry,new T.ShaderMaterial({transparent:true,side:T.FrontSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color(profile.color).convertLinearToSRGB()},density:{value:profile.density},surfaceGlow:{value:profile.surfaceGlow},sunDirectionView:{value:new T.Vector3(1,0,0)}},vertexShader:root.Visuals.atmosphereVertex,fragmentShader:root.Visuals.atmosphereFragment}));atmosphere.scale.setScalar(profile.scale);atmosphere.renderOrder=3;axis.add(atmosphere);m.atmospheres.push(atmosphere);this.lighting.bind(atmosphere,body);}
      if(body.ring){const ringGeo=new T.RingGeometry(body.ring[0],body.ring[1],256),p=ringGeo.attributes.position;for(let i=0;i<p.count;i++)ringGeo.attributes.uv.setXY(i,(Math.hypot(p.getX(i),p.getY(i))-body.ring[0])/(body.ring[1]-body.ring[0]),.5);const ring=new T.Mesh(ringGeo,new T.MeshStandardMaterial({color:id==='saturn'?0xd5c5a7:0x7d9098,side:T.DoubleSide,transparent:true,opacity:id==='saturn'?.85:.2,roughness:1,depthWrite:false}));ring.rotation.x=Math.PI/2;axis.add(ring);m.ring=ring;this.lighting.bind(ring,body);if(id==='saturn')this.load('saturn-ring.png',t=>{ring.material.map=t;ring.material.needsUpdate=true;},false,max);}
      return m;
    }
    changeBody(id){
      if(this.vehicle==='iss'&&id!=='earth')return;
      const body=this.byId.get(id);if(!(body?.radius>0)||body.id==='sun')return;
      this.generation++;this.pool.queue=[];this.disposeBody();this.body=body;
      if(this.mode==='real'&&!parameters(body).realAvailable)this.mode='high';
      this.earthLabels?.dispose();this.earthLabels=body.id==='earth'?new root.EarthFlightLabels(this.stage):null;
      this.surfaceLabels?.dispose();const references=this.vehicle!=='iss'&&root.BodyFlightRegions?.[body.id];this.surfaceLabels=references?new root.EarthFlightLabels(this.stage,references):null;if(this.surfaceLabels){this.surfaceLabels.layer.classList.add('body-flight-labels');this.surfaceLabels.layer.dataset.body=body.id;}
      this.bodyLabels?.dispose();this.bodyLabels=new root.FlightBodyLabels(this.stage);
      this.groundTrack?.dispose();this.groundTrack=this.vehicle==='iss'?new root.ISSGroundTrack(this.stage):null;this.$('flyover-ground-track').hidden=this.vehicle!=='iss';this.setGroundTrack(false);this.showGroundOptions(false);
      if(this.earthLabels){const labels=this.earthLabels;root.ISSGeography.load().then(()=>{if(this.earthLabels===labels)labels.trackTime=null;}).catch(()=>{});}
      this.parameters=parameters(body,this.mode);this.select.value=id;this.elapsed=0;this.cycles=0;this.lastWall=null;this.lastOrbitTime=null;this.lastHud=0;this.state=null;this.plane=null;this.pending=0;this.textureFailures=[];this.companionStates=[];this.currentTime=Date.now();this.resetView(false);this.syncRoute();
      this.family=this.bodies.filter(b=>b.parent===(body.parent||body.id)&&(b.major||b.id===body.id));
      const parent=body.parent?this.byId.get(body.parent):null;
      this.neighbors=[...(parent?[parent]:[]),...this.family.filter(b=>b.id!==id)].filter(b=>b.radius>0);
      this.ephemerisBodies=[body,...(parent?[parent]:[]),...this.family.filter(b=>b.id!==id)];
      this.bodyModel=this.createBody(body,true);for(const neighbor of this.neighbors)this.createBody(neighbor);
      this.$('flyover-speed').removeAttribute('title');this.$('flyover-speed-kmh').hidden=this.vehicle!=='iss';this.$('flyover-speed-kmh').textContent='';this.$('flyover-geography').hidden=this.vehicle!=='iss';this.$('flyover-data-note').hidden=this.vehicle==='iss';this.$('flyover-reset').textContent=this.vehicle==='iss'?'Centrar ISS':'Restablecer vista';this.select.disabled=this.vehicle==='iss';this.$('flyover-rate').disabled=this.vehicle==='iss';this.dialog.classList.toggle('flyover-is-iss',this.vehicle==='iss');this.$('flyover-iss-source').hidden=this.vehicle!=='iss';this.$('flyover-iss-loading').hidden=this.vehicle!=='iss';this.$('flyover-iss-toggle').textContent=this.vehicle==='iss'?'Volar con Horizonte':'Ver la ISS espacial';this.dialog.querySelector('.flyover-eyebrow').textContent=this.vehicle==='iss'?'ISS · ESTACIÓN ESPACIAL INTERNACIONAL':'HORIZONTE · EXPERIENCIA ORBITAL';this.$('flyover-title').textContent=this.vehicle==='iss'?'ISS en tiempo real':'Sobrevuelo orbital';this.canvas.setAttribute('aria-label','Cámara anclada a '+(this.vehicle==='iss'?'la ISS':'Horizonte')+'. Arrastrá para mirar; usá Q/E para inclinar.');this.$('flyover-altitude').previousElementSibling.textContent=this.vehicle==='iss'?'Altitud real':'Altitud';this.$('flyover-remaining').title=this.vehicle==='iss'?'Hasta el próximo cruce ascendente del ecuador: inicio de la siguiente órbita.':'';this.$('flyover-destination').textContent=this.vehicle==='iss'?'ISS · Tierra':body.name;this.$('flyover-altitude').textContent=fmt(this.parameters.altitudeKm,2)+' km';
      this.$('flyover-data-note').textContent='Radio: '+fmt(body.radius,2)+' km'+(body.radiusEstimated?' · estimado por la fuente':'')+(body.ring?' · por fuera de los anillos':'');
      const p=this.parameters;this.$('flyover-rate').title=p.realAvailable?'A esta altitud, la órbita circular calculada dura '+fmt(p.physicalPeriodSeconds/60,1)+' min, con '+fmt(p.physicalSpeedKmS,2)+' km/s y una gravedad de '+fmt(p.gravityMs2,3)+' m/s². Es una referencia esférica de dos cuerpos, sin perturbaciones.':p.physicalPeriodSeconds?'A esta altitud se supera la esfera de Hill: domina la gravedad del planeta anfitrión. Está disponible el recorrido adaptado.':'La masa o gravedad de este cuerpo no están determinadas en el catálogo: está disponible el recorrido adaptado.';
      this.$('flyover-rate').querySelector('[value="real"]').disabled=!p.realAvailable;this.updateSpeed();this.$('flyover-companion').hidden=true;
      root.JPLEphemeris.prepare(this.currentTime||Date.now(),this.ephemerisBodies).catch(()=>{});this.updateTextureStatus();
    }
    setGroundTrack(enabled){
      enabled=!!enabled&&this.vehicle==='iss'&&this.active;
      const starting=enabled&&!this.groundTrack?.enabled;
      this.groundTrack?.setEnabled(enabled);
      if(starting){
        const s=this.issData?.sample(Date.now()),a=s&&root.SurfaceAnchors.sample(this.bodyModel.mesh.geometry,s.latitude,s.longitude,0,false),p=a?.point.clone().applyMatrix4(this.bodyModel.mesh.matrixWorld).project(this.camera);
        if(!p||p.z<-1||p.z>1||Math.abs(p.x)>.88||Math.abs(p.y)>.68){this.goalYaw=1.35;this.goalPitch=matchMedia('(pointer:coarse)').matches?.08:.24;}
      }
      const button=this.$('flyover-ground-track');button.setAttribute('aria-pressed',String(enabled));button.title=enabled?'Ajustar trayectoria y brillo':'Activar y ajustar trayectoria';button.querySelector('.track-value').textContent=enabled?'Activada':'Desactivada';
      this.$('flyover-ground-enabled').checked=enabled;this.$('flyover-ground-brightness-control').hidden=!enabled;this.$('flyover-ground-brightness').disabled=!enabled;
      this.setGroundBrightness(this.groundTrack?.brightness??1.15);
      if(matchMedia('(pointer:coarse)').matches)this.showGroundOptions(enabled);
    }
    setGroundBrightness(value){
      const brightness=this.groundTrack?.setBrightness(value)??1.15,percent=Math.round(brightness*100),input=this.$('flyover-ground-brightness');
      input.value=String(percent);input.setAttribute('aria-valuetext',percent+'%');this.$('flyover-ground-brightness-value').textContent=percent+'%';
    }
    showGroundOptions(open,focus=false){
      const mobile=matchMedia('(pointer:coarse)').matches,shown=this.active&&this.vehicle==='iss'&&(mobile?this.groundTrack?.enabled:open),panel=this.$('flyover-ground-options');
      panel.hidden=!shown;this.$('flyover-ground-track').setAttribute('aria-expanded',String(!!shown));
      if(shown&&!mobile){const d=this.dialog.getBoundingClientRect(),r=this.$('flyover-ground-track').getBoundingClientRect();panel.style.top=(r.bottom-d.top+8)+'px';panel.style.right=Math.max(12,d.right-r.right)+'px';this.showMusic(false);}
      if(focus)this.$('flyover-ground-track').focus({preventScroll:true});
    }
    setMode(mode){
      if(this.vehicle==='iss')return false;
      let next;try{next=parameters(this.body,mode);}catch(_){this.$('flyover-rate').value=this.mode;return false;}
      const now=performance.now();
      // Integrate the last partial frame at the previous rate before switching.
      if(this.lastWall!==null&&!document.hidden){const dt=Math.max(0,(now-this.lastWall)/1000);this.elapsed+=dt;this.cycles+=dt/this.parameters.periodSeconds;}
      this.lastWall=now;this.lastOrbitTime=null;this.mode=mode;this.parameters=next;this.lastHud=0;this.updateSpeed();
    }
    updateSpeed(){this.$('flyover-rate').value=this.mode;this.$('flyover-speed-label').textContent=this.vehicle==='iss'?'Velocidad orbital':this.mode==='real'?'Velocidad real':'Velocidad adaptada';this.$('flyover-speed').textContent=fmt(this.parameters.travelSpeedKmS,2)+' km/s';this.$('flyover-remaining').textContent=clockText(this.parameters.periodSeconds*(1-(this.cycles%1)));}
    physicalState(ms,wall){
      const body=this.body,parent=body.parent?this.byId.get(body.parent):body,base=this.motion.sample(parent,ms,wall,null,null);if(!base)return null;
      const parentPoint=new T.Vector3(...P.render(base)).multiplyScalar(P.AU),center=parentPoint.clone();
      if(body.parent){const rel=this.motion.sample(body,ms,wall,parent,null);if(rel)center.add(new T.Vector3(...P.render(rel)));}
      this.lighting.positions.clear();this.lighting.states.clear();this.lighting.positions.set('sun',new T.Vector3());this.lighting.positions.set(body.id,center);if(body.parent)this.lighting.positions.set(parent.id,parentPoint);
      for(const moon of this.family){if(moon.id===body.id)continue;const relative=this.motion.sample(moon,ms,wall,parent,null);if(relative)this.lighting.positions.set(moon.id,parentPoint.clone().add(new T.Vector3(...P.render(relative))));}
      this.centerKm=center;return this.lighting.state(body);
    }
    earthTrack(ms,phase,periodSeconds){
      // Preview the actual circular route in body-fixed coordinates. The
      // angular window stays the same at real and accelerated flight speeds.
      return {sample:time=>{
        const angle=phase+TAU*(time-ms)/(periodSeconds*1000),point=this.plane.x.clone().multiplyScalar(Math.cos(angle)).addScaledVector(this.plane.y,Math.sin(angle)),basis=P.basis(this.body,time),local=basis.map(v=>point.dot(new T.Vector3(...v)));
        return {latitude:Math.asin(clamp(local[1],-1,1))*180/Math.PI,longitude:Math.atan2(-local[2],local[0])*180/Math.PI};
      }};
    }
    frame(now,ignoredSimulatedTime){
      const ms=Date.now();
      if(!this.active||!this.bodyModel)return;this.currentTime=ms;const dt=this.lastWall===null?0:Math.max(0,(now-this.lastWall)/1000),orbitDt=this.lastOrbitTime===null?dt:Math.max(0,(ms-this.lastOrbitTime)/1000);this.lastWall=now;this.lastOrbitTime=ms;
      const rollDirection=(this.rollHeld.has('KeyQ')?1:0)-(this.rollHeld.has('KeyE')?1:0);
      if(rollDirection)this.goalRoll=angleWrap(this.goalRoll+rollDirection*Math.min(.1,dt)*Math.PI/4);
      // Real travel follows the astronomical clock even across a hidden tab.
      if(this.mode==='real'){this.elapsed+=orbitDt;this.cycles+=orbitDt/this.parameters.periodSeconds;}
      if(document.hidden)return;
      if(this.vehicle==='iss'&&this.issReady&&ms>=this.issNextRefresh)this.refreshISS();
      root.JPLEphemeris.update(ms,this.ephemerisBodies,1);if(this.mode!=='real'){this.elapsed+=dt;this.cycles+=dt/this.parameters.periodSeconds;}this.renderAt(this.elapsed,ms,now,dt,this.cycles);
    }
    renderAt(seconds,ignoredSimulatedTime,now=performance.now(),dt=1/60,cycles=seconds/this.parameters.periodSeconds){
      const ms=this.currentTime=Date.now();
      if(this.vehicle==='iss'&&!this.issReady){this.renderer.clear();this.groundTrack?.clear();return;}
      const iss=this.vehicle==='iss'?this.issState(ms):null;if(this.vehicle==='iss'&&!iss){this.groundTrack?.clear();this.issFailure('La trayectoria de NASA ya no cubre la hora actual.');return;}
      const body=this.body,p=this.parameters,solar=this.physicalState(ms,now);if(!solar)return;this.cycles=cycles;
      const basis=P.basis(body,ms,body.parent?P.relative(body,ms,this.byId.get(body.parent)):null);
      if(iss)this.plane={route:'iss',inclinationDegrees:iss.inclinationDegrees};else if(!this.plane)this.plane=orbitPlane(body,basis,solar.direction,this.earthRoute);
      const loop=((cycles%1)+1)%1,phase=TAU*loop+(this.plane.phaseOffset||0),radial=iss?iss.radial:this.plane.x.clone().multiplyScalar(Math.cos(phase)).addScaledVector(this.plane.y,Math.sin(phase)),tangent=iss?iss.tangent:this.plane.x.clone().multiplyScalar(-Math.sin(phase)).addScaledVector(this.plane.y,Math.cos(phase)),back=tangent.clone().negate(),right=new T.Vector3().crossVectors(radial,back).normalize(),attitude=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,radial,back));this.attitude=attitude;
      const smoothing=1-Math.exp(-Math.min(.2,Math.max(0,dt))*12);this.yaw+=(this.goalYaw-this.yaw)*smoothing;this.pitch+=(this.goalPitch-this.pitch)*smoothing;this.distance+=(this.goalDistance-this.distance)*smoothing;
      this.cameraRoll=angleWrap(this.cameraRoll+angleWrap(this.goalRoll-this.cameraRoll)*smoothing);
      const sy=Math.sin(this.yaw),cy=Math.cos(this.yaw),sp=Math.sin(this.pitch),cp=Math.cos(this.pitch),offset=new T.Vector3(-sp,cp*sy,cp*cy).multiplyScalar(this.distance).applyQuaternion(attitude),viewUp=(iss?new T.Vector3(0,cy,-sy):new T.Vector3(-cp,-sp*sy,-sp*cy)).applyQuaternion(attitude);
      this.shipCamera.position.copy(offset);this.shipCamera.up.copy(viewUp);this.shipCamera.lookAt(new T.Vector3());this.shipCamera.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),this.cameraRoll));this.shipCamera.up.set(0,1,0).applyQuaternion(this.shipCamera.quaternion);this.shipCamera.updateMatrixWorld(true);this.craft.group.quaternion.copy(attitude);
      const point=iss?iss.point:radial.clone().multiplyScalar(p.orbitRadiusKm),eyeKm=(iss?iss.displayPoint:point).clone().addScaledVector(offset,.001);this.camera.position.copy(eyeKm).divideScalar(p.radiusKm);this.camera.quaternion.copy(this.shipCamera.quaternion);this.camera.up.copy(this.shipCamera.up);this.camera.updateMatrixWorld(true);
      let maxExtent=500,minExtent=Infinity;
      for(const m of this.bodyModels.values()){
        const position=this.lighting.positions.get(m.body.id);if(!position){m.group.visible=false;continue;}m.group.visible=true;
        m.group.position.copy(position).sub(this.centerKm).divideScalar(p.radiusKm);m.group.scale.setScalar(m.body.radius/p.radiusKm);
        const relative=m.body.parent?P.relative(m.body,ms,this.byId.get(m.body.parent)):null,orientation=P.basis(m.body,ms,relative);m.axis.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(...orientation.map(v=>new T.Vector3(...v))));
        if(m.body.id!==body.id){const ds=m.group.position.distanceTo(this.camera.position),edge=m.body.radius/p.radiusKm*(m.body.ring?.[1]||1);maxExtent=Math.max(maxExtent,ds+edge);minExtent=Math.min(minExtent,Math.max(.01,ds-edge));}
      }
      const observerSun=solar.sun.clone().sub(eyeKm),sunDirection=observerSun.clone().normalize(),shell=maxExtent*4;
      this.sunDisc.position.copy(this.camera.position).addScaledVector(sunDirection,shell);this.sunDisc.scale.setScalar(shell*solar.sunRadius/observerSun.length());
      this.spaceCamera.copy(this.camera);this.spaceCamera.near=Number.isFinite(minExtent)?Math.max(.001,minExtent*.1):.1;this.spaceCamera.far=shell*1.2;this.spaceCamera.updateProjectionMatrix();this.spaceCamera.updateMatrixWorld(true);
      this.scene.updateMatrixWorld(true);this.spaceScene.updateMatrixWorld(true);this.shipScene.updateMatrixWorld(true);
      for(const m of this.bodyModels.values())if(m.group.visible){m.group.traverse(node=>{if(node.isMesh&&node.userData.solarLighting){this.lighting.updateMesh(node,m.body,this.camera);if(node.material.uniforms?.sunDirectionView)node.material.uniforms.sunDirectionView.value.copy(this.lighting.state(m.body).direction).transformDirection(this.camera.matrixWorldInverse);}});m.nightLights?.update(new T.Vector3(),true,now);}
      const occluders=[{id:body.id,position:new T.Vector3(),radius:p.radiusKm},...this.neighbors.map(b=>({id:b.id,position:this.lighting.positions.get(b.id)?.clone().sub(this.centerKm),radius:b.radius})).filter(b=>b.position)];
      const visibility=root.PlanetarySolarLighting.visibility(solar.sun,solar.sunRadius,occluders,point);this.shipLight.position.copy(sunDirection).multiplyScalar(this.vehicle==='iss'?240:50);this.shipLight.intensity=3.3*visibility;this.shipAmbient.intensity=.1+.22*visibility;if(iss)this.shipScene.environment=this.craft.reflection(this.renderer,radial,sunDirection,p.orbitRadiusKm,ms);
      this.companionStates=this.neighbors.map(b=>{const position=this.lighting.positions.get(b.id)?.clone().sub(this.centerKm);if(!position)return null;const direction=position.clone().sub(eyeKm),distance=direction.length(),projection=position.clone().divideScalar(p.radiusKm).project(this.spaceCamera),angle=2*Math.asin(Math.min(1,b.radius/distance))*180/Math.PI,toMain=eyeKm.clone().negate(),along=toMain.dot(direction)/distance,hidden=along>0&&along<distance&&toMain.lengthSq()-along*along<p.radiusKm*p.radiusKm;return {id:b.id,name:b.name,radiusKm:b.radius,distanceKm:distance,angularDiameterDegrees:angle,positionKm:position.toArray(),direction:direction.normalize().toArray(),screen:{x:(projection.x+1)*this.width/2,y:(1-projection.y)*this.height/2},inView:projection.z>=-1&&projection.z<=1&&Math.abs(projection.x)<=1&&Math.abs(projection.y)<=1,occludedByTarget:hidden,surfacePhase:(1+this.lighting.state(b).direction.dot(eyeKm.clone().sub(position).normalize()))/2};}).filter(Boolean);
      this.preferredCompanion=body.parent||this.companionStates.slice().sort((a,b)=>b.angularDiameterDegrees-a.angularDiameterDegrees)[0]?.id;
      this.renderer.setRenderTarget(null);this.renderer.clear();this.renderer.render(this.spaceScene,this.spaceCamera);this.renderer.clearDepth();this.renderer.render(this.scene,this.camera);this.renderer.clearDepth();this.renderer.render(this.shipScene,this.shipCamera);
      const flare=this.paintFlare(observerSun,sunDirection,eyeKm,solar,occluders);
      if(this.earthLabels)this.earthLabels.update({model:this.bodyModel,camera:this.camera,sun:solar.direction,data:iss?this.issData:this.earthTrack(ms,phase,p.periodSeconds),ms,width:this.width,height:this.height,trackWindowMilliseconds:iss?360000:p.periodSeconds*1000/15,trackKey:iss?null:this.plane.route+':'+this.mode+':'+Math.floor(cycles*180),reserved:this.groundTrack?.markerReservation({model:this.bodyModel,camera:this.camera,iss,width:this.width,height:this.height})||[]});
      if(this.surfaceLabels){this.bodyLabels.craftBox(this.craft.group,this.shipCamera,this.width,this.height);this.surfaceLabels.update({model:this.bodyModel,camera:this.camera,sun:solar.direction,data:this.earthTrack(ms,phase,p.periodSeconds),ms,width:this.width,height:this.height,trackWindowMilliseconds:p.periodSeconds*1000/15,trackKey:body.id+':'+this.mode+':'+Math.floor(cycles*180),minimumAngularRadius:70,reserved:this.bodyLabels.projectedShipBoxes});}
      this.bodyLabels.update({models:this.bodyModels,primary:body.id,vehicle:this.vehicle,sun:this.sunDisc,camera:this.spaceCamera,craft:this.craft.group,shipCamera:this.shipCamera,width:this.width,height:this.height,craftBoxReady:!!this.surfaceLabels,occupied:[...(this.earthLabels?.boxes||[]),...(this.surfaceLabels?.boxes||[])]});
      if(this.groundTrack?.enabled){const occupied=[...(this.earthLabels?.boxes||[]),...this.bodyLabels.visible.map(l=>({left:l.x-Math.max(24,l.name.length*3.2+8),right:l.x+Math.max(24,l.name.length*3.2+8),top:l.y-18,bottom:l.y+5}))];this.groundTrack.update({model:this.bodyModel,camera:this.camera,data:this.issData,iss,ms,now,width:this.width,height:this.height,occupied,craftPolygons:this.bodyLabels.projectedShipPolygons});}
      const remaining=p.periodSeconds*(1-loop),solarAltitude=Math.asin(clamp(radial.dot(solar.direction),-1,1))*180/Math.PI,localRadial=radial.clone().applyQuaternion(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(...basis.map(v=>new T.Vector3(...v)))).invert());this.state={active:true,version:5,vehicle:this.vehicle,clockSource:"device",timeZone:this.localTime.zone,route:this.plane.route,routeInclinationDegrees:this.plane.inclinationDegrees,cameraRollDegrees:this.cameraRoll*180/Math.PI,cameraRollTargetDegrees:this.goalRoll*180/Math.PI,subpoint:{latitude:Math.asin(clamp(localRadial.y,-1,1))*180/Math.PI,longitude:Math.atan2(-localRadial.z,localRadial.x)*180/Math.PI},surfaceSolarAltitudeDegrees:solarAltitude,body:body.id,mode:this.mode,elapsedSeconds:seconds,orbitCycles:cycles,loopSeconds:loop*p.periodSeconds,remainingSeconds:remaining,parameters:p,phase,radial:radial.toArray(),shipPositionKm:point.toArray(),cameraPositionMeters:offset.toArray(),cameraQuaternion:this.camera.quaternion.toArray(),craftQuaternion:attitude.toArray(),surfaceSolarCosine:radial.dot(solar.direction),craftSunVisibility:visibility,texturePending:this.pending,textureFailures:this.textureFailures.slice(),companions:this.companionStates,bodyLabels:this.bodyLabels.visible,surfaceLabels:this.surfaceLabels?.visible||[],groundTrack:this.groundTrack?.state||{enabled:false},flare,background:'black',utc:ms,clockRate:1};
      if(iss){Object.assign(this.state,{trackingAvailable:true,subpoint:{latitude:iss.latitude,longitude:iss.longitude},remainingSeconds:iss.remainingSeconds,iss:{source:iss.source,created:iss.created,ageHours:iss.ageHours,positionJ2000Km:iss.position,velocityJ2000KmS:iss.velocity,altitudeKm:iss.altitudeKm,visualAltitudeKm:iss.visualAltitudeKm,visualPositionKm:iss.displayPoint.toArray(),speedKmS:iss.speedKmS,modelReady:this.craft.group.userData.modelReady,dimensionsMeters:this.craft.group.userData.dimensionsMeters,region:this.issRegion}});}
      if(!this.lastHud||now-this.lastHud>150){this.lastHud=now;this.clockHud(now,ms);this.$('flyover-remaining').textContent=clockText(remaining);const cosine=this.state.surfaceSolarCosine;this.$('flyover-light').textContent=body.id==='earth'?(solarAltitude>0?'Lado diurno':solarAltitude>-6?'Crepúsculo':'Lado nocturno'):(Math.abs(cosine)<.01745?'Cruzando el terminador':cosine>0?'Lado diurno':'Lado nocturno');this.$('flyover-light').dataset.night=String(cosine<0);const companion=this.companionStates.find(b=>b.id===this.preferredCompanion);this.$('flyover-companion').hidden=!companion;if(companion)this.$('flyover-companion').textContent='Mirar hacia '+companion.name;if(iss)this.updateISSHud(iss);this.renderMusic();}
    }
    paintFlare(observerSun,direction,eye,solar,occluders){
      const settings=this.sunSettings(),facing=new T.Vector3(0,0,-1).applyQuaternion(this.camera.quaternion).dot(direction),distanceAu=observerSun.length()/P.AU,position=this.camera.position.clone().add(direction).project(this.camera),inView=position.z>=-1&&Math.abs(position.x)<=1&&Math.abs(position.y)<=1;
      const visibility=root.PlanetarySolarLighting.visibility(solar.sun,solar.sunRadius,occluders,eye);let strength=settings.enabled&&inView?root.Visuals.flareStrength(distanceAu,facing)*settings.gain*visibility:0;
      let shipOccluded=false;if(strength>0){const ray=new T.Raycaster(this.shipCamera.position,direction,0,this.vehicle==='iss'?800:100);shipOccluded=ray.intersectObject(this.craft.group,true).length>0;if(shipOccluded)strength=0;}
      const ctx=this.glare.getContext('2d'),dpr=this.glare.width/this.width;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,this.width,this.height);const radius=Math.max(90,Math.min(260,Math.min(this.width,this.height)*.22*(.85+.25*Math.sqrt(strength))));
      if(strength>.0001)root.Visuals.paintFlare(ctx,(position.x+1)*this.width/2,(1-position.y)*this.height/2,radius,strength);
      return {strength,visibility,shipOccluded,inView,distanceAu,alignmentCos:facing};
    }
    showMusic(open){if(open&&!matchMedia('(pointer:coarse)').matches)this.showGroundOptions(false);this.$('flyover-music-panel').hidden=!open;this.$('flyover-music-toggle').setAttribute('aria-expanded',String(open));if(open)this.renderMusic();}
    renderMusic(){if(!this.music)return;const state=this.music.getState();this.$('flyover-music-toggle').classList.toggle('music-playing',state.enabled);this.$('flyover-music-toggle').title=state.title+' · '+state.artist;this.$('flyover-music-title').textContent=state.title+' · '+state.artist;this.$('flyover-music-play').textContent=this.music.wantPlay?'Pausar':'Reproducir';this.$('flyover-music-play').setAttribute('aria-pressed',String(this.music.wantPlay));this.$('flyover-music-mute').textContent=state.muted?'Activar sonido':'Silenciar';this.$('flyover-music-mute').setAttribute('aria-pressed',String(state.muted));if(document.activeElement!==this.$('flyover-music-volume'))this.$('flyover-music-volume').value=String(Math.round(state.volume*100));}
    getState(){return this.active?this.state||{active:true,body:this.body?.id}:{active:false};}
    close(keepFullscreen=false){
      if(!this.active)return;if(!keepFullscreen&&this.ownsFullscreen)this.leaveFullscreen();this.active=false;this.showGroundOptions(false);this.generation++;this.pointer=null;this.releaseRoll();this.showMusic(false);this.dialog.close();document.body.classList.remove('flyover-active');if(this.pool)this.pool.queue=[];
      this.earthLabels?.dispose();this.earthLabels=null;this.surfaceLabels?.dispose();this.surfaceLabels=null;this.bodyLabels?.dispose();this.bodyLabels=null;this.groundTrack?.dispose();this.groundTrack=null;this.disposeBody();this.craft?.dispose();this.shipLight?.shadow?.map?.dispose();this.sunDisc?.geometry.dispose();this.sunDisc?.material.dispose();this.renderer?.dispose();this.renderer?.forceContextLoss();this.canvas?.remove();this.glare?.remove();this.renderer=null;this.craft=null;this.scene=this.spaceScene=this.shipScene=null;this.motion=this.lighting=null;this.lastWall=null;this.state=null;this.onClose();this.opener?.focus?.({preventScroll:true});
    }
    static parameters=parameters;
    static orbitPlane=orbitPlane;
    static earthRoutes=EARTH_ROUTES;
  }
  root.OrbitalFlyover=OrbitalFlyover;
})(globalThis);
