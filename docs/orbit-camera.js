/* Adaptive camera reference. The clock, scientific states and manual controls
   stay independent. Use an orbital reference only for comfortable close views;
   high time rates, distant framing and overhead views use an inertial reference.
   Integrate only the current reference velocity: no stored turns or catch-up. */
(function(root){
 "use strict";
 const T=root.THREE,DEG=Math.PI/180;
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10);};
 class OrbitalCamera {
  constructor(){this.orientation=new T.Quaternion();this.suspend();}
  suspend(){this.key=null;this.radial=null;this.normal=null;this.velocity=new T.Vector3();this.reference="stable";this.followWeight=0;this.demand=0;}
  reset(){this.orientation.identity();this.suspend();}
  update(key,state,{dt=0,rate=0,distance=Infinity,radius=0,view=[0,0,-1]}={}){
   if(!state){this.suspend();return;}
   const radial=new T.Vector3(...state.position),physicalVelocity=new T.Vector3(...state.velocity),look=new T.Vector3(...view);
   if(![...radial.toArray(),...physicalVelocity.toArray(),...look.toArray(),rate].every(Number.isFinite)||radial.lengthSq()===0||physicalVelocity.lengthSq()===0||look.lengthSq()===0){this.suspend();return;}
   const radiusSquared=radial.lengthSq(),angular=new T.Vector3().crossVectors(radial,physicalVelocity).divideScalar(radiusSquared);
   if(angular.lengthSq()===0){this.suspend();return;}
   const normal=angular.clone().normalize();radial.normalize();look.normalize();
   const demand=angular.length()*Math.abs(rate),framing=radius>0?distance/radius:Infinity;
   const rateWeight=1-smooth((demand/DEG-4)/6);
   const distanceWeight=1-smooth((framing-12)/20);
   const overheadWeight=1-smooth((Math.abs(look.dot(normal))-.5)/.35);
   const weight=rateWeight*distanceWeight*overheadWeight;
   const entering=this.key!==key;
   this.key=key;this.radial=radial;this.normal=normal;this.demand=demand;this.followWeight=weight;
   this.reference=weight===0?"stable":weight>.95?"orbital":"adaptive";
   // Sampling continues in a stable reference. Only automatic view transport
   // is absent; translation, drag, zoom and the simulated time keep working.
   if(entering||!rate||!weight||!(dt>0)){
    this.velocity.set(0,0,0);return;
   }
   dt=Math.min(.1,dt);
   const desired=angular.multiplyScalar(rate*weight);
   // Remove optical-axis rotation: orbital following must not roll the image.
   desired.addScaledVector(look,-desired.dot(look));
   this.velocity.lerp(desired,1-Math.exp(-dt*8));
   this.velocity.addScaledVector(look,-this.velocity.dot(look));
   const speed=this.velocity.length();
   if(speed>1e-12)this.orientation.premultiply(new T.Quaternion().setFromAxisAngle(this.velocity.clone().divideScalar(speed),speed*dt)).normalize();
  }
  compose(local){return this.orientation.clone().multiply(local);}
  localDirection(world){return world.clone().applyQuaternion(this.orientation.clone().invert());}
  getState(){return {active:this.key!==null,body:this.key,reference:this.reference,followWeight:this.followWeight,automaticSpeedDegrees:this.velocity.length()/DEG,orbitalDemandDegrees:this.demand/DEG,orientation:this.orientation.toArray(),radial:this.radial?.toArray()||null,normal:this.normal?.toArray()||null};}
 }
 root.PlanetaryOrbitalCamera=OrbitalCamera;
})(globalThis);
