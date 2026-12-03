/* Geographic anchors sampled on the rendered mesh at the texture's actual UV. */
(function(root){
 "use strict";
 const T=root.THREE,cache=new WeakMap(),mod=(x,n)=>(x%n+n)%n;
 function sample(geometry,latitude,longitude,centerLongitude=0,cachePoint=true){
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90)return null;
  const position=geometry.attributes.position,uv=geometry.attributes.uv,parameters=geometry.parameters||{};
  const u=mod(.5+(longitude-centerLongitude)/360,1),v=.5+latitude/180;
  let entry=cache.get(geometry);
  if(!entry||entry.revision!==position.version){entry={revision:position.version,points:new Map()};cache.set(geometry,entry);}
  const key=u+":"+v;if(cachePoint&&entry.points.has(key))return entry.points.get(key);
  const W=parameters.widthSegments,H=parameters.heightSegments;
  let result=null;const candidates=[];
  function triangle(ids,targetU){
   const [a,b,c]=ids,ax=uv.getX(a),ay=uv.getY(a),bx=uv.getX(b),by=uv.getY(b),cx=uv.getX(c),cy=uv.getY(c);
   const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<1e-15)return null;
   const x=((by-cy)*(targetU-cx)+(cx-bx)*(v-cy))/den,y=((cy-ay)*(targetU-cx)+(ax-cx)*(v-cy))/den,z=1-x-y;
   if(Math.min(x,y,z)<-1e-6||Math.max(x,y,z)>1.000001)return null;
   const pa=new T.Vector3().fromBufferAttribute(position,a),pb=new T.Vector3().fromBufferAttribute(position,b),pc=new T.Vector3().fromBufferAttribute(position,c);
   const point=pa.clone().multiplyScalar(x).addScaledVector(pb,y).addScaledVector(pc,z),normal=pb.sub(pa).cross(pc.sub(pa)).normalize();
   if(normal.dot(point)<0)normal.negate();return {point,normal,uv:{u,v},mesh:true};
  }
  if(uv&&W&&H){
   const ix=Math.floor(u*W),iy=Math.min(H-1,Math.floor((1-v)*H));
   outer:for(const dy of [0,-1,1])for(const dx of [0,-1,1]){
    const row=iy+dy;if(row<0||row>=H)continue;const raw=ix+dx,col=mod(raw,W),targetU=u-Math.floor(raw/W),b=row*(W+1)+col,a=b+1,c=b+W+1,d=c+1;
    if(row>0){candidates.push([a,b,d]);result=triangle([a,b,d],targetU);}
    if(!result&&row<H-1){candidates.push([b,c,d]);result=triangle([b,c,d],targetU);}
    if(result)break outer;
   }
  }
  // Sphere UVs converge into triangular fans at the poles. Some map coordinates
  // fall between their UV wedges; intersect only the adjacent mesh faces there.
  if(!result&&candidates.length){
   const phi=u*Math.PI*2,theta=(1-v)*Math.PI,direction=new T.Vector3(-Math.cos(phi)*Math.sin(theta),Math.cos(theta),Math.sin(phi)*Math.sin(theta)),ray=new T.Ray(new T.Vector3(),direction);
   for(const ids of candidates){
    const [a,b,c]=ids,pa=new T.Vector3().fromBufferAttribute(position,a),pb=new T.Vector3().fromBufferAttribute(position,b),pc=new T.Vector3().fromBufferAttribute(position,c),point=ray.intersectTriangle(pa,pb,pc,false,new T.Vector3());
    if(!point)continue;
    const weights=T.Triangle.getBarycoord(point,pa,pb,pc,new T.Vector3()),normal=pb.clone().sub(pa).cross(pc.clone().sub(pa)).normalize();if(normal.dot(point)<0)normal.negate();
    result={point,normal,uv:{u,v},sampledUV:{u:uv.getX(a)*weights.x+uv.getX(b)*weights.y+uv.getX(c)*weights.z,v:uv.getY(a)*weights.x+uv.getY(b)*weights.y+uv.getY(c)*weights.z},mesh:true};break;
   }
  }
  if(!result){const point=new T.Vector3(...root.Physics.surface(latitude,longitude-centerLongitude,parameters.radius||1));result={point,normal:point.clone().normalize(),uv:{u,v},mesh:false};}
  if(cachePoint)entry.points.set(key,result);return result;
 }
 function facing(anchor,eye,relief=false){
  const direction=eye.clone().sub(anchor.point),distance=direction.length();if(distance<1e-12)return false;
  const radial=anchor.point.clone().normalize();
  return radial.dot(direction)/distance>(relief ? .12 : .025)&&anchor.normal.dot(direction)>0;
 }
 root.SurfaceAnchors=Object.freeze({sample,facing});
})(globalThis);
