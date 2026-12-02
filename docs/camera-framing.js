/* Wide moon views follow the host's translation in inertial axes. The camera
   never inherits the moon's orbital turn or the planet's axial rotation. */
(function(root){
  'use strict';
  const T=root.THREE,P=root.Physics;
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(x*(x*6-15)+10);};
  class PlanetaryCameraFraming {
    constructor(){this.reset();}
    reset(){this.body=null;this.detached=false;this.parentWeight=0;this.sunWeight=0;this.anchor=null;}
    releaseOnZoom(body,goalDistance,radius){
      if(goalDistance>=24*Math.max(1e-15,radius))this.detached=true;
    }
    approach(value,goal,dt){
      const next=value+(goal-value)*(1-Math.exp(-6*Math.max(0,dt)));
      return Math.abs(next-goal)<1e-8?goal:next;
    }
    update(body,{positions,parent,real,distance,fov,aspect,dt}){
      this.body=body.id;
      const point=positions.get(body.id)?.clone()||new T.Vector3();
      const primary=parent||body,primaryPoint=positions.get(primary.id)||point;
      const halfField=distance*Math.sin(Math.atan(Math.tan(fov*Math.PI/360)*Math.min(1,aspect)));
      const lunarSpan=parent?(body.a*(1+(body.e||0))*P.mscale(body,parent,real)||point.distanceTo(primaryPoint)):0;
      const solarSpan=Math.max(1e-15,primary.a*(1+(primary.e||0))*P.pscale(primary,real)||primaryPoint.length());
      const parentGoal=parent?ease((halfField/Math.max(1e-15,lunarSpan)-.6)/.8):0;
      const solarStart=Math.max(solarSpan*.7,lunarSpan*2.2);
      const sunGoal=primary.id==='sun'?1:ease((halfField-solarStart)/(Math.max(solarSpan,lunarSpan)*1.1));
      this.parentWeight=this.approach(this.parentWeight,parentGoal,dt);
      this.sunWeight=this.approach(this.sunWeight,sunGoal,dt);
      if(this.parentWeight>0||this.sunWeight>0)this.detached=true;
      if(parent)point.lerp(primaryPoint,this.parentWeight);
      point.lerp(positions.get('sun')||new T.Vector3(),this.sunWeight);
      this.anchor=this.sunWeight===1?'sun':parent&&this.parentWeight===1?parent.id:body.id;
      return point;
    }
    getState(){return {body:this.body,detached:this.detached,anchor:this.anchor,parentWeight:this.parentWeight,sunWeight:this.sunWeight};}
  }
  root.PlanetaryCameraFraming=PlanetaryCameraFraming;
})(globalThis);
