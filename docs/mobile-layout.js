/* Adaptación móvil: controles únicos, reagrupados sin duplicar su estado. */
(function(){
 "use strict";
 const $=id=>document.getElementById(id),card=$("scene-card"),media=matchMedia("(max-width:900px), (pointer:coarse) and (max-width:1200px)"),slots=new Map(),groups=[];
 const definitions=[
  ["mobile-layers","Capas y cielo","Vía Láctea, atmósferas y auroras",[".layers","#sky-controls","#milky-way-settings","#aurora-settings","#region-filters"]],
  ["mobile-quality","Calidad y música","Texturas, iluminación y sonido",["#lunar-controls",".flare-settings","#experience-settings"]],
  ["mobile-time","Tiempo y escala","Velocidad, fecha y distancias",["#scene-time-slot"]]
 ];
 for(const [id,title,description,selectors] of definitions){
  const group=document.createElement("details"),summary=document.createElement("summary"),label=document.createElement("span"),hint=document.createElement("small");
  group.id=id;group.className="mobile-control-group";label.textContent=title;hint.textContent=description;summary.append(label,hint);group.append(summary);group.hidden=true;card.append(group);groups.push({group,selectors});
  group.addEventListener("toggle",()=>{if(group.open)for(const other of groups)if(other.group!==group)other.group.open=false;});
 }
 function move(element,parent){if(!element)return;if(!slots.has(element)){const mark=document.createComment("posición adaptable");element.before(mark);slots.set(element,mark);}parent.append(element);}
 function restore(){for(const [element,mark] of slots)if(mark.isConnected)mark.after(element);slots.clear();}
 function closeTime(){if(card.classList.contains("mobile-time-open"))card.classList.remove("mobile-time-open");$("focus-time-toggle").setAttribute("aria-expanded","false");}
 function sync(){
  const mobile=media.matches,full=card.classList.contains("focus-mode");
  const time=$("focus-time-display"),timeHome=mobile&&full?$("speed").parentElement:$("focus-dock");
  if(time.parentElement!==timeHome)timeHome.prepend(time);
  if(card.classList.contains("mobile-layout")!==mobile)card.classList.toggle("mobile-layout",mobile);
  if(mobile&&!full){for(const {group,selectors} of groups)for(const selector of selectors){const element=card.querySelector(selector);if(element&&!group.contains(element))move(element,group);}move(card.querySelector(".scene-zoom-controls"),card.querySelector(".flight-bar"));}
  if(!mobile&&!full&&slots.size)restore();
  for(const {group} of groups)group.hidden=!mobile||full;
  if(!mobile||!full||card.classList.contains("comparing")||card.classList.contains("sky-view"))closeTime();
 }
 $("focus-time-toggle").addEventListener("click",()=>{
  const open=!card.classList.contains("mobile-time-open");
  for(const id of ["focus-search-toggle","focus-music-toggle","focus-options"])if($(id).getAttribute("aria-expanded")==="true")$(id).click();
  card.classList.toggle("mobile-time-open",open);$("focus-time-toggle").setAttribute("aria-expanded",String(open));
  if(open)$("speed").focus({preventScroll:true});
 });
 $("speed").addEventListener("change",closeTime);
 document.addEventListener("pointerdown",event=>{if(!$("focus-time-toggle").contains(event.target)&&!$("speed").parentElement.contains(event.target))closeTime();},{passive:true});
 document.addEventListener("keydown",event=>{if(event.key==="Escape"&&card.classList.contains("mobile-time-open")){closeTime();$("focus-time-toggle").focus({preventScroll:true});event.stopPropagation();}},true);
 const flightLabel=()=>{$("focus-flight").setAttribute("aria-label",$("focus-flight").getAttribute("aria-pressed")==="true"?"Orbitar cuerpo":"Volar libre");};
 new MutationObserver(flightLabel).observe($("focus-flight"),{childList:true,attributes:true,attributeFilter:["aria-pressed"]});flightLabel();
 media.addEventListener("change",sync);new MutationObserver(sync).observe(card,{attributes:true,attributeFilter:["class"]});sync();
})();
