/* Presentation continuity only: scientific queries still return unmodified states.
   Corrections rotate orbital direction and interpolate radius (never cut through
   the parent). Simulation time and axial rotation remain independent of I/O. */
(function(root){
 'use strict';
 const P=root.Physics,dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),smooth=t=>t*t*t*(t*(t*6-15)+10);
 class ContinuousMotion{
  constructor(){this.tracks=new Map();}
  weight(c,now){return c?1-smooth(Math.max(0,Math.min(1,(now-c.start)/c.duration))):0;}
  apply(position,c,now){
   const w=this.weight(c,now);if(!w||!position)return position;
   const angle=c.angle*w,co=Math.cos(angle),si=Math.sin(angle),axis=c.axis,cross=P.cross(axis,position),along=dot(axis,position),gain=Math.exp(c.logRadius*w);
   return position.map((v,i)=>(v*co+cross[i]*si+axis[i]*along*(1-co))*gain);
  }
  sample(b,ms,now,parent,snapshot){
   const E=root.JPLEphemeris,unit=b.parent?1:1/P.AU;
   const native=b.id==='sun'?null:b.parent?E.relative(Number(b.code),E.id(parent.id),ms):E.heliocentric(b.id,ms);
   const fallback=t=>b.parent?P.fallbackRelative(b,t,parent,t===ms?snapshot:null):P.fallbackHeliocentric(b,t);
   const position=native?P.scale(P.fromEq(native.position),unit):fallback(ms);
   if(!position)return null;
   const key=native?'JPL:'+new Date(ms).getUTCFullYear():'analytic';
   let track=this.tracks.get(b.id);
   if(track&&track.key!==key){
    let previous=track.at(ms);if(!previous||!previous.every(Number.isFinite))previous=position;
    previous=this.apply(previous,track.correction,now);
    const r=P.norm(position),oldR=P.norm(previous);
    if(r>0&&oldR>0){
     const a=P.scale(position,1/r),z=P.scale(previous,1/oldR),angle=Math.acos(Math.max(-1,Math.min(1,dot(a,z))));
     let axis=P.cross(a,z);if(P.norm(axis)<1e-9)axis=P.cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]);
     track.correction={axis:P.unit(axis),angle,logRadius:Math.log(oldR/r),start:now,duration:Math.max(2800,angle/.22*1000)};
    }
   }
   if(!track){track={correction:null};this.tracks.set(b.id,track);}
   track.key=key;
   if(native){
    const gm=root.JPLGravitationalParameters||{},mu=(gm[b.parent?E.id(parent.id):10]||parent?.gmKm3s2||132712440041.9394)+(gm[E.id(b.id)]||b.gmKm3s2||0);
    const continued=P.continuation(P.fromEq(native.position),P.fromEq(native.velocity),ms,mu);
    track.at=continued?t=>P.scale(continued(t),unit):fallback;
   }else track.at=fallback;
   track.position=this.apply(position,track.correction,now);
   track.time=ms;track.wall=now;track.orbit=null;
   return track.position;
  }
  orbitState(id){
   const track=this.tracks.get(id);if(!track?.position||!track.at)return null;
   if(track.orbit)return track.orbit;
   const span=60000,before=this.apply(track.at(track.time-span),track.correction,track.wall),after=this.apply(track.at(track.time+span),track.correction,track.wall);
   if(!before||!after)return null;
   track.orbit={position:P.render(track.position),velocity:P.render(after.map((v,i)=>(v-before[i])/(2*span/1000)))};
   return track.orbit;
  }
  transform(b,position,now){return this.apply(position,this.tracks.get(b.id)?.correction,now);}
  transitioning(now){return [...this.tracks.values()].some(t=>this.weight(t.correction,now)>0);}
  state(now){return [...this.tracks].map(([id,t])=>({id,source:t.key,blend:this.weight(t.correction,now),angle:t.correction?.angle||0}));}
 }
 root.ContinuousMotion=ContinuousMotion;
})(globalThis);
