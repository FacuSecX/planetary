/* NASA/JSC/TOPO OEM: EME2000 kilometres and km/s, UTC. No extrapolation.
   Four state vectors, including their velocities, define a degree-7 Hermite
   interpolant. The display clock is always the device's current instant. */
(function(root){
  'use strict';
  const SOURCE='https://nasa-public-data.s3.amazonaws.com/iss-coords/current/ISS_OEM/ISS.OEM_J2K_EPH.txt';
  const MAX_AGE=7*86400000,A=6378.137,E2=6.6943799901413165e-3;
  function validate(data,now=Date.now()){
    if(data?.frame!=='EME2000'||data.timeSystem!=='UTC'||data.originator!=='NASA/JSC/FOD/TOPO'||data.source!==SOURCE||!Array.isArray(data.states)||data.states.length<4)throw Error('La trayectoria de NASA no es válida.');
    const created=Date.parse(data.created);
    if(!Number.isFinite(created)||created>now+3600000||now-created>MAX_AGE)throw Error('La trayectoria de NASA necesita actualizarse.');
    let previous=-Infinity;
    for(const r of data.states){if(r.length!==7||!r.every(Number.isFinite)||r[0]<=previous||Math.hypot(...r.slice(1,4))<6500||Math.hypot(...r.slice(1,4))>7300||Math.hypot(...r.slice(4))<6||Math.hypot(...r.slice(4))>9)throw Error('Los datos orbitales de NASA están incompletos.');previous=r[0];}
    if(now<data.states[0][0]*1000||now>data.states.at(-1)[0]*1000)throw Error('NASA no tiene una trayectoria vigente para esta hora.');
    return data;
  }
  function interpolate(data,ms){
    const rows=data.states,t=ms/1000;
    if(t<rows[0][0]||t>rows.at(-1)[0])return null;
    let lo=0,hi=rows.length-1;
    while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(rows[mid][0]<=t)lo=mid;else hi=mid-1;}
    if(rows[lo][0]===t)return {position:rows[lo].slice(1,4),velocity:rows[lo].slice(4)};
    const start=Math.max(0,Math.min(rows.length-4,lo-1)),nodes=rows.slice(start,start+4),scale=240,x=(t-nodes[0][0])/scale;
    if(nodes.some((r,i)=>i&&r[0]-nodes[i-1][0]>600))return null;
    const position=[0,0,0],velocity=[0,0,0],xs=nodes.map(r=>(r[0]-nodes[0][0])/scale);
    for(let i=0;i<4;i++){
      let L=1,c=0,dL=0;
      for(let j=0;j<4;j++)if(j!==i){L*=(x-xs[j])/(xs[i]-xs[j]);c+=1/(xs[i]-xs[j]);}
      for(let k=0;k<4;k++)if(k!==i){let q=1/(xs[i]-xs[k]);for(let j=0;j<4;j++)if(j!==i&&j!==k)q*=(x-xs[j])/(xs[i]-xs[j]);dL+=q;}
      const d=x-xs[i],H=(1-2*d*c)*L*L,K=d*L*L,dH=-2*c*L*L+(1-2*d*c)*2*L*dL,dK=L*L+2*d*L*dL;
      for(let k=0;k<3;k++){position[k]+=H*nodes[i][k+1]+K*nodes[i][k+4]*scale;velocity[k]+=dH*nodes[i][k+1]/scale+dK*nodes[i][k+4];}
    }
    return {position,velocity};
  }
  function geographic(position,ms){
    const T=root.THREE,P=root.Physics,p=new T.Vector3(...P.render(P.fromEq(position))),basis=P.basis({id:'earth'},ms),r=basis.map(v=>p.dot(new T.Vector3(...v))),x=r[0],y=-r[2],z=r[1],rho=Math.hypot(x,y);
    let latitude=Math.atan2(z,rho*(1-E2));
    for(let i=0;i<8;i++){const n=A/Math.sqrt(1-E2*Math.sin(latitude)**2);latitude=Math.atan2(z+E2*n*Math.sin(latitude),rho);}
    const n=A/Math.sqrt(1-E2*Math.sin(latitude)**2),altitude=rho/Math.cos(latitude)-n;
    return {latitude:latitude*180/Math.PI,longitude:Math.atan2(y,x)*180/Math.PI,altitudeKm:altitude};
  }
  class ISSOrbitData{
    nextAscending(ms){
      if(!this.data)return null;
      const P=root.Physics,pole=P.basis({id:'earth'},ms)[1],height=t=>{const s=interpolate(this.data,t);if(!s)return null;const p=P.render(P.fromEq(s.position));return p.reduce((n,v,i)=>n+v*pole[i],0);};
      let a=ms,za=height(a);
      for(let b=a+60000;b<=ms+7200000;b+=60000){const zb=height(b);if(zb===null)return null;if(za<=0&&zb>0){for(let k=0;k<20;k++){const mid=(a+b)/2;if(height(mid)>0)b=mid;else a=mid;}return (a+b)/2;}a=b;za=zb;}
      return null;
    }
    async load(){
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
      try{
        let lastError;
        for(const url of ['https://raw.githubusercontent.com/FacuSecX/planetary/iss-data/docs/assets/iss/trajectory.json','assets/iss/trajectory.json']){
          try{const response=await fetch(url+'?hour='+Math.floor(Date.now()/3600000),{cache:'no-store',signal:controller.signal});
            if(!response.ok)throw Error('No se pudo descargar la trayectoria de NASA.');
            this.data=validate(await response.json());return this.data;
          }catch(error){lastError=error;}
        }
        throw lastError;
      }finally{clearTimeout(timer);}
    }
    sample(ms=Date.now()){
      if(!this.data||ms-Date.parse(this.data.created)>MAX_AGE)return null;
      const state=interpolate(this.data,ms);if(!state)return null;
      const r=Math.hypot(...state.position),speed=Math.hypot(...state.velocity),mu=398600.4418,a=1/(2/r-speed*speed/mu),geo=geographic(state.position,ms);
      return {...state,...geo,speedKmS:speed,periodSeconds:2*Math.PI*Math.sqrt(a*a*a/mu),created:this.data.created,ageHours:(ms-Date.parse(this.data.created))/3600000,source:SOURCE};
    }
    static validate=validate;
    static interpolate=interpolate;
    static geographic=geographic;
    static source=SOURCE;
  }
  root.ISSOrbitData=ISSOrbitData;
})(globalThis);
