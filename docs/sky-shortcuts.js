/* Accesos de escritorio: mismos estados y controles del cielo, sin duplicar modos. */
(function(root){
  "use strict";
  const $=id=>document.getElementById(id);
  class SkyShortcuts{
    constructor({sky,beforeOpen=()=>{}}){
      this.sky=sky;this.beforeOpen=beforeOpen;this.host=$("focus-sky-shortcuts");this.popup=$("focus-milky-popup");
      this.layers=[{id:"orbits",label:"órbitas"},{id:"atmospheres",label:"atmósferas"},{id:"photos",label:"fotografías reales"},{id:"regions",label:"regiones"},{id:"auroras",label:"auroras"}].map(layer=>({...layer,control:$(layer.id),button:$("focus-"+layer.id)}));
      for(const {control,button} of this.layers){
        button.addEventListener("click",()=>{if(control.disabled)return;this.close();control.checked=!control.checked;control.dispatchEvent(new Event("change",{bubbles:true}));});
        control.addEventListener("change",()=>this.sync());
      }
      for(const mode of ["galaxies","constellations"])$("focus-"+mode).addEventListener("click",()=>{this.close();const control=$("enable-"+mode);control.checked=!(sky.active&&sky.mode===mode);control.dispatchEvent(new Event("change"));this.sync();});
      $("focus-milky-toggle").addEventListener("click",()=>{const open=this.popup.hidden;this.popup.hidden=!open;$("focus-milky-toggle").setAttribute("aria-expanded",String(open));if(open)this.beforeOpen();this.sync();});
      for(const style of ["natural","blue"])$("focus-milky-"+style).addEventListener("click",()=>{
        this.selectStyle(style);this.close();$("focus-milky-toggle").focus({preventScroll:true});
      });
      $("sky-background-style").addEventListener("change",event=>this.selectStyle(event.target.value));
      $("focus-milky-off").addEventListener("click",()=>{if(sky.active)return;$("milky-way").checked=false;$("milky-way").dispatchEvent(new Event("change"));this.close();this.sync();});
      for(const id of ["milky-way","milky-way-style"])$(id).addEventListener("change",()=>this.sync());
      document.addEventListener("pointerdown",event=>{if(!this.host.contains(event.target))this.close();});
      document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!this.popup.hidden){this.close();event.stopPropagation();$("focus-milky-toggle").focus({preventScroll:true});}},true);
      document.addEventListener("fullscreenchange",()=>this.close());this.sync();
    }
    close(){this.popup.hidden=true;$("focus-milky-toggle").setAttribute("aria-expanded","false");}
    selectStyle(style){
      $("milky-way-style").value=style;
      if(this.sky.active&&!this.sky.integrated){this.sky.backdrop.style.value=style;this.sky.backdrop.load();}
      else $("milky-way").checked=true;
      $("milky-way-style").dispatchEvent(new Event("change"));
      if(!this.sky.active||this.sky.integrated)$("milky-way").dispatchEvent(new Event("change"));this.sync();
    }
    sync(){
      for(const {control,button,label} of this.layers){
        const action=(control.checked?"Ocultar ":"Mostrar ")+label;
        button.setAttribute("aria-pressed",String(control.checked));button.disabled=control.disabled;
        button.title=action+(control.disabled?" · no disponible en este modo":"");button.setAttribute("aria-label",action);
      }
      for(const mode of ["galaxies","constellations"])$("focus-"+mode).setAttribute("aria-pressed",String(this.sky.active&&this.sky.mode===mode));
      const enabled=this.sky.active&&!this.sky.integrated?this.sky.backdrop?.input.checked:$("milky-way").checked;
      $("focus-milky-toggle").classList.toggle("sky-enabled",!!enabled);
      for(const style of ["natural","blue"])$("focus-milky-"+style).setAttribute("aria-pressed",String(!!enabled&&$("milky-way-style").value===style));
      $("focus-milky-off").disabled=this.sky.active;
      $("sky-style-control").hidden=!this.sky.active;$("sky-background-style").value=$("milky-way-style").value;
    }
  }
  root.PlanetarySkyShortcuts=SkyShortcuts;
})(globalThis);
