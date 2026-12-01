/* Cinematic credits: continuous roll, prepared textures, and a shared picture/audio fade. */
(function(root){
 "use strict";
 const $=id=>document.getElementById(id),clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>{const t=clamp(n);return t*t*(3-2*t);};
 const link=(label,url)=>{const a=document.createElement("a");a.textContent=label;a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;};
 class Credits{
  constructor({music,onStart,onPose,onClose,mobile=false}){
   this.music=music;this.onStart=onStart;this.onPose=onPose;this.onClose=onClose;this.mobile=mobile;this.active=false;this.duration=123000;this.tourDuration=105000;this.data=null;this.generation=0;this.elapsed=0;this.finished=false;
   this.card=$("scene-card");this.overlay=$("credits-overlay");this.roll=$("credits-roll");this.text=$("credits-text");this.audio=$("credits-audio");this.dialog=$("credits-sources-dialog");this.status=$("credits-audio-status");this.end=$("credits-end");this.trace=this.end.querySelector(".credits-heart-trace");this.fade=$("credits-fade");
   for(const id of ["show-credits","footer-credits"])$(id).addEventListener("click",()=>this.open());
   $("credits-close").addEventListener("click",()=>this.close());$("credits-start").addEventListener("click",()=>this.startMotion());
   $("credits-sources").addEventListener("click",()=>this.showSources());$("credits-sources-close").addEventListener("click",()=>this.dialog.close());
   this.dialog.addEventListener("close",()=>{if(this.active){this.paused=this.catalogWasPaused;this.lastWall=performance.now();this.renderButtons();$("credits-sources").focus({preventScroll:true});}});
   this.audio.addEventListener("playing",()=>{this.status.textContent="Eternity \u00b7 Stellardrone";});
   document.addEventListener("keydown",event=>{
    if(!this.active||this.dialog.open)return;
    if(event.key==="Escape"){event.preventDefault();event.stopImmediatePropagation();this.close();return;}
    if(event.key==="Tab"){
     const h=innerHeight,items=[...this.overlay.querySelectorAll('button:not([disabled]),a[href]')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.top>=0&&r.bottom<=h;});
     if(!items.length)return;const first=items[0],last=items[items.length-1];
     if(event.shiftKey&&document.activeElement===first){last.focus();event.preventDefault();}else if(!event.shiftKey&&document.activeElement===last){first.focus();event.preventDefault();}
    }else if(!event.target.closest('button,a,input,select,dialog'))event.stopImmediatePropagation();
   },true);
   for(const name of ["fullscreenchange","webkitfullscreenchange"])document.addEventListener(name,()=>{const full=document.fullscreenElement||document.webkitFullscreenElement;if(full===this.card)this.enteredNative=true;else if(this.active&&this.enteredNative&&!this.closingFullscreen)this.close();});
   document.addEventListener("visibilitychange",()=>{if(!this.active)return;if(document.hidden){this.hiddenAudioPlaying=!this.audio.paused;this.audio.pause();}else{this.lastWall=performance.now();if(this.hiddenAudioPlaying)this.playAudio();}});
  }
  creator(){
   const section=document.createElement("section");section.className="credits-creator";
   const small=document.createElement("p");small.textContent="AUTOR:";const name=document.createElement("h1");name.textContent="FacuSecX";section.append(small,name,link("github.com/FacuSecX","https://github.com/FacuSecX"));return section;
  }
  async load(){
   if(!this.data){const response=await fetch(new URL("credits-data.json?v=712aa2085e7f",document.baseURI));if(!response.ok)throw Error("credits unavailable");this.data=await response.json();}
   return this.data;
  }
  setVolume(factor){this.volumeFactor=clamp(factor);if(this.audioGain){this.audio.volume=1;this.audioGain.gain.value=this.baseVolume*this.volumeFactor;}else this.audio.volume=this.baseVolume*this.volumeFactor;}
  prepareAudio(){
   try{const Context=root.AudioContext||root.webkitAudioContext;if(Context&&!this.audioContext){this.audioContext=new Context();this.audioSource=this.audioContext.createMediaElementSource(this.audio);this.audioGain=this.audioContext.createGain();this.audioSource.connect(this.audioGain);this.audioGain.connect(this.audioContext.destination);}this.audioContext?.resume().catch(()=>{});}catch(_){}
   this.setVolume(1);
  }
  open(){
   if(this.active||this.closingFullscreen)return;this.returnFocus=document.activeElement;this.active=true;this.generation++;const generation=this.generation;this.elapsed=0;this.finished=false;this.enteredNative=(document.fullscreenElement||document.webkitFullscreenElement)===this.card;this.loading=true;this.manual=matchMedia("(prefers-reduced-motion:reduce)").matches;this.paused=this.manual;this.lastWall=performance.now();
   this.returnAnimation?.cancel();this.overlay.append(this.fade);this.fade.hidden=false;this.fade.style.opacity="0";this.end.hidden=true;this.trace.style.strokeDashoffset="1";this.text.style.opacity="1";
   this.savedMusic=this.music.getState();this.music.pause();this.music.showControls(false);this.baseVolume=this.savedMusic.volume;this.audio.muted=this.savedMusic.muted;this.audio.src=new URL("assets/audio/eternity.mp3",document.baseURI).href;this.prepareAudio();
   this.overlay.hidden=false;this.card.classList.add("credits-mode","credits-preparing");document.body.classList.add("showing-credits");this.card.classList.toggle("credits-manual",this.manual);this.text.replaceChildren(this.creator());$("credits-sources").disabled=true;this.overlay.setAttribute("aria-busy","true");
   // Request native full screen directly from the user's click; the fixed layout is the fallback.
   if(!document.fullscreenElement&&!document.webkitFullscreenElement){try{const entered=this.card.requestFullscreen?.({navigationUI:"hide"})||this.card.webkitRequestFullscreen?.();entered?.catch(()=>{});}catch(_){}}
   const plan=this.onStart()||{};this.tourDuration=plan.duration||105000;this.duration=this.tourDuration+18000;this.playAudio();this.renderButtons();$("credits-close").focus({preventScroll:true});
   Promise.all([this.load(),plan.ready]).then(([data])=>{if(!this.active||generation!==this.generation)return;this.buildRoll(data);this.loading=false;this.lastWall=performance.now();this.card.classList.remove("credits-preparing");$("credits-sources").disabled=false;this.overlay.setAttribute("aria-busy","false");}).catch(()=>{if(this.active&&generation===this.generation){this.buildRoll({sections:[]});this.loading=false;this.lastWall=performance.now();this.card.classList.remove("credits-preparing");}});
  }
  buildRoll(data){
   this.text.replaceChildren(this.creator());
   for(const item of data.sections){if(item.title==="Gracias por explorar")continue;const section=document.createElement("section"),heading=document.createElement("h2");heading.textContent=item.title;section.append(heading);for(const value of item.lines||[]){const p=document.createElement("p");p.textContent=value;section.append(p);}const links=document.createElement("div");links.className="credits-links";for(const [label,url] of item.links||[])links.append(link(label,url));section.append(links);this.text.append(section);}
   this.end.hidden=false;this.text.append(this.end);
  }
  playAudio(){this.audioContext?.resume().catch(()=>{});this.audio.play().catch(()=>{if(this.active)this.status.textContent="No se pudo iniciar Eternity.";});}
  startMotion(){this.manual=false;this.paused=false;this.card.classList.remove("credits-manual");this.lastWall=performance.now();this.renderButtons();}
  frame(now){
   if(!this.active)return;const delta=Math.min(80,Math.max(0,now-this.lastWall));this.lastWall=now;if(!this.paused&&!this.loading&&!this.finished)this.elapsed=Math.min(this.duration,this.elapsed+delta);
   const progress=Math.min(1,this.elapsed/this.tourDuration),closing=Math.max(0,this.elapsed-this.tourDuration);
   this.pose=this.onPose({progress,closing});
   if(!this.manual){const h=this.roll.clientHeight,start=h*.4,end=h*.5-this.end.offsetTop-this.end.offsetHeight*.5,t=root.PlanetaryCreditsCameraTour.ease((this.elapsed-3000)/(this.tourDuration-3000),.035);this.text.style.transform=`translateY(${start+(end-start)*t}px)`;}
   const heart=smooth((closing-600)/3600),textOpacity=1-smooth((closing-5500)/2500),fade=smooth((closing-15000)/3000);
   this.trace.style.strokeDashoffset=String(1-heart);this.text.style.opacity=String(textOpacity);this.fade.style.opacity=String(fade);this.setVolume(1-fade);
   this.endingState={phase:closing<=0?"roll":closing<4200?"heart":closing<8000?"text":closing<15000?"galaxy":"fade",closing,heart,textOpacity,fade,volumeFactor:this.volumeFactor};
   if(!this.finished&&this.elapsed>=this.duration){this.finished=true;this.close(true);}
  }
  renderButtons(){$("credits-start").hidden=!this.manual;}
  bodyName(id){return root.Data.bodies.find(b=>b.id===id)?.name||root.Catalog.moons.find(m=>m.id===id||"m"+m.code===id)?.name||id;}
  record(parent,title,values){
   const article=document.createElement("article"),heading=document.createElement("h4");heading.textContent=title;article.append(heading);
   const visit=(key,value)=>{if(value==null)return;if(typeof value==="string"){if(/^https?:\/\//.test(value))article.append(link(/license/i.test(key)?"Licencia":/normal/i.test(key)?"Fuente del relieve":/field/i.test(key)?"Campo magnético":/credit|artist|author/i.test(key)?"Autor y atribución":"Fuente original",value));else{const p=document.createElement("p");p.textContent=value;article.append(p);}}else if(Array.isArray(value)){for(const item of value)visit(key,item);}else if(typeof value==="object"){for(const [k,v] of Object.entries(value))if(/credit|author|source|license|attribution|note|processing|relief|url|origin/i.test(k))visit(k,v);}};
   for(const [key,value] of Object.entries(values))visit(key,value);parent.append(article);
  }
  showSources(){
   if(!this.data)return;if(!this.catalogBuilt){
    const host=$("credits-source-list"),group=(label,count)=>{const details=document.createElement("details"),summary=document.createElement("summary");summary.textContent=label+(count?" ("+count+")":"");details.append(summary);host.append(details);return details;};
    const authors=group("Autor y programación");this.record(authors,"AUTOR: FacuSecX",{source:"https://github.com/FacuSecX",programmers:"Programadores: Facundo Salgado y Cesar Gutierrez"});
    let box=group("Fotografías y equipos de las misiones",this.data.photos.length);for(const p of this.data.photos)this.record(box,p.title,{mission:p.mission,date:p.dateLabel,credit:p.credit,accuracy:p.accuracy,source:p.source});
    box=group("Texturas de superficie, nubes y relieve",this.data.surfaces.length);for(const m of this.data.surfaces)this.record(box,this.bodyName(m.body),Object.fromEntries(Object.entries(m).filter(([k])=>k!=="body")));
    box=group("Mapas y derivados cartográficos",Object.keys(this.data.maps).length);for(const [id,m] of Object.entries(this.data.maps))this.record(box,this.bodyName(id),m);
    const tracks=this.data.audio.tracks||[];box=group("Música y licencias",tracks.length);for(const t of tracks)this.record(box,t.title,{...t,credit:"Música: "+t.artist});
    box=group("Auroras y observaciones",Object.keys(this.data.auroras.profiles).length);for(const a of Object.values(this.data.auroras.profiles))this.record(box,a.name,{spectrum:a.spectrum,location:a.location,source:a.source,fieldSource:a.fieldSource});
    box=group("Documentos de atribución y licencias",this.data.documents.length);for(const doc of this.data.documents){const item=document.createElement("details"),summary=document.createElement("summary"),pre=document.createElement("pre");summary.textContent=doc.title;pre.textContent=doc.text;item.append(summary,pre);box.append(item);}
    box=group("Datos y bibliografía completa");for(const [title,url] of this.data.datasets)box.append(link(title,url));this.catalogBuilt=true;
   }
   this.catalogWasPaused=this.paused;this.paused=true;this.lastWall=performance.now();this.dialog.showModal();this.renderButtons();
  }
  close(automatic=false){
   if(!this.active)return;if(this.dialog.open)this.dialog.close();this.active=false;this.closingFullscreen=true;const generation=++this.generation;this.setVolume(0);this.audio.pause();this.audio.removeAttribute("src");this.audio.load();this.audioContext?.suspend().catch(()=>{});this.music.pause();
   const finish=()=>{this.closingFullscreen=false;this.overlay.hidden=true;this.card.classList.remove("credits-mode","credits-manual","credits-preparing","maximized");document.body.classList.remove("showing-credits","scene-maximized");this.onClose();document.body.append(this.fade);this.returnFocus?.focus({preventScroll:true});
    if(automatic&&!matchMedia("(prefers-reduced-motion:reduce)").matches){this.returnAnimation=this.fade.animate([{opacity:1},{opacity:0}],{duration:700,easing:"ease-out",fill:"forwards"});this.returnAnimation.finished.then(()=>{if(generation===this.generation)this.fade.hidden=true;}).catch(()=>{});}else this.fade.hidden=true;
   };
   if(document.fullscreenElement||document.webkitFullscreenElement){try{const exited=document.exitFullscreen?.()||document.webkitExitFullscreen?.();if(exited?.then)exited.then(finish,finish);else finish();}catch(_){finish();}}else finish();
  }
  getState(){return {active:this.active,closingFullscreen:!!this.closingFullscreen,paused:this.paused,manual:this.manual,elapsed:this.elapsed,duration:this.duration,tourDuration:this.tourDuration,finished:this.finished,loading:this.loading,pose:this.pose||null,ending:this.endingState||null,music:{title:"Eternity",artist:"Stellardrone",playing:!this.audio.paused,muted:this.audio.muted,volumeFactor:this.volumeFactor},catalog:{photos:this.data?.photos.length||0,surfaces:this.data?.surfaces.length||0,documents:this.data?.documents.length||0}};}
 }
 root.PlanetaryCredits=Credits;
})(globalThis);
