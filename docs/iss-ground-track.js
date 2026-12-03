/* A read-only, screen-space projection of NASA's Earth-fixed ISS ground track.
   No surface, cloud, material or orbit state is changed by this overlay. */
(function(root){
  'use strict';
  const T=root.THREE,STEP=10000,SPAN=45*60000;
  class ISSGroundTrack{
    constructor(stage){
      this.stage=stage;this.enabled=false;this.brightness=1.15;this.canvas=null;this.forecast=[];this.points=[];this.masks=[];
      this.motion=matchMedia('(prefers-reduced-motion:reduce)');this.state={enabled:false,brightness:this.brightness};
    }
    setBrightness(value){
      const n=Number(value);this.brightness=Number.isFinite(n)?Math.max(.5,Math.min(2,n)):1.15;
      this.state={...this.state,brightness:this.brightness};return this.brightness;
    }
    setEnabled(enabled){
      this.enabled=!!enabled;
      if(this.enabled&&!this.canvas){
        this.canvas=document.createElement('canvas');this.canvas.className='iss-ground-track-canvas';this.canvas.setAttribute('aria-hidden','true');this.stage.append(this.canvas);
      }
      if(this.canvas)this.canvas.hidden=!this.enabled;
      if(!this.enabled){this.clear();this.forecast=[];this.source=null;if(this.canvas){this.canvas.width=1;this.canvas.height=1;}}
      this.state={enabled:this.enabled,brightness:this.brightness};
    }
    clear(){
      if(this.canvas)this.canvas.getContext('2d').clearRect(0,0,this.canvas.width,this.canvas.height);
      this.points=[];this.state={enabled:this.enabled,available:false,brightness:this.brightness};
    }
    anchor(model,state){return root.SurfaceAnchors.sample(model.mesh.geometry,state.latitude,state.longitude,0,false);}
    prepare(data,model,ms){
      const geometry=model.mesh.geometry,revision=geometry.attributes.position.version;
      if(this.source!==data.data||this.geometry!==geometry||this.revision!==revision||ms<this.previousUTC||ms-this.previousUTC>60000){
        this.source=data.data;this.geometry=geometry;this.revision=revision;this.forecast=[];this.nextUTC=Math.floor(ms/STEP)*STEP;this.trimUTC=ms;
      }
      this.previousUTC=ms;
      if(ms-this.trimUTC>60000){this.forecast=this.forecast.filter(p=>p.utc>=ms-STEP);this.trimUTC=ms;}
      for(;this.nextUTC<=ms+SPAN;this.nextUTC+=STEP){
        const state=data.sample(this.nextUTC);if(!state)break;
        this.forecast.push({utc:this.nextUTC,latitude:state.latitude,longitude:state.longitude,anchor:this.anchor(model,state)});
      }
    }
    project(anchor,matrix,camera,width,height){
      const p=anchor.point.clone().applyMatrix4(matrix).project(camera),x=(p.x+1)*width/2,y=(1-p.y)*height/2;
      const inFront=Number.isFinite(x)&&Number.isFinite(y)&&p.z>=-1&&p.z<=1;
      return {x,y,inFront,inView:inFront&&x>=0&&x<=width&&y>=0&&y<=height};
    }
    markerReservation({model,camera,iss,width,height}){
      if(!this.enabled||!iss)return [];
      const p=this.project(this.anchor(model,iss),model.mesh.matrixWorld,camera,width,height);
      return p.inView?[{left:p.x-12,right:p.x+12,top:p.y-12,bottom:p.y+12}]:[];
    }
    uiMasks(){
      const origin=this.stage.getBoundingClientRect(),dialog=this.stage.parentElement,boxes=[];
      for(const selector of ['.flyover-top','.flyover-bottom','#flyover-mobile-panel','#flyover-ground-options','#flyover-music-panel','#flyover-iss-loading']){
        const e=dialog.querySelector(selector);if(!e||e.hidden)continue;
        const r=e.getBoundingClientRect();if(!r.width||!r.height)continue;
        boxes.push({left:r.left-origin.left-3,right:r.right-origin.left+3,top:r.top-origin.top-3,bottom:r.bottom-origin.top+3});
      }
      return boxes;
    }
    update({model,camera,data,iss,ms,now,width,height,occupied=[],craftPolygons=[]}){
      if(!this.enabled||!this.canvas)return;
      if(!iss||!data?.data){this.clear();return;}
      const dpr=Math.min(devicePixelRatio||1,matchMedia('(pointer:coarse)').matches?1.5:2),w=Math.round(width*dpr),h=Math.round(height*dpr);
      if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
      const ctx=this.canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
      this.prepare(data,model,ms);
      const matrix=model.mesh.matrixWorld,eye=camera.position.clone().applyMatrix4(matrix.clone().invert()),anchor=this.anchor(model,iss),marker=this.project(anchor,matrix,camera,width,height);
      const front=root.SurfaceAnchors.facing(anchor,eye,false),points=[{utc:ms,latitude:iss.latitude,longitude:iss.longitude,...marker}],future=this.forecast.filter(p=>p.utc>ms);
      let end='coverage';
      for(const node of future){
        if(!root.SurfaceAnchors.facing(node.anchor,eye,false)){end='horizon';break;}
        points.push({utc:node.utc,latitude:node.latitude,longitude:node.longitude,...this.project(node.anchor,matrix,camera,width,height)});
      }
      this.points=points;
      const alpha=value=>Math.min(.98,value*this.brightness);
      ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=`rgba(224,235,241,${alpha(.26)})`;ctx.lineWidth=.8;ctx.setLineDash([2,5]);
      if(front&&marker.inView){
        // The rendered ISS origin corresponds to the centre of the three-pass view.
        // The endpoint is the actual mesh at its geodetic latitude/longitude.
        const origin=iss.displayPoint.clone().divideScalar(model.body.radius).project(camera);
        ctx.beginPath();ctx.moveTo((origin.x+1)*width/2,(1-origin.y)*height/2);ctx.lineTo(marker.x,marker.y);ctx.stroke();
      }
      ctx.strokeStyle=`rgba(212,231,240,${alpha(.48)})`;ctx.lineWidth=1;ctx.setLineDash([3,6]);ctx.lineDashOffset=0;
      ctx.beginPath();let previous=null;
      for(const p of points){
        if(!p.inFront||Math.abs(p.x)>1e6||Math.abs(p.y)>1e6){previous=null;continue;}
        if(previous)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);previous=p;
      }
      ctx.stroke();ctx.setLineDash([]);
      if(front&&marker.inView){
        const pulse=this.motion.matches?0:(now%2800)/2800;
        if(!this.motion.matches){ctx.strokeStyle=`rgba(212,231,240,${alpha(.17)*(1-pulse)*(1-pulse)})`;ctx.lineWidth=.7;ctx.beginPath();ctx.arc(marker.x,marker.y,3.4+4.1*pulse,0,Math.PI*2);ctx.stroke();}
        ctx.strokeStyle=`rgba(212,231,240,${alpha(.5)})`;ctx.lineWidth=.8;ctx.beginPath();ctx.arc(marker.x,marker.y,3.1,0,Math.PI*2);ctx.stroke();
        ctx.fillStyle=`rgba(239,246,250,${alpha(.86)})`;ctx.beginPath();ctx.arc(marker.x,marker.y,1.7,0,Math.PI*2);ctx.fill();
      }
      // Erase overlay ink, rather than moving geographical coordinates around text.
      // This leaves the original WebGL pixels underneath completely untouched.
      this.masks=[...occupied.map(b=>({left:b.left-5,right:b.right+5,top:b.top-5,bottom:b.bottom+5})),...this.uiMasks()];
      ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';
      for(const box of this.masks)if(Number.isFinite(box.left))ctx.fillRect(box.left,box.top,box.right-box.left,box.bottom-box.top);
      this.shipMasks=craftPolygons;
      for(const polygon of craftPolygons){if(polygon.length<3)continue;ctx.beginPath();polygon.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#000';ctx.stroke();}
      ctx.restore();
      const visible=points.filter(p=>p.inView),masked=this.masks.some(b=>marker.x>=b.left&&marker.x<=b.right&&marker.y>=b.top&&marker.y<=b.bottom);
      this.state={enabled:true,available:true,brightness:this.brightness,utc:ms,latitude:iss.latitude,longitude:iss.longitude,marker:{...marker,visible:front&&marker.inView&&!masked},futureSeconds:(points.at(-1).utc-ms)/1000,visibleFutureSeconds:visible.length?(visible.at(-1).utc-ms)/1000:0,end,forecastNodes:this.forecast.length};
    }
    dispose(){this.canvas?.remove();this.canvas=null;this.forecast=[];this.points=[];this.source=null;this.geometry=null;this.enabled=false;this.state={enabled:false,brightness:this.brightness};}
  }
  root.ISSGroundTrack=ISSGroundTrack;
})(globalThis);
