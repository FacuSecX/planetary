/* Barra de escritorio: fija o visible al acercarse al borde inferior. */
(function(){
  "use strict";
  const card=document.getElementById("scene-card"),dock=document.getElementById("focus-dock"),pin=document.getElementById("focus-dock-pin"),reveal=document.getElementById("focus-dock-reveal");
  const desktop=matchMedia("(min-width:901px) and (hover:hover) and (pointer:fine)");
  let pinned=true,eligible=false,timer=0;
  try{pinned=localStorage.getItem("planetary.focusDockPinned")!=="false";}catch(_){}
  const panelOpen=()=>document.getElementById("focus-time-display").classList.contains("focus-time-open")||["focus-settings","focus-music","focus-milky-popup"].some(id=>!document.getElementById(id).hidden)||document.getElementById("focus-search-toggle").getAttribute("aria-expanded")==="true";
  const keyboardInside=()=>dock.contains(document.activeElement)&&document.activeElement.matches(":focus-visible");
  function show(){clearTimeout(timer);card.classList.remove("focus-dock-hidden");}
  function hideLater(){clearTimeout(timer);timer=setTimeout(()=>{if(eligible&&!pinned&&!panelOpen()&&!keyboardInside())card.classList.add("focus-dock-hidden");},180);}
  function render(){
    pin.hidden=!eligible;reveal.hidden=!eligible||pinned;
    pin.setAttribute("aria-pressed",String(pinned));
    pin.title=pinned?"Desfijar menú: ocultarlo al alejar el cursor":"Fijar menú: mantenerlo siempre visible";
    pin.setAttribute("aria-label",pin.title);
    card.classList.toggle("focus-dock-auto",eligible&&!pinned);show();
  }
  function sync(){const active=desktop.matches&&card.classList.contains("focus-mode");if(active!==eligible){eligible=active;render();}}
  pin.addEventListener("click",()=>{pinned=!pinned;try{localStorage.setItem("planetary.focusDockPinned",String(pinned));}catch(_){}render();});
  document.addEventListener("pointermove",event=>{
    if(!eligible||pinned||event.pointerType!=="mouse")return;
    const rect=card.getBoundingClientRect(),inMenu=dock.contains(event.target)||document.getElementById("focus-settings").contains(event.target);
    if(inMenu||event.clientY>=rect.bottom-14||panelOpen()||keyboardInside())show();
    else if(event.clientY<rect.bottom-dock.offsetHeight-20)hideLater();
  },{passive:true});
  card.addEventListener("pointerleave",()=>{if(eligible&&!pinned)hideLater();});
  reveal.addEventListener("pointerenter",show);
  reveal.addEventListener("focus",show);
  reveal.addEventListener("click",()=>{show();pin.focus({preventScroll:true});});
  dock.addEventListener("focusin",show);
  document.addEventListener("keydown",event=>{if(eligible&&!pinned&&event.key==="Tab")show();},true);
  desktop.addEventListener("change",sync);
  new MutationObserver(sync).observe(card,{attributes:true,attributeFilter:["class"]});
  render();sync();
})();
