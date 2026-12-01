(function(root){
'use strict';
const DAY=86400000,AU=149597870.7,DEG=Math.PI/180,EPS=(84381.448/3600)*DEG;
const LONG_MIN=-156838032000000,LONG_MAX=32503680000000; // -3000 / +3000, UTC
const boundedTime=ms=>Math.max(LONG_MIN,Math.min(LONG_MAX,ms));
const mod=(x,n)=>((x%n)+n)%n, norm=v=>Math.hypot(...v), scale=(v,s)=>v.map(x=>x*s),add=(a,b)=>a.map((x,i)=>x+b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>scale(v,1/(norm(v)||1));
const eqToEcl=v=>[v[0],Math.cos(EPS)*v[1]+Math.sin(EPS)*v[2],-Math.sin(EPS)*v[1]+Math.cos(EPS)*v[2]];
const fromEq=v=>eqToEcl(Array.isArray(v)?v:[v.x,v.y,v.z]),render=v=>[v[0],v[2],-v[1]],jd=ms=>ms/DAY+2440587.5;
function kepler(M,e){if(!(e>=0&&e<1)||!Number.isFinite(M))throw Error('Órbita inválida');M=mod(M+Math.PI,2*Math.PI)-Math.PI;let E=e<.8?M:M>=0?Math.PI:-Math.PI;for(let k=0;k<35;k++){const d=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));E-=d;if(Math.abs(d)<1e-13)return E;}throw Error('Kepler no convergió');}
function ellipse(a,e,i,node,arg,M){const E=kepler(M,e),x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E),c=Math.cos,s=Math.sin,O=node*DEG,w=arg*DEG,I=i*DEG;return [(c(w)*c(O)-s(w)*s(O)*c(I))*x+(-s(w)*c(O)-c(w)*s(O)*c(I))*y,(c(w)*s(O)+s(w)*c(O)*c(I))*x+(-s(w)*s(O)+c(w)*c(O)*c(I))*y,s(w)*s(I)*x+c(w)*s(I)*y];}
function jplPosition(id,ms,table){const row=table[id],T=(jd(ms)-2451545)/36525,e=row[0].map((v,i)=>v+row[1][i]*T);return ellipse(e[0],e[1],e[2],e[5],e[4]-e[5],(e[3]-e[4])*DEG);}
class Clock{constructor(sim=Date.now(),wall=0,rate=86400){this.sim=sim;this.wall=wall;this.rate=rate;}at(wall){return this.sim+(wall-this.wall)*this.rate;}setRate(rate,wall){if(!Number.isFinite(rate))throw Error('Velocidad inválida');this.sim=this.at(wall);this.wall=wall;this.rate=rate;}setTime(ms,wall){if(!Number.isFinite(ms))throw Error('Fecha inválida');this.sim=ms;this.wall=wall;}}
function spin(hours,ms,epoch=Date.UTC(2000,0,1,12)){return Number.isFinite(hours)&&hours!==0?mod((ms-epoch)/(hours*3600000)*2*Math.PI,2*Math.PI):null;}
function surface(lat,lon,r=1){if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90)throw Error('Coordenadas inválidas');const p=lat*DEG,l=lon*DEG;return [r*Math.cos(p)*Math.cos(l),r*Math.sin(p),-r*Math.cos(p)*Math.sin(l)];}
function normal(b,ms){if(b.pole){const a=b.pole[0]*DEG,d=b.pole[1]*DEG;return unit(fromEq([Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d)]));}if(root.Astronomy&&b.en&&!b.orbit)return unit(fromEq(Astronomy.RotationAxis(b.en,new Date(boundedTime(ms))).north));const t=(b.tilt||0)*DEG;return [Math.sin(t),0,Math.cos(t)];}
function frame(v,m,parent,ms){if(/ecliptic/i.test(m.frame))return v;let n;if(/laplace/i.test(m.frame)&&Number.isFinite(m.ra)&&Number.isFinite(m.dec)){const a=m.ra*DEG,d=m.dec*DEG;n=fromEq([Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d)]);}else if(/equator/i.test(m.frame))n=normal(parent,ms);else return null;n=unit(n);let x=cross(fromEq([0,0,1]),n);if(norm(x)<1e-8)x=[1,0,0];x=unit(x);const y=cross(n,x);return add(add(scale(x,v[0]),scale(y,v[1])),scale(n,v[2]));}
/* Two-body continuation keeps position and velocity at its reference epoch.
   The orbital phase is reduced before solving Kepler, including distant dates. */
