/* Quiet names for visible background bodies in flight scenes only. */
(function(root){
  'use strict';
  const T=root.THREE;
  const hull=points=>{
    const sorted=points.slice().sort((a,b)=>a.x-b.x||a.y-b.y),cross=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x),lower=[],upper=[];
    for(const p of sorted){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p);}
    for(const p of sorted.slice().reverse()){while(upper.length>1&&cross(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p);}
    return lower.slice(0,-1).concat(upper.slice(0,-1));
  };
  const overlaps=(a,b)=>a.left<b.right+10&&a.right>b.left-10&&a.top<b.bottom+10&&a.bottom>b.top-10;
  class FlightBodyLabels{
    constructor(stage){
      this.layer=document.createElement('div');this.layer.className='earth-flight-labels flight-body-labels';this.layer.setAttribute('aria-hidden','true');stage.append(this.layer);
      this.stage=stage;this.items=new Map();this.visible=[];this.ray=new T.Raycaster();this.shipCorners=[];
    }
    craftBox(craft,camera,width,height){
      // Cache the model's local bounds once, including its asynchronously loaded form.
      if(this.craft!==craft||this.ready!==craft.userData.modelReady){
        this.craft=craft;this.ready=craft.userData.modelReady;
        const inverse=craft.matrixWorld.clone().invert();this.shipCorners=[];
        craft.traverse(node=>{
          if(!node.isMesh||!node.geometry)return;
          if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
          const matrix=new T.Matrix4().multiplyMatrices(inverse,node.matrixWorld);
          const bounds=node.geometry.boundingBox,corners=[];
          if(!bounds.isEmpty())for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])corners.push(new T.Vector3(x,y,z).applyMatrix4(matrix));
          if(corners.length)this.shipCorners.push(corners);
        });
      }
      const total={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};this.projectedShipBoxes=[];this.projectedShipPolygons=[];
      for(const corners of this.shipCorners){
        const projected=[];
        const box={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
        for(const corner of corners){
          const p=corner.clone().applyMatrix4(craft.matrixWorld).project(camera);
          if(p.z<-1||p.z>1)continue;
          const x=(p.x+1)*width/2,y=(1-p.y)*height/2;projected.push({x,y});
          box.left=Math.min(box.left,x-4);box.right=Math.max(box.right,x+4);box.top=Math.min(box.top,y-4);box.bottom=Math.max(box.bottom,y+4);
        }
        if(Number.isFinite(box.left)){this.projectedShipPolygons.push(hull(projected));this.projectedShipBoxes.push(box);total.left=Math.min(total.left,box.left);total.right=Math.max(total.right,box.right);total.top=Math.min(total.top,box.top);total.bottom=Math.max(total.bottom,box.bottom);}
      }
      return total;
    }
    update({models,primary,vehicle,sun,camera,craft,shipCamera,width,height,occupied=[],craftBoxReady=false}){
      for(const element of this.items.values())element.hidden=true;
      this.visible=[];
      if(this.layoutWidth!==width||this.layoutHeight!==height){
        this.layoutWidth=width;this.layoutHeight=height;
        const origin=this.stage.getBoundingClientRect(),dialog=this.stage.parentElement;
        this.top=(dialog.querySelector('.flyover-top')?.getBoundingClientRect().bottom??origin.top+102)-origin.top+8;
        this.bottom=(dialog.querySelector('.flyover-bottom')?.getBoundingClientRect().top??origin.bottom-124)-origin.top-8;
      }
      if(!craftBoxReady)this.craftBox(craft,shipCamera,width,height);
      const boxes=[...occupied,...this.projectedShipBoxes],candidates=[{id:'sun',name:'Sol',position:sun.position,radius:sun.scale.x}];
      for(const [id,m] of models){
        if(id===primary||!m.group.visible||(vehicle==='iss'&&id!=='m301'))continue;
        candidates.push({id,name:m.body.name,position:m.group.position,radius:m.group.scale.x});
      }
      // The host planet is the most useful reference when orbiting one of its moons.
      candidates.sort((a,b)=>b.radius/b.position.distanceTo(camera.position)-a.radius/a.position.distanceTo(camera.position));
      for(const item of candidates){
        if(this.visible.length>=(vehicle==='iss'?2:3))break;
        const projected=item.position.clone().project(camera);
        if(projected.z<-1||projected.z>1||Math.abs(projected.x)>1||Math.abs(projected.y)>1)continue;
        const direction=item.position.clone().sub(camera.position),distance=direction.length();direction.divideScalar(distance);
        this.ray.set(camera.position,direction);this.ray.near=0;this.ray.far=Math.max(0,distance-item.radius);
        const blockers=[];
        for(const [id,m] of models)if(id!==item.id&&m.group.visible){blockers.push(m.mesh);if(m.ring)blockers.push(m.ring);}
        if(this.ray.intersectObjects(blockers,false).length)continue;
        const centerX=(projected.x+1)*width/2,centerY=(1-projected.y)*height/2;
        if(this.projectedShipBoxes.some(b=>centerX>b.left&&centerX<b.right&&centerY>b.top&&centerY<b.bottom))continue;
        // Project the lower edge of the disc with the current camera roll included.
        const down=new T.Vector3(0,-1,0).applyQuaternion(camera.quaternion);
        const edge=item.position.clone().addScaledVector(down,item.radius).project(camera);
        const radiusPx=Math.abs((edge.y-projected.y)*height/2),half=Math.max(24,item.name.length*3.2+8);
        const placements=[
          [centerX,centerY+Math.max(5,radiusPx)+20],
          [centerX-radiusPx-half-12,centerY+8],
          [centerX+radiusPx+half+12,centerY+8]
        ];
        // A nearby host planet can fill the background. Use a quiet spot on its
        // visible disc if the craft covers the usual placement below its limb.
        if(radiusPx>80)for(const side of [-1,1])for(const vertical of [-.3,.3])placements.push([centerX+side*Math.min(radiusPx*.65,width*.28),centerY+vertical*radiusPx+8]);
        let placement;
        for(const [x,y] of placements){
          const box={left:x-half,right:x+half,top:y-18,bottom:y+5};
          if(box.left<24||box.right>width-24||box.top<this.top||box.bottom>this.bottom||boxes.some(b=>overlaps(box,b)))continue;
          placement={x,y,box};break;
        }
        if(!placement)continue;
        const {x,y,box}=placement;
        let element=this.items.get(item.id);
        if(!element){element=document.createElement('span');element.className='earth-flight-label flight-body-label';element.textContent=item.name;this.layer.append(element);this.items.set(item.id,element);}
        element.hidden=false;element.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`;
        boxes.push(box);this.visible.push({id:item.id,name:item.name,x,y,centerX,centerY,radiusPx});
      }
    }
    dispose(){this.layer.remove();this.items.clear();this.visible=[];this.shipCorners=[];this.craft=null;}
  }
  root.FlightBodyLabels=FlightBodyLabels;
})(globalThis);
