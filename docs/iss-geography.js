/* Local geographic lookup from Natural Earth. The NASA orbit supplies the
   coordinates; these approximate cartographic boundaries only name them. */
(function(root){
  'use strict';
  let data=null,pending=null;
  function ringContains(ring,x,y){
    let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[i],b=ring[j];
      if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
    }
    return inside;
  }
  function contains(feature,latitude,longitude){
    return feature.polygons.some(([box,rings])=>{
      const x=longitude+360*Math.round(((box[0]+box[2])/2-longitude)/360);
      return latitude>=box[1]&&latitude<=box[3]&&x>=box[0]&&x<=box[2]&&ringContains(rings[0],x,latitude)&&!rings.slice(1).some(r=>ringContains(r,x,latitude));
    });
  }
  function locate(latitude,longitude){
    if(!data||!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90)return {kind:'unknown',name:'Región no disponible',label:'Región no disponible'};
    longitude=((longitude+180)%360+360)%360-180;
    const land=data.land.find(f=>contains(f,latitude,longitude));
    if(land){const continent=data.continents.find(f=>contains(f,latitude,longitude))?.name||land.continent;return {kind:'land',name:land.name,country:land.name,continent,label:'Sobrevolando '+continent+' · '+land.name};}
    const water=data.water.find(f=>contains(f,latitude,longitude));
    if(water)return {kind:'water',name:water.name,label:'Sobrevolando '+water.name};
    return {kind:'water',name:'Aguas oceánicas',label:'Sobrevolando aguas oceánicas'};
  }
  async function load(){
    if(data)return data;
    if(!pending)pending=fetch('assets/iss/geography.json?v=62b983e9660e').then(r=>{if(!r.ok)throw Error('No se pudo cargar el mapa geográfico.');return r.json();}).then(value=>{if(!Array.isArray(value.land)||!Array.isArray(value.water)||!Array.isArray(value.continents))throw Error('Mapa geográfico no válido.');return data=value;}).catch(e=>{pending=null;throw e;});
    return pending;
  }
  root.ISSGeography=Object.freeze({load,locate,contains});
})(globalThis);
