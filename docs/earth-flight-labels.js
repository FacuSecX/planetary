/* Sparse Earth references shared by flights and the optional planetarium layer.
   Optional body anchor sets reuse the same layout and visibility rules.
   Natural Earth anchors; the islands use the display name requested by the site. */
(function(root){
  'use strict';
  const T=root.THREE,P=root.Physics,ANCHORS=[{"name":"Vietnam","kind":"country","lat":21.7154,"lon":105.3873},{"name":"Venezuela","kind":"country","lat":7.1825,"lon":-64.5994},{"name":"Estados Unidos","kind":"country","lat":39.5385,"lon":-97.4826},{"name":"Turquía","kind":"country","lat":39.3454,"lon":34.5083},{"name":"Tailandia","kind":"country","lat":15.4597,"lon":101.0732},{"name":"España","kind":"country","lat":40.091,"lon":-3.4647},{"name":"Corea del Sur","kind":"country","lat":36.3849,"lon":128.1295},{"name":"Sudáfrica","kind":"country","lat":-29.7088,"lon":23.6657},{"name":"Arabia Saudita","kind":"country","lat":23.8069,"lon":44.6996},{"name":"Rusia","kind":"country","lat":58.2494,"lon":44.6865},{"name":"Filipinas","kind":"country","lat":11.198,"lon":122.465},{"name":"Perú","kind":"country","lat":-12.9767,"lon":-72.9002},{"name":"Pakistán","kind":"country","lat":29.3284,"lon":68.5456},{"name":"Nigeria","kind":"country","lat":9.4398,"lon":7.5032},{"name":"Nueva Zelanda","kind":"country","lat":-39.759,"lon":172.787},{"name":"Marruecos","kind":"country","lat":31.6507,"lon":-7.1873},{"name":"Mongolia","kind":"country","lat":45.9975,"lon":104.1504},{"name":"México","kind":"country","lat":23.92,"lon":-102.2894},{"name":"Malasia","kind":"country","lat":2.5287,"lon":113.8371},{"name":"Madagascar","kind":"country","lat":-18.6283,"lon":46.7042},{"name":"Kenia","kind":"country","lat":0.549,"lon":37.9076},{"name":"Kazajistán","kind":"country","lat":49.0541,"lon":68.6855},{"name":"Japón","kind":"country","lat":36.1425,"lon":138.4422},{"name":"Italia","kind":"country","lat":44.7325,"lon":11.0769},{"name":"Indonesia","kind":"country","lat":-0.9544,"lon":101.8929},{"name":"India","kind":"country","lat":22.6869,"lon":79.3581},{"name":"Grecia","kind":"country","lat":39.4928,"lon":21.7257},{"name":"Alemania","kind":"country","lat":50.9617,"lon":9.6783},{"name":"Francia","kind":"country","lat":46.6961,"lon":2.5523},{"name":"Egipto","kind":"country","lat":26.1862,"lon":29.4458},{"name":"Ecuador","kind":"country","lat":-1.2591,"lon":-78.1884},{"name":"Colombia","kind":"country","lat":3.3731,"lon":-73.1743},{"name":"China","kind":"country","lat":32.4982,"lon":106.3373},{"name":"Chile","kind":"country","lat":-38.1518,"lon":-72.3189},{"name":"Canadá","kind":"country","lat":60.3243,"lon":-101.9107},{"name":"Birmania","kind":"country","lat":21.5739,"lon":95.8045},{"name":"Brasil","kind":"country","lat":-12.0987,"lon":-49.5594},{"name":"Bolivia","kind":"country","lat":-16.666,"lon":-64.5934},{"name":"Bangladés","kind":"country","lat":24.215,"lon":89.685},{"name":"Australia","kind":"country","lat":-24.1295,"lon":134.0497},{"name":"Argentina","kind":"country","lat":-33.5012,"lon":-64.1733},{"name":"Argelia","kind":"country","lat":27.3974,"lon":2.8082},{"name":"América del Sur","kind":"continent","lat":-20.9465,"lon":-55.5579},{"name":"Oceanía","kind":"continent","lat":-24.934,"lon":133.0765},{"name":"África","kind":"continent","lat":1.2186,"lon":26.7654},{"name":"Asia","kind":"continent","lat":39.53,"lon":86.2201},{"name":"Europa","kind":"continent","lat":53.5613,"lon":34.4319},{"name":"América del Norte","kind":"continent","lat":43.8188,"lon":-97.1159},{"name":"Malvinas Argentinas","kind":"region","sourceName":"Islas Malvinas","lat":-51.8,"lon":-58.8}];
  class EarthFlightLabels{
    constructor(stage,anchors=ANCHORS){
      this.layer=document.createElement('div');this.layer.className='earth-flight-labels';this.layer.setAttribute('aria-hidden','true');stage.append(this.layer);
      this.lookupRegions=anchors===ANCHORS;this.items=anchors.map(anchor=>{const element=document.createElement('span');element.className='earth-flight-label '+anchor.kind;element.textContent=anchor.name;element.hidden=true;this.layer.append(element);return {...anchor,element,unit:new T.Vector3(...P.surface(anchor.lat,anchor.lon))};});
      this.layer.hidden=true;this.boxes=[];this.visible=[];this.track=[];this.countries=new Set();this.continents=new Set();this.trackTime=null;this.trackKey=null;
    }
    prepareTrack(data,ms,windowMilliseconds=360000,trackKey=null){
      if(this.trackTime!==null&&Math.abs(ms-this.trackTime)<15000&&this.trackKey===trackKey)return;
      this.trackTime=ms;this.trackKey=trackKey;this.track=[];this.countries.clear();this.continents.clear();
      for(let step=-6;step<=6;step++){const state=data.sample(ms+step*windowMilliseconds/6);if(!state)continue;this.track.push(new T.Vector3(...P.surface(state.latitude,state.longitude)));const region=this.lookupRegions?root.ISSGeography.locate(state.latitude,state.longitude):null;if(region?.kind==='land'){this.countries.add(region.country);this.continents.add(region.continent);}}
    }
    hide(){this.layer.hidden=true;this.visible=[];this.boxes=[];}
    update({model,camera,sun,data,ms,width,height,view=false,trackWindowMilliseconds=360000,trackKey=null,minimumAngularRadius=0,reserved=[]}){
      if(minimumAngularRadius){
        const radius=(model.mesh.geometry.boundingSphere?.radius||1)*model.mesh.getWorldScale(new T.Vector3()).x,distance=camera.position.distanceTo(model.mesh.getWorldPosition(new T.Vector3())),pixels=Math.atan2(radius,distance)*height/(2*Math.tan(camera.fov*Math.PI/360));
        if(!model.group.visible||pixels<minimumAngularRadius){this.hide();return;}
      }
      this.layer.hidden=false;
      if(!view)this.prepareTrack(data,ms,trackWindowMilliseconds,trackKey);
      const matrix=model.mesh.matrixWorld,inverse=matrix.clone().invert(),eye=camera.position.clone().applyMatrix4(inverse),viewDirection=eye.clone().normalize(),rotation=new T.Matrix3().getNormalMatrix(matrix),candidates=[];
      for(const item of this.items){
        item.element.hidden=true;
        const isCountry=item.kind!=='continent',members=isCountry?this.countries:this.continents;
        const best=view?item.unit.dot(viewDirection):this.track.reduce((n,p)=>Math.max(n,item.unit.dot(p)),-1);
        if(best<Math.cos((view?65:item.kind==='region'?20:isCountry?14:28)*Math.PI/180))continue;
        const anchor=root.SurfaceAnchors.sample(model.mesh.geometry,item.lat,item.lon,model.body?.surface?.centerLongitude||0);
        if(!anchor||!root.SurfaceAnchors.facing(anchor,eye,false))continue;
        const normal=anchor.normal.clone().applyMatrix3(rotation).normalize(),solarCos=normal.dot(sun);
        const night=solarCos<=.08;
        if(night&&!isCountry)continue;
        const projected=anchor.point.clone().addScaledVector(anchor.normal,.004).applyMatrix4(matrix).project(camera),x=(projected.x+1)*width/2,y=(1-projected.y)*height/2;
        if(projected.z<-1||projected.z>1||x<50||x>width-50||y<(view?24:110)||y>height-(view?28:132))continue;
        if(!view&&Math.abs(x-width/2)<width*.15&&Math.abs(y-height/2)<height*.17)continue;
        candidates.push({...item,x,y,solarCos,night,near:best,crossed:members.has(item.sourceName||item.name)});
      }
      candidates.sort((a,b)=>Number(b.kind==='continent')-Number(a.kind==='continent')||Number(b.crossed)-Number(a.crossed)||b.near-a.near);
      const boxes=this.boxes=[];let countries=0,continents=0,nightCountries=0;this.visible=[];
      for(const item of candidates){
        if(item.kind!=='continent'?countries>=3:continents>=1)continue;
        if(item.night&&nightCountries>=2)continue;
        const half=Math.max(32,item.name.length*(item.kind==='continent'?3.7:3.2)+8),box={left:item.x-half,right:item.x+half,top:item.y-18,bottom:item.y+5};
        if(box.left<24||box.right>width-24)continue;
        if(boxes.some(b=>box.left<b.right+16&&box.right>b.left-16&&box.top<b.bottom+16&&box.bottom>b.top-16)||reserved.some(b=>box.left<b.right+5&&box.right>b.left-5&&box.top<b.bottom+5&&box.bottom>b.top-5))continue;
        boxes.push(box);item.kind!=='continent'?countries++:continents++;if(item.night)nightCountries++;
        item.element.hidden=false;item.element.dataset.night=String(item.night);item.element.style.transform=`translate(${item.x}px,${item.y}px) translate(-50%,-100%)`;const daylight=Math.max(0,Math.min(1,(item.solarCos-.08)/.26));
        item.element.style.opacity=String(item.kind!=='continent'?.72+.12*daylight*daylight*(3-2*daylight):Math.min(.84,(item.solarCos-.08)*3));
        this.visible.push({name:item.name,kind:item.kind,latitude:item.lat,longitude:item.lon,x:item.x,y:item.y,solarCos:item.solarCos,night:item.night,trackAngleDegrees:Math.acos(Math.min(1,item.near))*180/Math.PI});
      }
    }
    dispose(){this.layer.remove();this.visible=[];this.items=[];}
  }
  root.EarthFlightLabels=EarthFlightLabels;
})(globalThis);
