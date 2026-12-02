/* Reproductor MP3 local: lista continua, ambientes y atribución por pista. */
(function(root){
  "use strict";
  const TRACKS=Object.freeze([
  {
    "title": "Eternity",
    "file": "assets/audio/eternity.mp3",
    "artist": "Stellardrone",
    "mood": "Calma · inmensidad",
    "creditUrl": "https://stellardrone.bandcamp.com/album/light-years",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    "title": "Light Years",
    "file": "assets/audio/light-years.mp3",
    "artist": "Stellardrone",
    "mood": "Inspiración · exploración",
    "creditUrl": "https://stellardrone.bandcamp.com/album/light-years",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    "title": "Airglow",
    "file": "assets/audio/airglow.mp3",
    "artist": "Stellardrone",
    "mood": "Asombro · serenidad",
    "creditUrl": "https://stellardrone.bandcamp.com/album/light-years",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    "title": "Red Giant",
    "file": "assets/audio/red-giant.mp3",
    "artist": "Stellardrone",
    "mood": "Misterio · energía",
    "creditUrl": "https://stellardrone.bandcamp.com/album/light-years",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    "title": "In Time",
    "file": "assets/audio/in-time.mp3",
    "artist": "Stellardrone",
    "mood": "Introspección · calma",
    "creditUrl": "https://stellardrone.bandcamp.com/album/light-years",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    "title": "Cepheid",
    "file": "assets/audio/cepheid.mp3",
    "artist": "Stellardrone",
    "mood": "Curiosidad · viaje espacial",
    "creditUrl": "https://stellardrone.bandcamp.com/album/light-years",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    "title": "Celestial",
    "file": "assets/audio/celestial.mp3",
    "artist": "Scott Buckley",
    "mood": "Asombro · emoción",
    "creditUrl": "https://www.scottbuckley.com.au/library/celestial/",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    "title": "Comet Halley",
    "file": "assets/audio/comet-halley.mp3",
    "artist": "Stellardrone",
    "mood": "Movimiento · descubrimiento",
    "creditUrl": "https://stellardrone.bandcamp.com/album/light-years",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    "title": "A Kind Of Hope",
    "file": "assets/audio/a-kind-of-hope.mp3",
    "artist": "Scott Buckley",
    "mood": "Esperanza · inspiración",
    "creditUrl": "https://www.scottbuckley.com.au/library/a-kind-of-hope/",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    "title": "Ultra Deep Field",
    "file": "assets/audio/ultra-deep-field.mp3",
    "artist": "Stellardrone",
    "mood": "Relajación · profundidad",
    "creditUrl": "https://stellardrone.bandcamp.com/album/light-years",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    "title": "Signal to Noise",
    "file": "assets/audio/signal-to-noise.mp3",
    "artist": "Scott Buckley",
    "mood": "Misterio · reflexión",
    "creditUrl": "https://www.scottbuckley.com.au/library/signal-to-noise/",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    "title": "Ascension",
    "file": "assets/audio/ascension.mp3",
    "artist": "Scott Buckley",
    "mood": "Superación · impulso",
    "creditUrl": "https://www.scottbuckley.com.au/library/ascension/",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    "title": "Messier 45",
    "file": "assets/audio/messier-45.mp3",
    "artist": "Stellardrone",
    "mood": "Serenidad · descanso",
    "creditUrl": "https://stellardrone.bandcamp.com/album/light-years",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    "title": "Hiraeth",
    "file": "assets/audio/hiraeth.mp3",
    "artist": "Scott Buckley",
    "mood": "Nostalgia · contemplación",
    "creditUrl": "https://www.scottbuckley.com.au/library/hiraeth/",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/"
  }
]);
  const time=value=>Number.isFinite(value)?Math.floor(value/60)+":"+String(Math.floor(value%60)).padStart(2,"0"):"0:00";
  class LocalMusic{
    constructor({root:host,onOpenControls=()=>{}}){
      this.host=host;this.audio=host.querySelector("audio");this.button=host.querySelector("#music-toggle");
      this.title=host.querySelector("#music-title");this.position=host.querySelector("#music-position");
      this.progress=host.querySelector("#music-progress");this.volumeInput=host.querySelector("#music-volume");
      this.status=host.querySelector("#music-status");this.index=0;this.wantPlay=false;this.generation=0;this.volume=.35;
      this.quick=document.getElementById("focus-music");this.quickToggle=document.getElementById("focus-music-toggle");this.onOpenControls=onOpenControls;
      this.quickToggle.addEventListener("click",()=>this.showControls(this.quick.hidden));
      document.getElementById("focus-music-prev").addEventListener("click",()=>this.select(this.index-1,this.wantPlay));
      document.getElementById("focus-music-next").addEventListener("click",()=>this.select(this.index+1,this.wantPlay));
      document.getElementById("focus-music-play").addEventListener("click",()=>this.wantPlay?this.pause():this.play());
      document.getElementById("focus-music-mute").addEventListener("click",()=>{this.audio.muted=!this.audio.muted;this.render();});
      document.addEventListener("pointerdown",event=>{if(!this.quick.contains(event.target)&&!this.quickToggle.contains(event.target))this.showControls(false);});
      document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!this.quick.hidden){this.showControls(false);this.quickToggle.focus({preventScroll:true});}});
      document.addEventListener("fullscreenchange",()=>this.showControls(false));
      try{const saved=localStorage.getItem("planetary-ambient-volume");if(saved!==null&&Number.isFinite(Number(saved)))this.volume=Math.max(0,Math.min(1,Number(saved)));}catch(_){}
      this.audio.volume=this.volume;this.volumeInput.value=String(Math.round(this.volume*100));
      this.button.addEventListener("click",()=>this.wantPlay?this.pause():this.play());
      host.querySelector("#music-prev").addEventListener("click",()=>this.select(this.index-1,this.wantPlay));
      host.querySelector("#music-next").addEventListener("click",()=>this.select(this.index+1,this.wantPlay));
      this.volumeInput.addEventListener("input",()=>this.setVolume(Number(this.volumeInput.value)/100));
      this.progress.addEventListener("input",()=>{if(Number.isFinite(this.audio.duration))this.audio.currentTime=this.audio.duration*Number(this.progress.value)/1000;});
      for(const name of ["timeupdate","durationchange","loadedmetadata"])this.audio.addEventListener(name,()=>this.renderProgress());
      this.audio.addEventListener("playing",()=>{if(this.wantPlay){this.status.textContent="Reproduciendo · MP3 local";this.render();}else this.audio.pause();});
      this.audio.addEventListener("waiting",()=>{if(this.wantPlay)this.status.textContent="Cargando audio…";});
      this.audio.addEventListener("ended",()=>{if(this.wantPlay&&this.audio.ended)this.select(this.index+1,true);});
      this.audio.addEventListener("error",()=>{
        if(!this.audio.error)return;this.generation++;this.wantPlay=false;this.audio.pause();
        this.status.textContent="No se pudo cargar esta pista. Podés reintentar o pasar a la siguiente.";this.render();
      });
      root.addEventListener("pagehide",()=>this.pause());
      this.render();this.renderProgress();
    }
    select(index,resume=false){
      this.generation++;this.audio.pause();this.wantPlay=false;
      this.index=((index%TRACKS.length)+TRACKS.length)%TRACKS.length;
      this.audio.preload="metadata";this.audio.src=new URL(TRACKS[this.index].file,document.baseURI).href;this.audio.load();
      this.status.textContent="En pausa · MP3 local";this.render();this.renderProgress();
      if(resume)this.play();
    }
    async play(){
      if(!this.audio.getAttribute("src"))this.select(this.index,false);
      const generation=++this.generation;this.wantPlay=true;this.status.textContent="Cargando audio…";this.render();
      try{
        await this.audio.play();
        if(generation!==this.generation)return;
        this.status.textContent="Reproduciendo · MP3 local";this.render();
      }catch(error){
        if(generation!==this.generation)return;
        this.wantPlay=false;
        this.status.textContent=error.name==="NotAllowedError"?"Tocá reproducir para iniciar la música.":"No se pudo iniciar esta pista. Probá de nuevo o pasá a la siguiente.";
        this.render();
      }
    }
    pause(){this.generation++;this.wantPlay=false;this.audio.pause();this.status.textContent="En pausa · MP3 local";this.render();}
    setVolume(value){
      if(!Number.isFinite(value))return;
      this.volume=Math.max(0,Math.min(1,value));this.audio.volume=this.volume;this.audio.muted=false;this.volumeInput.value=String(Math.round(this.volume*100));
      try{localStorage.setItem("planetary-ambient-volume",String(this.volume));}catch(_){}
      this.render();
    }
    setMuted(muted){this.audio.muted=!!muted;this.render();}
    showControls(open){this.quick.hidden=!open;this.quickToggle.setAttribute("aria-expanded",String(open));if(open)this.onOpenControls();}
    render(){
      const track=TRACKS[this.index];
      this.title.textContent=track.title;this.position.textContent=(this.index+1)+" / "+TRACKS.length;
      this.host.querySelector("#music-mood").textContent=track.mood;
      const credit=this.host.querySelector("#music-credit-artist"),license=this.host.querySelector("#music-credit-license");
      credit.textContent=track.title+" — "+track.artist;credit.href=track.creditUrl;
      license.textContent=track.license;license.href=track.licenseUrl;
      this.button.textContent=this.wantPlay?"Pausar":"Reproducir";this.button.setAttribute("aria-pressed",String(this.wantPlay));
      this.host.querySelector("#music-volume-value").value=Math.round(this.volume*100)+" %";
      const quickTitle=document.getElementById("focus-music-title");quickTitle.textContent=track.title+" · "+track.artist;quickTitle.title=quickTitle.textContent+" · "+track.mood;
      const quickPlay=document.getElementById("focus-music-play"),mute=document.getElementById("focus-music-mute"),muted=this.audio.muted;
      quickPlay.setAttribute("aria-label",this.wantPlay?"Pausar música":"Reproducir música");quickPlay.title=this.wantPlay?"Pausar":"Reproducir";
      quickPlay.querySelector("[data-play]").toggleAttribute("hidden",this.wantPlay);quickPlay.querySelector("[data-pause]").toggleAttribute("hidden",!this.wantPlay);
      quickPlay.setAttribute("aria-pressed",String(this.wantPlay));mute.setAttribute("aria-pressed",String(muted));
      mute.setAttribute("aria-label",muted?"Activar sonido":"Silenciar música");mute.title=muted?"Activar sonido":"Silenciar";
      mute.querySelector("[data-sound]").toggleAttribute("hidden",muted);mute.querySelector("[data-muted]").toggleAttribute("hidden",!muted);
      this.quickToggle.classList.toggle("music-playing",this.wantPlay&&!muted);this.quickToggle.title=track.title+" · "+track.artist+(muted?" · silenciada":this.wantPlay?" · reproduciendo":" · en pausa");
    }
    renderProgress(){
      const duration=this.audio.duration,current=this.audio.currentTime;
      this.progress.disabled=!Number.isFinite(duration)||duration<=0;
      this.progress.value=String(Number.isFinite(duration)&&duration>0?Math.round(current/duration*1000):0);
      this.host.querySelector("#music-elapsed").textContent=time(current);
      this.host.querySelector("#music-duration").textContent=time(duration);
    }
    getState(){return {source:"local",enabled:this.wantPlay&&!this.audio.paused,currentTrack:this.index,title:TRACKS[this.index].title,artist:TRACKS[this.index].artist,mood:TRACKS[this.index].mood,tracks:TRACKS.length,volume:this.volume,muted:this.audio.muted,currentTime:this.audio.currentTime,duration:Number.isFinite(this.audio.duration)?this.audio.duration:null,readyState:this.audio.readyState,paused:this.audio.paused};}
  }
  root.PlanetaryAmbientMusic=LocalMusic;
})(window);
