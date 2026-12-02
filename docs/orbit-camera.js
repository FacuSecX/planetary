/* Orbital camera transport. Position + velocity define radial direction and
   orbit normal (NAIF two-vector convention). Parallel transport avoids roll
   jumps when improved orbital data changes the plane. The sky stays in
   inertial coordinates; apparent sky motion comes only from the viewpoint.
   Reference: https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/frames.html */
(function(root){
 "use strict";
 const T=root.THREE;
 class OrbitalCamera {
  constructor(){this.orientation=new T.Quaternion();this.suspend();}
  suspend(){this.key=null;this.radial=null;this.normal=null;}
  reset(){this.orientation.identity();this.suspend();}
  update(key,state){
   if(!state){this.suspend();return;}
   const radial=new T.Vector3(...state.position),velocity=new T.Vector3(...state.velocity);
   if(![...radial.toArray(),...velocity.toArray()].every(Number.isFinite)||radial.lengthSq()===0||velocity.lengthSq()===0){this.suspend();return;}
   radial.normalize();velocity.normalize();
   const normal=new T.Vector3().crossVectors(radial,velocity);
   if(normal.lengthSq()<1e-12){this.suspend();return;}
   normal.normalize();
   if(this.key===key&&this.radial){
    let delta;
    if(this.radial.dot(radial)<-1+1e-10){
     const axis=(this.normal||normal).clone().addScaledVector(this.radial,-(this.normal||normal).dot(this.radial)).normalize();
     delta=new T.Quaternion().setFromAxisAngle(axis,Math.PI);
    }else delta=new T.Quaternion().setFromUnitVectors(this.radial,radial);
    this.orientation.premultiply(delta).normalize();
   }
   // On entry, keep the existing view exactly. Start transport from this epoch.
   this.key=key;this.radial=radial;this.normal=normal;
  }
  compose(local){return this.orientation.clone().multiply(local);}
  localDirection(world){return world.clone().applyQuaternion(this.orientation.clone().invert());}
  getState(){return {active:this.key!==null,body:this.key,orientation:this.orientation.toArray(),radial:this.radial?.toArray()||null,normal:this.normal?.toArray()||null};}
 }
 root.PlanetaryOrbitalCamera=OrbitalCamera;
})(globalThis);