function continuation(position,velocity,epoch,mu){
 const R=norm(position),h=cross(position,velocity),H=norm(h);
 if(!(R>0&&H>0&&mu>0))return null;
 const eccentric=add(scale(cross(velocity,h),1/mu),scale(position,-1/R)),e=norm(eccentric),a=1/(2/R-velocity.reduce((n,v)=>n+v*v,0)/mu);
 if(!(e<.999999&&a>0))return null;
 const x=e>1e-8?unit(eccentric):unit(position),y=unit(cross(unit(h),x));
 const cosE=(1-R/a)/(e||1),sinE=position.reduce((n,v,i)=>n+v*velocity[i],0)/(Math.sqrt(mu*a)*(e||1));
 const E=e>1e-8?Math.atan2(sinE,cosE):0,M=E-e*Math.sin(E),period=2*Math.PI*Math.sqrt(a*a*a/mu)*1000;
 return ms=>{const angle=kepler(M+mod(ms-epoch,period)/period*2*Math.PI,e),u=a*(Math.cos(angle)-e),v=a*Math.sqrt(1-e*e)*Math.sin(angle);return x.map((c,i)=>c*u+y[i]*v);};
}
const distantOrbits=new Map(),boundaryTT=new Map();
function terrestrialJulianDate(ms){
 const edge=boundedTime(ms);
 if(edge===ms)return root.Astronomy?Astronomy.MakeTime(new Date(ms)).tt+2451545:jd(ms)+69.184/86400;
 if(!boundaryTT.has(edge))boundaryTT.set(edge,root.Astronomy?Astronomy.MakeTime(new Date(edge)).tt+2451545:jd(edge)+69.184/86400);
 return boundaryTT.get(edge)+(ms-edge)/DAY;
}
function farPlanet(b,ms){
 const edge=boundedTime(ms),key=b.id+':'+edge;
 if(!distantOrbits.has(key)){
  const at=t=>fromEq(Astronomy.HelioVector(b.en,new Date(t))),position=scale(at(edge),AU),velocity=scale(add(at(edge+30000),scale(at(edge-30000),-1)),AU/60),gm=root.JPLGravitationalParameters;
  distantOrbits.set(key,continuation(position,velocity,edge,(gm?.[10]||132712440041.9394)+(b.gmKm3s2||0)));
 }
 return scale(distantOrbits.get(key)(ms),1/AU);
}
function fallbackRelative(m,ms,parent,snap){
 const A=root.Astronomy,within=ms===boundedTime(ms);
 if(A&&within&&m.code==='301')return scale(fromEq(A.GeoMoon(new Date(ms))),AU);
 const keys={'501':'io','502':'europa','503':'ganymede','504':'callisto'};
 if(A&&within&&keys[m.code])return scale(fromEq((snap?.jovian||A.JupiterMoons(new Date(ms)))[keys[m.code]]),AU);
 if(!within&&['301','501','502','503','504'].includes(m.code)){
  const edge=boundedTime(ms),key=m.id+':'+edge;
  if(!distantOrbits.has(key)){
   const at=t=>scale(fromEq(m.code==='301'?A.GeoMoon(new Date(t)):A.JupiterMoons(new Date(t))[keys[m.code]]),AU),p=at(edge),v=scale(add(at(edge+1000),scale(at(edge-1000),-1)),.5),gm=root.JPLGravitationalParameters;
   distantOrbits.set(key,continuation(p,v,edge,(gm?.[root.JPLEphemeris.id(parent.id)]||parent.gmKm3s2||0)+(m.gmKm3s2||0)));
  }
  const orbit=distantOrbits.get(key);if(orbit)return orbit(ms);
 }
 if(!(m.a>0&&m.period>0&&m.e>=0&&m.e<1&&Number.isFinite(m.epochJd)))return null;
 const epoch=terrestrialJulianDate(ms);
 return frame(ellipse(m.a,m.e,m.i,m.node,m.arg,(m.M+360*mod(epoch-m.epochJd,m.period)/m.period)*DEG),m,parent,ms);
}
function relative(m,ms,parent,snap){
 const native=root.JPLEphemeris?.relative(Number(m.code),root.JPLEphemeris.id(parent.id),ms);
 return native?fromEq(native.position):fallbackRelative(m,ms,parent,snap);
}
function fallbackHeliocentric(b,ms){
 if(b.id==='sun')return [0,0,0];
 if(b.orbit){const o=b.orbit,tt=terrestrialJulianDate(ms);return ellipse(o.a,o.e,o.i,o.node,o.arg,(o.M+360*mod(tt-o.epochJd,o.period)/o.period)*DEG);}
 return ms===boundedTime(ms)?fromEq(Astronomy.HelioVector(b.en,new Date(ms))):farPlanet(b,ms);
}
function heliocentric(b,ms){
 if(b.id==='sun')return [0,0,0];
 const native=root.JPLEphemeris?.heliocentric(b.id,ms);
 return native?scale(fromEq(native.position),1/AU):fallbackHeliocentric(b,ms);
}
function snapshot(bodies,ms){
 if(!root.Astronomy)throw Error('Falta Astronomy Engine');
 const positions=new Map();for(const b of bodies)positions.set(b.id,heliocentric(b,ms));
 return {positions,jovian:ms===boundedTime(ms)?Astronomy.JupiterMoons(new Date(ms)):null};
}
function radius(b,real,parent){return real?(b.radius||1)/AU*20:b.parent?parent.visual*Math.max(.035,Math.min(.48,(b.radius||parent.radius*.06)/parent.radius)):b.visual;}
function pscale(b,real){return real?20:20/Math.sqrt(b.a||1);}
function mscale(b,p,real){if(real)return 20/AU;return p.visual*(3+2.8*Math.log1p((b.a||p.radius*5)/(p.radius*3)))/(b.a||p.radius*5);}
/* IAU poles, meridians, librations and reference rotations are evaluated together. */
function basis(b,ms,rel,next){const iau=root.PlanetaryOrientation?.basis(b,ms);if(iau)return iau;if(root.Astronomy&&b.en&&!b.orbit){const a=Astronomy.RotationAxis(b.en,new Date(boundedTime(ms))),alpha=a.ra*15*DEG,n=unit(fromEq(a.north)),x0=unit(fromEq([-Math.sin(alpha),Math.cos(alpha),0])),e=cross(n,x0),W=a.spin*DEG,x=add(scale(x0,Math.cos(W)),scale(e,Math.sin(W)));return [render(x),render(n),render(cross(x,n))];}if(b.locked&&rel&&next){const x=unit(render(scale(rel,-1)));let y=unit(render(cross(rel,next)));if(norm(y)<.5)y=[0,1,0];const z=unit(cross(x,y));return [unit(cross(y,z)),y,z];}const n=unit(render(normal(b,ms)));let x0=unit(cross(n,[0,0,1]));if(norm(x0)<.5)x0=[1,0,0];const w=spin(b.rotation,ms)||0,x=add(scale(x0,Math.cos(w)),scale(cross(n,x0),Math.sin(w)));return [x,n,cross(x,n)];}

