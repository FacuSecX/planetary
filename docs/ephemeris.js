/* JPL SPK position polynomials. Geometric, simultaneous ICRF coordinates.
   Source records are compiled into annual, lazily loaded, compressed packages. */
(function(root){
 'use strict';
 const EPOCH=Date.UTC(2000,0,1,12);
 const ids={sun:10,mercury:199,venus:299,earth:399,mars:499,jupiter:599,saturn:699,uranus:799,neptune:899,pluto:999,ceres:2000001,haumea:2136108,makemake:2136472,eris:2136199};
 // Major-body packages cover 2025-2099; minor satellites retain their individual coverage.
 // Future UTC conversion uses the last known TAI-UTC=37 s; future leap seconds are unknown.
 // TDB-TT is periodic and below 2 ms, below this renderer's temporal precision.
 const et=ms=>(ms-EPOCH)/1000+69.184;
 function number(id){return typeof id==='number'?id:ids[id]??(/^m\d+$/.test(id)?Number(id.slice(1)):null);}
 function cheb(view,offset,n,x,derivative=false,scale=null){
  let b1=0,b2=0,d1=0,d2=0;
  for(let k=n-1;k>=1;k--){const c=scale===null?view.getFloat32(offset+8+(k-1)*4,true):view.getInt32(offset+8+(k-1)*4,true)*scale,b=2*x*b1-b2+c,d=2*b1+2*x*d1-d2;b2=b1;b1=b;d2=d1;d1=d;}
  return derivative?b1+x*d1-d2:view.getFloat64(offset,true)+x*b1-b2;
 }
 class Ephemeris{
  constructor(){this.manifest=null;this.cache=new Map();this.pending=new Map();this.failure=null;this.revision=0;this.retryAfter=new Map();this.queue=[];this.workers=0;}
  supported(ms){const y=new Date(ms).getUTCFullYear();return y>=2025&&y<=2099;}
  groups(bodies){return [...new Set(['solar','ceres','haumea','makemake','eris',...bodies.filter(b=>b.parent&&b.parent!=='earth'&&/^\d+$/.test(b.code||'')).map(b=>this.manifest?.bodyGroups[b.code]||b.parent)])];}
  available(year,group){return year>=(this.manifest?.firstYear||2025)&&year<=(this.manifest?.groupLastYear?.[group]??this.manifest?.lastYear??(group.endsWith('-minor')?2049:2099));}
  covered(ms,bodies=[]){const year=new Date(ms).getUTCFullYear();return this.supported(ms)&&!!this.manifest&&this.groups(bodies).every(g=>this.available(year,g));}
  ready(ms,bodies=[]){const year=new Date(ms).getUTCFullYear();return !this.supported(ms)||!!this.manifest&&this.groups(bodies).every(g=>!this.available(year,g)||this.cache.has(year+'-'+g));}
  async loadManifest(){if(this.manifest)return this.manifest;if(this.pending.has('manifest'))return this.pending.get('manifest');const p=this.fetch('ephemeris/manifest.json?v=2').then(r=>{if(!r.ok)throw Error('No se pudo cargar la referencia orbital JPL');return r.json();}).then(d=>this.manifest=d);this.pending.set('manifest',p);try{return await p;}finally{this.pending.delete('manifest');}}
  async load(year,group){
   const key=year+'-'+group;if(this.cache.has(key))return;if(this.pending.has(key))return this.pending.get(key);
   const job=(async()=>{await this.loadManifest();const response=await this.fetch('ephemeris/'+key+'.bin.gz?v=1');if(!response.ok)throw Error('No se pudo cargar la efeméride de '+year+' ('+group+')');
    let bytes=await response.arrayBuffer();const h=new Uint8Array(bytes);
    if(h[0]===31&&h[1]===139){if(!root.DecompressionStream)throw Error('El navegador no puede abrir las efemérides comprimidas');bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();}
    const view=new DataView(bytes),length=view.getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,length))),start=4+length,segments=new Map();
    for(const s of head.segments||[])segments.set(s.id,{...s,view,offset:start+s.offset,stride:3*(8+s.degree*4)});
    this.cache.set(key,{head,view,start,segments,used:performance.now()});this.revision++;
    if(this.cache.size>24){const old=[...this.cache.entries()].sort((a,b)=>a[1].used-b[1].used);for(const [k] of old.slice(0,this.cache.size-24))if(!k.startsWith(year+'-'))this.cache.delete(k);}
   })();this.pending.set(key,job);try{await job;this.failure=null;}catch(e){this.failure=e.message;throw e;}finally{this.pending.delete(key);}
  }
  async prepare(ms,bodies=[]){if(!this.supported(ms))return;await this.loadManifest();const year=new Date(ms).getUTCFullYear();await Promise.all(this.groups(bodies).filter(g=>this.available(year,g)).map(g=>this.load(year,g)));}
  async fetch(url){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
   try{const response=await fetch(url,{signal:controller.signal});const bytes=await response.arrayBuffer();return new Response(bytes,{status:response.status,statusText:response.statusText,headers:response.headers});}
   finally{clearTimeout(timeout);}
  }
  /* Drop obsolete queued years at high speeds. Downloads never gate rendering. */
  update(ms,bodies=[],rate=1){
   const wanted=[];
   if(this.supported(ms)){
    const year=new Date(ms).getUTCFullYear(),groups=this.groups(bodies),edge=rate>=0?Date.UTC(year+1,0,1):Date.UTC(year,0,1);
    for(const group of groups)if(this.available(year,group))wanted.push([year,group]);
    if(rate&&Math.abs(edge-ms)<Math.max(15*86400000,Math.abs(rate)*4000)){
     const next=year+(rate>0?1:-1);if(next>=2025&&next<=2099)for(const group of groups)if(this.available(next,group))wanted.push([next,group]);
    }
   }
   this.queue=wanted;this.pump();
  }
  pump(){
   while(this.workers<3&&this.queue.length){
    const [year,group]=this.queue.shift(),key=year+'-'+group;
    if(this.cache.has(key)||this.pending.has(key)||(this.retryAfter.get(key)||0)>performance.now())continue;
    this.workers++;
    this.load(year,group).then(()=>this.retryAfter.delete(key)).catch(()=>this.retryAfter.set(key,performance.now()+30000)).finally(()=>{this.workers--;this.pump();});
   }
  }
  prefetch(ms,bodies=[],direction=1){this.update(ms,bodies,direction);}
  segment(id,ms){const group=this.manifest?.bodyGroups[String(id)],pkg=group&&this.cache.get(new Date(ms).getUTCFullYear()+'-'+group),s=pkg?.segments.get(id);if(s)pkg.used=performance.now();return s||null;}
  hermite(id,ms){const key=Object.keys(ids).find(k=>ids[k]===id);if(!['ceres','haumea','makemake','eris'].includes(key))return null;const pkg=this.cache.get(new Date(ms).getUTCFullYear()+'-'+key);if(!pkg)return null;const h=pkg.head,i=Math.max(0,Math.min(h.count-2,Math.floor((et(ms)-h.start)/h.interval))),t=(et(ms)-h.start)/h.interval-i,t2=t*t,t3=t2*t;
   const pos=[],vel=[];for(let k=0;k<3;k++){const a=pkg.view.getFloat64(pkg.start+(i*6+k)*8,true),b=pkg.view.getFloat64(pkg.start+((i+1)*6+k)*8,true),u=pkg.view.getFloat64(pkg.start+(i*6+k+3)*8,true)*h.interval,v=pkg.view.getFloat64(pkg.start+((i+1)*6+k+3)*8,true)*h.interval;pos.push((2*t3-3*t2+1)*a+(t3-2*t2+t)*u+(-2*t3+3*t2)*b+(t3-t2)*v);vel.push(((6*t2-6*t)*a+(3*t2-4*t+1)*u+(-6*t2+6*t)*b+(3*t2-2*t)*v)/h.interval);}
   return {position:pos,velocity:vel,center:10};
  }
  analytic(id,ms,velocity=true){const a=this.manifest?.analytic[String(id)];if(!a||et(ms)<a.start||et(ms)>a.end)return null;const q=a.parameters,d=et(ms)-q[0],e=Math.hypot(q[2],q[3]),inc=2*Math.atan(Math.hypot(q[5],q[6])),peri=Math.atan2(q[2],q[3])+q[7]*d,node=Math.atan2(q[5],q[6])+q[9]*d,M=q[4]+q[8]*d-peri,rad=180/Math.PI;
   const local=Physics.ellipse(q[1],e,inc*rad,node*rad,(peri-node)*rad,M),n=[Math.cos(q[11])*Math.cos(q[10]),Math.cos(q[11])*Math.sin(q[10]),Math.sin(q[11])],x=[-Math.sin(q[10]),Math.cos(q[10]),0],y=Physics.cross(n,x),position=x.map((v,k)=>v*local[0]+y[k]*local[1]+n[k]*local[2]);let derivative=null;
   if(velocity){
    // A ten-second difference avoids cancellation in distant type-17 states.
    // Keep both evaluations inside the kernel's validity interval at its edges.
    const before=Math.max(ms-5000,EPOCH+(a.start-69.184)*1000+1),after=Math.min(ms+5000,EPOCH+(a.end-69.184)*1000-1),p0=this.analytic(id,before,false),p1=this.analytic(id,after,false);
    if(p0&&p1&&after>before)derivative=p1.position.map((v,i)=>(v-p0.position[i])*1000/(after-before));
   }
   return {position,velocity:derivative,center:a.center};
  }
  state(id,ms,seen=new Set()){
   id=number(id);if(id===0)return {position:[0,0,0],velocity:[0,0,0]};if(id===null||!this.supported(ms)||seen.has(id))return null;seen.add(id);
   let raw=this.hermite(id,ms)||this.analytic(id,ms);const s=this.segment(id,ms);
   if(s){const i=Math.max(0,Math.min(s.count-1,Math.floor((et(ms)-s.start)/s.interval))),x=2*((et(ms)-s.start)/s.interval-i)-1,n=s.degree+1,offset=s.offset+i*s.stride,axisStride=8+s.degree*4;raw={position:[0,1,2].map(k=>cheb(s.view,offset+k*axisStride,n,x,false,s.scales?.[k]??null)),velocity:[0,1,2].map(k=>cheb(s.view,offset+k*axisStride,n,x,true,s.scales?.[k]??null)*2/s.interval),center:s.center};}
   if(!raw)return null;const parent=this.state(raw.center,ms,seen);if(!parent)return null;return {position:raw.position.map((x,i)=>x+parent.position[i]),velocity:(raw.velocity||[0,0,0]).map((x,i)=>x+parent.velocity[i])};
  }
  relative(id,center,ms){const a=this.state(id,ms),b=this.state(center,ms);return a&&b?{position:a.position.map((x,i)=>x-b.position[i]),velocity:a.velocity.map((x,i)=>x-b.velocity[i])}:null;}
  heliocentric(id,ms){return this.relative(id,10,ms);}
 }
 root.JPLEphemeris=new Ephemeris();root.JPLEphemeris.et=et;root.JPLEphemeris.id=number;
})(globalThis);
