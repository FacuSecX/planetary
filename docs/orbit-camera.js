/* Close, slow views follow a body's own rotation so a region crosses day/night.
   Blend back to the orbital/stable reference at high rates, distance or a pole.
   The clock, physical light and manual controls remain independent. Transport
   only the current angular velocity: never chase a longitude or bank turns. */
(function(root){
 "use strict";
 const T=root.THREE,DEG=Math.PI/180;
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10);};
 class OrbitalCamera {
  constructor(){this.orientation=new T.Quaternion();this.suspend();}
  suspend(){this.key=null;this.radial=null;this.normal=null;this.velocity=new T.Vector3();this.reference="stable";this.followWeight=0;this.rotationFollowWeight=0;this.demand=0;this.rotationDemand=0;}
  reset(){this.orientation.identity();this.suspend();}
  static rotationState(body,ms){
   if(body.id==='sun')return null;
   const a=root.PlanetaryOrientation?.basis(body,ms),b=root.PlanetaryOrientation?.basis(body,ms+1000);
   if(!a||!b)return null;
   const quaternion=basis=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(...basis.map(v=>new T.Vector3(...v))));
   const delta=quaternion(b).multiply(quaternion(a).invert()).normalize();
   // Use the shortest one-second physical rotation, including pole motion and
   // retrograde signs, rather than differences between rendered frame angles.
   if(delta.w<0)delta.set(-delta.x,-delta.y,-delta.z,-delta.w);
   const sine=Math.hypot(delta.x,delta.y,delta.z);
   return {velocity:sine>1e-15?[delta.x,delta.y,delta.z].map(v=>v*2*Math.atan2(sine,delta.w)/sine):[0,0,0]};
  }
  update(key,state,{dt=0,rate=0,distance=Infinity,radius=0,view=[0,0,-1],rotation=null}={}){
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
   const spin=new T.Vector3(...(rotation?.velocity||[0,0,0]));
   if(!spin.toArray().every(Number.isFinite))spin.set(0,0,0);
   const spinSpeed=spin.length(),spinDemand=spinSpeed*Math.abs(rate);
   // The close-view 1/5/10 minute presets follow the actual surface rotation.
   // Distance and pole safeguards still apply; higher presets keep the stable
   // reference. Velocity easing never chases a previously selected longitude.
   const rotationRateWeight=Math.abs(rate)<=600?1:1-smooth((spinDemand/DEG-2)/4);
   const spinWeight=spinSpeed>0?rotationRateWeight*(1-smooth((framing-6)/10))*(1-smooth((Math.abs(look.dot(spin.clone().divideScalar(spinSpeed)))-.85)/.13)):0;
   this.key=key;this.radial=radial;this.normal=normal;this.demand=demand;this.followWeight=weight;
   this.rotationDemand=spinDemand;this.rotationFollowWeight=spinWeight;
   this.reference=spinWeight>.95?"rotation":spinWeight>0?"adaptive":weight===0?"stable":weight>.95?"orbital":"adaptive";
   // Sampling continues in a stable reference. Only automatic view transport
   // is absent; translation, drag, zoom and the simulated time keep working.
   if(entering||!rate||!(dt>0)){
    this.velocity.set(0,0,0);return;
   }
   // A slow rendered frame must not make the camera lose the body's rotation.
   // Keep the original orbital limit, and discard long stalls rather than
   // storing motion to replay after the view becomes responsive again.
   dt=Math.min(spinWeight>0?.5:.1,dt);
   const desired=angular.multiplyScalar(rate*weight*(1-spinWeight));
   // Orbital transport stays unbanked. Surface following carries the complete
   // physical spin, including its optical component: discarding that part
   // would slowly turn the continent/pole relative to the screen at latitude.
   desired.addScaledVector(look,-desired.dot(look));
   desired.addScaledVector(spin,rate*spinWeight);
   this.velocity.lerp(desired,1-Math.exp(-dt*8));
   if(spinWeight===0)this.velocity.addScaledVector(look,-this.velocity.dot(look));
   if(desired.lengthSq()===0&&this.velocity.lengthSq()<1e-16)this.velocity.set(0,0,0);
   const speed=this.velocity.length();
   if(speed>1e-12)this.orientation.premultiply(new T.Quaternion().setFromAxisAngle(this.velocity.clone().divideScalar(speed),speed*dt)).normalize();
  }
  compose(local){return this.orientation.clone().multiply(local);}
  localDirection(world){return world.clone().applyQuaternion(this.orientation.clone().invert());}
  getState(){return {active:this.key!==null,body:this.key,reference:this.reference,followWeight:this.followWeight,automaticSpeedDegrees:this.velocity.length()/DEG,orbitalDemandDegrees:this.demand/DEG,rotationDemandDegrees:this.rotationDemand/DEG,rotationFollowWeight:this.rotationFollowWeight,orientation:this.orientation.toArray(),radial:this.radial?.toArray()||null,normal:this.normal?.toArray()||null};}
 }
 root.PlanetaryOrbitalCamera=OrbitalCamera;
})(globalThis);
