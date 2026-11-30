/* Créditos cinematográficos: recorrido del mismo simulador y atribuciones completas. */
(function(root){
 "use strict";
 const $=id=>document.getElementById(id),T=root.THREE;
 const itinerary=["neptune","uranus","saturn","jupiter","mars","earth","venus","mercury","sun"];
 const time=ms=>Math.floor(ms/60000)+":"+String(Math.floor(ms/1000)%60).padStart(2,"0");
 const link=(label,url)=>{const a=document.createElement("a");a.textContent=label;a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;};
 class Credits{
  constructor({music,onStart,onPose,onClose,mobile=false}){
   this.music=music;this.onStart=onStart;this.onPose=onPose;this.onClose=onClose;this.mobile=mobile;this.active=false;this.duration=105000;this.data=null;this.generation=0;this.elapsed=0;this.finished=false;
   this.card=$("scene-card");this.overlay=$("credits-overlay");this.roll=$("credits-roll");this.text=$("credits-text");this.audio=$("credits-audio");this.dialog=$("credits-sources-dialog");this.status=$("credits-audio-status");
   for(const id of ["show-credits","footer-credits"])$(id).addEventListener("click",()=>this.open());
   $("credits-close").addEventListener("click",()=>this.close());$("credits-pause").addEventListener("click",()=>this.togglePause());$("credits-replay").addEventListener("click",()=>this.restart());
   $("credits-mute").addEventListener("click",()=>{if(this.audio.paused&&!this.finished){this.audio.muted=false;this.playAudio();}else this.audio.muted=!this.audio.muted;this.renderButtons();});
   $("credits-sources").addEventListener("click",()=>this.showSources());$("credits-sources-close").addEventListener("click",()=>this.dialog.close());
   this.dialog.addEventListener("close",()=>{if(this.active){this.paused=this.catalogWasPaused;this.lastWall=performance.now();this.renderButtons();$("credits-sources").focus({preventScroll:true});}});
   this.audio.addEventListener("playing",()=>{this.status.textContent="Eternity · Stellardrone";this.renderButtons();});this.audio.addEventListener("error",()=>{if(this.active)this.status.textContent="No se pudo iniciar la música. Tocá el botón de sonido para reintentar.";});
   document.addEventListener("keydown",event=>{
    if(!this.active||this.dialog.open)return;
    if(event.key==="Escape"){event.preventDefault();event.stopImmediatePropagation();this.close();return;}
    if(event.key==="Tab"){
     const h=innerHeight,items=[...this.overlay.querySelectorAll('button:not([disabled]),a[href]')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.top>=0&&r.bottom<=h;});
     if(!items.length)return;const first=items[0],last=items[items.length-1];
     if(event.shiftKey&&document.activeElement===first){last.focus();event.preventDefault();}else if(!event.shiftKey&&document.activeElement===last){first.focus();event.preventDefault();}
    }else if(!event.target.closest('button,a,input,select,dialog'))event.stopImmediatePropagation();
   },true);
   document.addEventListener("visibilitychange",()=>{if(!this.active)return;if(document.hidden){this.hiddenAudioPlaying=!this.audio.paused;this.audio.pause();}else{this.lastWall=performance.now();if(this.hiddenAudioPlaying&&!this.finished)this.playAudio();}});
  }
  creator(){
   const section=document.createElement("section");section.className="credits-creator";
   const small=document.createElement("p");small.textContent="AUTOR:";const name=document.createElement("h1");name.textContent="FacuSecX";section.append(small,name,link("github.com/FacuSecX","https://github.com/FacuSecX"));return section;
  }
  async load(){
   if(!this.data){const response=await fetch(new URL("credits-data.json?v=c882d934c7fb",document.baseURI));if(!response.ok)throw Error("credits unavailable");this.data=await response.json();}
   return this.data;
  }
  open(){
   if(this.active)return;this.returnFocus=document.activeElement;this.active=true;this.generation++;const generation=this.generation;this.elapsed=0;this.finished=false;this.loading=true;this.manual=matchMedia("(prefers-reduced-motion:reduce)").matches;this.paused=this.manual;this.lastWall=performance.now();
   this.savedMusic={...this.music.getState(),enabled:this.music.wantPlay};this.music.pause();this.music.showControls(false);this.baseVolume=this.savedMusic.volume;this.audio.volume=this.baseVolume;this.audio.muted=this.savedMusic.muted;this.audio.src=new URL("assets/audio/eternity.mp3",document.baseURI).href;
   this.overlay.hidden=false;this.card.classList.add("credits-mode");document.body.classList.add("showing-credits");this.card.classList.toggle("credits-manual",this.manual);this.text.replaceChildren(this.creator());$("credits-end").hidden=true;$("credits-sources").disabled=true;this.overlay.setAttribute("aria-busy","true");this.onStart();this.playAudio();this.renderButtons();$("credits-close").focus({preventScroll:true});
   this.load().then(data=>{if(!this.active||generation!==this.generation)return;this.buildRoll(data);this.loading=false;this.lastWall=performance.now();$("credits-sources").disabled=false;this.overlay.setAttribute("aria-busy","false");}).catch(()=>{if(this.active&&generation===this.generation){this.loading=false;this.lastWall=performance.now();this.status.textContent="No se pudieron cargar todas las fuentes. Podés volver a intentarlo.";}});
  }
  buildRoll(data){
   this.text.replaceChildren(this.creator());
   for(const item of data.sections){const section=document.createElement("section"),heading=document.createElement("h2");heading.textContent=item.title;section.append(heading);for(const value of item.lines||[]){const p=document.createElement("p");p.textContent=value;section.append(p);}const links=document.createElement("div");links.className="credits-links";for(const [label,url] of item.links||[])links.append(link(label,url));section.append(links);this.text.append(section);}
  }
  playAudio(){this.audio.play().catch(()=>{if(this.active){this.status.textContent="Tocá el botón de sonido para iniciar Eternity.";this.renderButtons();}});}
  togglePause(){if(this.manual){this.manual=false;this.paused=false;this.card.classList.remove("credits-manual");}else this.paused=!this.paused;this.lastWall=performance.now();this.renderButtons();}
  restart(){this.elapsed=0;this.finished=false;this.paused=false;this.manual=false;this.card.classList.remove("credits-manual");this.lastWall=performance.now();this.audio.currentTime=0;this.audio.volume=this.baseVolume;this.playAudio();$("credits-end").hidden=true;this.renderButtons();}
  frame(now){
   if(!this.active)return;const delta=Math.max(0,now-this.lastWall);this.lastWall=now;if(!this.paused&&!this.loading&&!this.finished)this.elapsed=Math.min(this.duration,this.elapsed+delta);
   const progress=this.elapsed/this.duration,index=Math.min(itinerary.length-1,Math.floor(progress*itinerary.length)),phase=Math.min(1,progress*itinerary.length-index),travel=index<itinerary.length-1&&phase>.6?(phase-.6)/.4:0;
   const approach=Math.min(1,phase/.6),angle=.6*approach*approach*(3-2*approach);
   this.pose={current:itinerary[index],next:itinerary[Math.min(index+1,itinerary.length-1)],zoom:approach,travel,angle};this.onPose(this.pose);
   if(!this.manual){const h=this.roll.clientHeight,start=h*.4,end=-this.text.scrollHeight-70,t=Math.max(0,(this.elapsed-3000)/(this.duration-3000));this.text.style.transform=`translateY(${start+(end-start)*t}px)`;}
   $("credits-progress").value=progress;$("credits-time").textContent=time(this.elapsed)+" / "+time(this.duration);
   if(!this.finished&&this.elapsed>=this.duration){this.finished=true;this.audio.pause();$("credits-end").hidden=false;this.renderButtons();}
   if(!this.finished)this.audio.volume=this.baseVolume*Math.min(1,Math.max(0,(this.duration-this.elapsed)/3000));
  }
  renderButtons(){
   $("credits-pause").setAttribute("aria-pressed",String(this.paused));$("credits-pause").setAttribute("aria-label",this.manual?"Iniciar recorrido":this.paused?"Continuar créditos":"Pausar créditos");$("credits-pause").title=$("credits-pause").getAttribute("aria-label");$("credits-pause").textContent=this.paused?"▶":"Ⅱ";$("credits-pause").disabled=this.finished;
   const silent=this.audio.muted;$("credits-mute").setAttribute("aria-pressed",String(silent));$("credits-mute").setAttribute("aria-label",this.audio.paused&&!this.finished?"Reproducir Eternity":silent?"Activar música":"Silenciar música");$("credits-mute").title=$("credits-mute").getAttribute("aria-label");$("credits-mute").classList.toggle("muted",silent);$("credits-replay").hidden=!this.finished;
  }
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
  close(){
   if(!this.active)return;if(this.dialog.open)this.dialog.close();this.active=false;this.generation++;this.audio.pause();this.audio.removeAttribute("src");this.audio.load();this.overlay.hidden=true;this.card.classList.remove("credits-mode","credits-manual");document.body.classList.remove("showing-credits");this.onClose();if(this.savedMusic.enabled)this.music.play();this.returnFocus?.focus({preventScroll:true});
  }
  getState(){return {active:this.active,paused:this.paused,manual:this.manual,elapsed:this.elapsed,duration:this.duration,finished:this.finished,loading:this.loading,pose:this.pose||null,music:{title:"Eternity",artist:"Stellardrone",playing:!this.audio.paused,muted:this.audio.muted},catalog:{photos:this.data?.photos.length||0,surfaces:this.data?.surfaces.length||0,documents:this.data?.documents.length||0}};}
 }
 root.PlanetaryCredits=Credits;
})(globalThis);
