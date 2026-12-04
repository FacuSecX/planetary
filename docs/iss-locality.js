/* Administrative areas and nearby city references for the ISS HUD only.
   Orbit coordinates stay unchanged. Natural Earth is an approximate gazetteer,
   not a complete municipal cadastre. City points are labelled as nearby. */
(function(root){
  'use strict';
  let data=null,pending=null;
  const regions=new Map(),cities=new Map(),decoded=new Map(),LIMIT=12;
  const normal=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^(ciudad autonoma de|ciudad de|provincia de|departamento de|estado de|region de)\s+/,'').trim();
  function decode(text){
    const points=[],last=[0,0];let i=0;
    while(i<text.length){
      for(let axis=0;axis<2;axis++){
        let value=0,shift=0,b;
        do{b=text.charCodeAt(i++)-63;value|=(b&31)<<shift;shift+=5;}while(b&32);
        last[axis]+=(value&1)?-((value+1)>>1):(value>>1);
      }
      points.push([last[0]/10000,last[1]/10000]);
    }
    return points;
  }
  function geometry(region){
    if(decoded.has(region.id)){const value=decoded.get(region.id);decoded.delete(region.id);decoded.set(region.id,value);return value;}
    const value={polygons:region.polygons.map(([box,rings])=>[box,rings.map(decode)])};
    decoded.set(region.id,value);if(decoded.size>LIMIT)decoded.delete(decoded.keys().next().value);
    return value;
  }
  function inBox(region,latitude,longitude){
    return region.polygons.some(([box])=>{const x=longitude+360*Math.round(((box[0]+box[2])/2-longitude)/360);return latitude>=box[1]&&latitude<=box[3]&&x>=box[0]&&x<=box[2];});
  }
  function distance(latitude,longitude,place){
    const r=Math.PI/180,lat=latitude*r,dlat=(place.latitude-latitude)*r,dlon=(((place.longitude-longitude+540)%360)-180)*r;
    const a=Math.sin(dlat/2)**2+Math.cos(lat)*Math.cos(place.latitude*r)*Math.sin(dlon/2)**2;
    return 12742.0176*Math.asin(Math.sqrt(Math.max(0,Math.min(1,a))));
  }
  function describe(base,latitude,longitude){
    if(!data||base.kind!=='land'||!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90)return base;
    longitude=((longitude+180)%360+360)%360-180;
    const subdivision=(regions.get(base.country)||[]).find(region=>inBox(region,latitude,longitude)&&root.ISSGeography.contains(geometry(region),latitude,longitude));
    let city=null,km=data.maxCityDistanceKm;
    for(const place of cities.get(base.country)||[]){
      if(subdivision&&place.regionId!==subdivision.id)continue;
      if(Math.abs(place.latitude-latitude)>km/110)continue;
      const d=distance(latitude,longitude,place);if(d<=km){city=place;km=d;}
    }
    const parts=[];
    if(subdivision&&normal(subdivision.name)!==normal(base.country))parts.push(subdivision.name);
    if(city&&normal(city.name)!==normal(base.country)&&(!subdivision||normal(city.name)!==normal(subdivision.name)))parts.push('cerca de '+city.name);
    const detail=parts.join(' · ');
    return {...base,baseLabel:base.label,detail,subdivision:subdivision?{id:subdivision.id,name:subdivision.name,type:subdivision.type}:null,city:city?{name:city.name,distanceKm:km}:null,label:base.label+(detail?' · '+detail:'')};
  }
  async function load(){
    if(data)return data;
    if(!pending)pending=(async()=>{
      const response=await fetch('assets/iss/localities.json.gz?v=333299168aad');
      if(!response.ok)throw Error('No se pudieron cargar las referencias regionales.');
      const bytes=new Uint8Array(await response.arrayBuffer());
      const value=bytes[0]===31&&bytes[1]===139?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json():JSON.parse(new TextDecoder().decode(bytes));
      if(value.format!=='ISS-LOCALITIES-1'||value.encoding!=='delta-4-lonlat'||!Array.isArray(value.regions)||!Array.isArray(value.cities))throw Error('Referencias regionales no válidas.');
      for(const item of value.regions){if(!regions.has(item.country))regions.set(item.country,[]);regions.get(item.country).push(item);}
      for(const item of value.cities){if(!cities.has(item.country))cities.set(item.country,[]);cities.get(item.country).push(item);}
      return data=value;
    })().catch(error=>{pending=null;regions.clear();cities.clear();decoded.clear();throw error;});
    return pending;
  }
  root.ISSLocality=Object.freeze({load,describe,stats:()=>({loaded:!!data,regions:data?.regions.length||0,cities:data?.cities.length||0,decodedRegions:decoded.size})});
})(globalThis);
