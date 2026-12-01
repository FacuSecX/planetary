/* Camera choreography in the real scene. Long-distance travel happens off the planets' sightlines. */
(function(root){
 "use strict";
 const T=root.THREE,UP=new T.Vector3(0,1,0),ZERO=new T.Vector3();
 const ROUTE=Object.freeze(["neptune","uranus","saturn","jupiter","mars","earth","venus","mercury","sun"]);
 const clamp=n=>Math.max(0,Math.min(1,n));
 // Integral of a smooth velocity ramp: gentle acceleration, constant cruise, gentle braking.
 function ease(value,ramp=.2){const t=clamp(value);if(t>1-ramp)return 1-ease(1-t,ramp);if(t>=ramp)return (t-ramp/2)/(1-ramp);const u=t/ramp;return ramp*(u*u*u-.5*u*u*u*u)/(1-ramp);}
 function rotation(eye,look,up=UP){return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye,look,up));}
 class CameraTour{
  constructor({bodies,aspect=1,fov=42,mobile=false}){
   this.bodies=bodies;this.aspect=aspect;this.fov=fov;this.mobile=mobile;this.build();
  }
  view(body,phase,range){
   const sunlight=body.center.clone().negate();if(sunlight.lengthSq()<1e-12)sunlight.set(1,.2,1);sunlight.normalize();
   const side=new T.Vector3().crossVectors(sunlight,UP).normalize(),angle=.9+.25*phase;
   const direction=sunlight.multiplyScalar(Math.cos(angle)).addScaledVector(side,Math.sin(angle)).addScaledVector(UP,.28).normalize();
   const limiting=Math.atan(Math.tan(this.fov*Math.PI/360)*Math.min(1,this.aspect));
   const fit=body.extent*1.15/Math.sin(limiting),eye=body.center.clone().addScaledVector(direction,body.radius*fit*range);
   const look=body.center.clone().addScaledVector(side,this.mobile?0:body.radius*.65);
   return {eye,look,quaternion:rotation(eye,look),radius:body.radius};
  }
  pass(body,u){const t=ease(u);return this.view(body,t,Math.exp(Math.log(1.45)*(1-t)+Math.log(1.12)*t));}
  transfer(a,b){
   const start=this.pass(a,1),end=this.pass(b,0),exit=this.view(a,1.14,1.5),entry=this.view(b,-.14,1.52);
   const length=exit.eye.distanceTo(entry.eye),lift=UP.clone().multiplyScalar(length*.08);
   const outwardA=exit.eye.clone().sub(a.center).normalize(),outwardB=entry.eye.clone().sub(b.center).normalize();
   const curve=new T.CubicBezierCurve3(exit.eye,exit.eye.clone().addScaledVector(outwardA,length*.12).add(lift),entry.eye.clone().addScaledVector(outwardB,length*.12).add(lift),entry.eye);
   const chord=entry.eye.clone().sub(exit.eye).normalize();
   const u=new T.Vector3().crossVectors(chord,Math.abs(chord.y)<.9?UP:new T.Vector3(1,0,0)).normalize(),v=new T.Vector3().crossVectors(chord,u).normalize();
   const halfDiagonal=Math.atan(Math.tan(this.fov*Math.PI/360)*Math.hypot(1,this.aspect)),middle=start.quaternion.clone().slerp(end.quaternion,.5);
   let best=null;
   for(let i=0;i<64;i++){
    const angle=i*Math.PI/32,dir=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
    const up=UP.clone().applyQuaternion(middle);up.addScaledVector(dir,-up.dot(dir));if(up.lengthSq()<.01)up.copy(v);up.normalize();
    const q=rotation(ZERO,dir,up);let penalty=0;
    for(let j=0;j<=16;j++){
     const eye=curve.getPoint(j/16);
     for(const body of [a,b]){const d=body.center.clone().sub(eye),angular=Math.asin(Math.min(.99,body.radius*body.extent/d.length())),limit=Math.cos(Math.min(Math.PI/2,halfDiagonal+angular+.09));penalty=Math.max(penalty,dir.dot(d.normalize())-limit);}
    }
    const outAngle=start.quaternion.angleTo(q),inAngle=q.angleTo(end.quaternion),score=outAngle+inAngle+.08*Math.abs(outAngle-inAngle)+Math.max(0,penalty)*100;
    if(!best||score<best.score)best={score,quaternion:q,outAngle,inAngle,clearance:penalty};
   }
   return {start,end,exit,entry,curve,cruise:best.quaternion,clearance:best.clearance,outTime:Math.max(1.8,best.outAngle/(.58*.8)),inTime:Math.max(1.8,best.inAngle/(.58*.8))};
  }
  build(){
   const old=this.segments?.map(s=>s.duration),segments=[];
   for(let i=0;i<this.bodies.length;i++){
    const a=this.bodies[i],b=this.bodies[i+1];segments.push({kind:"pass",body:a,current:a.id,next:b?.id||a.id,prefetch:[a.id,b?.id].filter(Boolean),duration:5.5});
    if(!b)continue;const x=this.transfer(a,b);
    segments.push({kind:"depart",a,b,x,current:a.id,next:b.id,prefetch:[a.id,b.id],duration:x.outTime});
    segments.push({kind:"cruise",a,b,x,current:a.id,next:b.id,prefetch:[a.id,b.id],duration:1.6});
    segments.push({kind:"arrive",a,b,x,current:b.id,next:this.bodies[i+2]?.id||b.id,prefetch:[b.id,this.bodies[i+2]?.id].filter(Boolean),duration:x.inTime});
   }
   const raw=segments.reduce((n,s)=>n+s.duration,0),scale=Math.max(1,105/raw);let at=0;
   for(let i=0;i<segments.length;i++){const s=segments[i];s.duration=old?.[i]||s.duration*scale;s.start=at;at+=s.duration;s.end=at;}
   this.segments=segments;this.duration=at;this.final=this.pass(this.bodies[this.bodies.length-1],1);
  }
  resize(aspect){if(Math.abs(aspect-this.aspect)<.001)return;this.aspect=aspect;this.build();}
  sample(progress){
   const time=clamp(progress)*this.duration,s=this.segments.find(x=>time<x.end)||this.segments[this.segments.length-1],u=clamp((time-s.start)/s.duration),t=ease(u);let pose;
   if(s.kind==="pass")pose=this.pass(s.body,u);
   else if(s.kind==="depart")pose={eye:s.x.start.eye.clone().lerp(s.x.exit.eye,t),quaternion:s.x.start.quaternion.clone().slerp(s.x.cruise,t),radius:s.a.radius};
   else if(s.kind==="arrive")pose={eye:s.x.entry.eye.clone().lerp(s.x.end.eye,t),quaternion:s.x.cruise.clone().slerp(s.x.end.quaternion,t),radius:s.b.radius};
   else pose={eye:s.x.curve.getPoint(t),quaternion:s.x.cruise.clone(),radius:Math.min(s.a.radius,s.b.radius)};
   if(!pose.look)pose.look=pose.eye.clone().add(new T.Vector3(0,0,-Math.max(.01,pose.radius*5)).applyQuaternion(pose.quaternion));
   return {...pose,current:s.kind==="cruise"&&u>.5?s.b.id:s.current,next:s.next,prefetch:s.prefetch,stage:s.kind,phase:u};
  }
  closing(seconds,direction){
   const t=ease((seconds-8)/7),from=this.final,up=UP.clone().applyQuaternion(from.quaternion),to=rotation(ZERO,direction,up);
   return {...from,eye:from.eye.clone(),quaternion:from.quaternion.clone().slerp(to,t),fov:this.fov+(28-this.fov)*ease((seconds-10)/5)};
  }
 }
 CameraTour.itinerary=ROUTE;CameraTour.ease=ease;root.PlanetaryCreditsCameraTour=CameraTour;
})(globalThis);
