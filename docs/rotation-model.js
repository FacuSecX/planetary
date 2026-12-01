/* IAU rotational elements from NAIF pck00011, including periodic terms.
   Texture longitude is east-positive. Mesh +Y is the cartographic north pole. */
(function(root){
 'use strict';
 const D=root.IAURotationData,rad=Math.PI/180;
 const ids={sun:10,mercury:199,venus:299,earth:399,mars:499,jupiter:599,saturn:699,uranus:799,neptune:899,pluto:999,ceres:2000001};
 const code=b=>ids[b.id]??(/^\d+$/.test(b.code||'')?Number(b.code):null);
 const poly=(a,t)=>a.reduceRight((s,c)=>s*t+c,0);
 function angles(b,ms){
  if(b.id==='earth'){
   const a=Astronomy.RotationAxis('Earth',new Date(ms));return {ra:a.ra*15,dec:a.dec,W:a.spin,source:'Astronomy Engine · orientación terrestre con precesión y nutación'};
  }
  const id=code(b),prefix='BODY'+id+'_',ra=D[prefix+'POLE_RA'],dec=D[prefix+'POLE_DEC'],w=D[prefix+'PM'];if(!ra||!dec||!w)return null;
  const d=JPLEphemeris.et(ms)/86400,T=d/36525,system=Math.floor(id/100),phase=D['BODY'+system+'_NUT_PREC_ANGLES']||[],degree=D['BODY'+system+'_MAX_PHASE_DEGREE']||1,phases=[];
  for(let i=0;i<phase.length;i+=degree+1)phases.push(poly(phase.slice(i,i+degree+1),T)*rad);
  const periodic=(key,fn)=>(D[prefix+key]||[]).reduce((n,c,i)=>n+c*fn(phases[i]||0),0);
  return {ra:poly(ra,T)+periodic('NUT_PREC_RA',Math.sin),dec:poly(dec,T)+periodic('NUT_PREC_DEC',Math.cos),W:poly(w,d)+periodic('NUT_PREC_PM',Math.sin),source:'IAU · NASA/NAIF pck00011',rate:w[1]};
 }
 function basis(b,ms){if(b.id==='earth'){const t=Astronomy.MakeTime(new Date(ms)),R=Astronomy.Rotation_EQD_EQJ(t),angle=Astronomy.SiderealTime(t)*15*rad,v=(x,y,z)=>{const q=Astronomy.RotateVector(R,new Astronomy.Vector(x,y,z,t));return [q.x,q.y,q.z];},x=v(Math.cos(angle),Math.sin(angle),0),north=v(0,0,1);return [x,north,Physics.cross(x,north)].map(q=>Physics.render(Physics.fromEq(q)));}const a=angles(b,ms);if(!a)return null;const P=Physics,alpha=a.ra*rad,delta=a.dec*rad,n=[Math.cos(delta)*Math.cos(alpha),Math.cos(delta)*Math.sin(alpha),Math.sin(delta)],x0=[-Math.sin(alpha),Math.cos(alpha),0],east=P.cross(n,x0),W=(a.W%360)*rad,x=x0.map((v,i)=>v*Math.cos(W)+east[i]*Math.sin(W));return [x,n,P.cross(x,n)].map(v=>P.render(P.fromEq(v)));}
 function note(b){const id=code(b);if(b.id==='earth')return 'Orientación terrestre con tiempo sideral, precesión y nutación (Astronomy Engine).';if(id&&D['BODY'+id+'_PM'])return 'Polo y meridiano calculados con el modelo IAU de NASA/NAIF; incluye los términos periódicos publicados.';return b.rotation?'Período de giro de referencia. El polo y la fase cartográfica no están determinados: la orientación es ilustrativa.':'Sin orientación de rotación verificada. No se asigna un giro medido ni una cara precisa.';}
 root.PlanetaryOrientation=Object.freeze({angles,basis,note,code});
})(globalThis);
