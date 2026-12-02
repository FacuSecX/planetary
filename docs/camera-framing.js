/* Scroll away from a focused body to return to an inertial orbit-control view.
   The last view centre stays fixed in space; no other body becomes an anchor. */
(function(root){
  'use strict';
  const T=root.THREE;
  class PlanetaryCameraFraming {
    constructor(){this.reset();}
    reset(){this.body=null;this.detached=false;this.point=new T.Vector3();}
    releaseOnZoom(body,goalDistance,radius,target){
      if(this.detached||goalDistance<24*Math.max(1e-15,radius))return;
      this.body=body.id;this.detached=true;this.point.copy(target);
    }
    update(body,{positions}){
      this.body=body.id;
      return this.detached?this.point.clone():positions.get(body.id)?.clone()||new T.Vector3();
    }
    getState(){return {body:this.body,detached:this.detached,anchor:this.detached?'space':this.body,fixedPoint:this.detached?this.point.toArray():null};}
  }
  root.PlanetaryCameraFraming=PlanetaryCameraFraming;
})(globalThis);