/* Osculating orbit tangent to the available position and velocity. Without
   a native state, use the local derivative of the approximation. The first
   vertex always matches the body at this same simulated instant. */
function orbitPath(b,ms,parent,steps=120){
 const E=root.JPLEphemeris;
 let state=b.parent?E?.relative(Number(b.code),E.id(parent.id),ms):E?.heliocentric(b.id,ms);
 if(!state){
  const at=t=>b.parent?fallbackRelative(b,t,parent):scale(fallbackHeliocentric(b,t),AU),position=at(ms);
  if(!position)return null;
  const before=at(ms-1000),after=at(ms+1000);if(!before||!after)return null;
  state={position,velocity:scale(add(after,scale(before,-1)),.5)};
 }
 const gm=root.JPLGravitationalParameters||{},center=b.parent?E.id(parent.id):10,mu=(gm[center]||parent?.gmKm3s2||(!b.parent?132712440041.9394:0))+(gm[E.id(b.id)]||b.gmKm3s2||0);if(!(mu>0))return null;
 const r=state.position,v=state.velocity,R=norm(r),h=cross(r,v),H=norm(h);if(!(R>0&&H>0))return null;
 const eccentric=add(scale(cross(v,h),1/mu),scale(r,-1/R)),e=norm(eccentric),p=H*H/mu;if(!(e<1&&p>0))return null;
 const x=e>1e-9?unit(eccentric):unit(r),y=unit(cross(unit(h),x)),nu=Math.atan2(r.reduce((s,c,i)=>s+c*y[i],0),r.reduce((s,c,i)=>s+c*x[i],0)),points=[];
 for(let k=0;k<=steps;k++){const angle=nu+2*Math.PI*k/steps,radius=p/(1+e*Math.cos(angle));let q=x.map((c,i)=>radius*(c*Math.cos(angle)+y[i]*Math.sin(angle)));if(k===0||k===steps)q=r.slice();q=fromEq(q);points.push(b.parent?q:scale(q,1/AU));}
 return points;
}
const normalize=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function enrich(raw,facts,bodies){const locked=new Set(['301','401','402','501','502','503','504','601','602','603','604','605','606','608','701','702','703','704','705','801','901']);return raw.map(m=>({...m,...(facts[m.code]||{}),id:'m'+m.code,en:m.code==='301'?'Moon':undefined,color:'#b9b5ad',major:!!facts[m.code],locked:locked.has(m.code),aliases:[m.name,...(m.aliases||[]),...(facts[m.code]?.aliases||[])],type:'Luna de '+bodies.find(b=>b.id===m.parent)?.name,source:'https://ssd.jpl.nasa.gov/sats/elem/'}));}
class TouchOrbit{constructor(rotate,zoom,tap=()=>{}){this.points=new Map();this.rotate=rotate;this.zoom=zoom;this.tap=tap;this.multi=false;this.travel=0;}down(id,x,y){if(this.points.has(id)||this.points.size>=2)return false;if(!this.points.size){this.multi=false;this.travel=0;}this.points.set(id,{x,y});if(this.points.size===2)this.multi=true;return true;}move(id,x,y){const old=this.points.get(id);if(!old||!Number.isFinite(x)||!Number.isFinite(y))return;const before=[...this.points.values()],d=before.length===2?Math.hypot(before[0].x-before[1].x,before[0].y-before[1].y):0;this.travel+=Math.hypot(x-old.x,y-old.y);this.points.set(id,{x,y});if(this.points.size===1)this.rotate(x-old.x,y-old.y);else{const a=[...this.points.values()],n=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(d>2&&n>2)this.zoom(Math.max(.5,Math.min(2,d/n)));}}up(id){const p=this.points.get(id);if(!p)return;const tap=this.points.size===1&&!this.multi&&this.travel<7;this.points.delete(id);if(tap)this.tap(p.x,p.y);if(!this.points.size){this.multi=false;this.travel=0;}}cancel(id){this.points.delete(id);this.multi=this.points.size>0;this.travel=0;}}
root.Physics=Object.freeze({DAY,AU,DEG,mod,norm,scale,add,cross,unit,fromEq,eqToEcl,render,jd,kepler,ellipse,jplPosition,heliocentric,orbitPath,continuation,boundedTime,fallbackHeliocentric,fallbackRelative,Clock,spin,surface,relative,snapshot,radius,pscale,mscale,basis,normalize,enrich,TouchOrbit});
})(globalThis);
