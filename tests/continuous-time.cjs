
const fs=require('fs'),vm=require('vm'),assert=require('assert');
global.window=global;const repo=require('path').resolve(__dirname,'..');
for(const f of ['vendor/astronomy.min.js','data.js','Catalog.js','body-facts.js','rotation-data.js','ephemeris.js','rotation-model.js','physics.js','continuous-motion.js'])vm.runInThisContext(fs.readFileSync(repo+'/docs/'+f,'utf8'),{filename:f});
const P=Physics,planets=Data.bodies,moons=P.enrich(Catalog.moons,Data.moonFacts,planets),all=[...planets,...moons],parents=new Map(planets.map(b=>[b.id,b]));
for(const b of all){Object.assign(b,BodyFacts.bodies[b.id]||{});const rate=IAURotationData['BODY'+PlanetaryOrientation.code(b)+'_PM']?.[1];if(rate&&!b.rotation)b.rotation=360*24/rate;}
const dates=['1799-12-31','2024-12-31','2049-12-31','2050-12-31','2051-01-01','2100-01-01','2500-01-01','2999-12-31','3000-01-01','3001-01-01','10000-01-01','100000-01-01','-003001-01-01','-100000-01-01'].map(s=>Date.parse(s));dates.push(1e20,-1e20);
const failures=[],unknown=new Set(),checks=[];
for(const ms of dates){let moving=0,spinning=0;const snap=P.snapshot(planets,ms);for(const b of all){try{const parent=parents.get(b.parent),at=t=>b.parent?P.relative(b,t,parent):P.heliocentric(b,t),p=at(ms),q=at(ms+P.DAY*.017);
 if(!p){unknown.add(b.id);continue;}
 assert(p.every(Number.isFinite)&&q.every(Number.isFinite),'finite position');
 if(b.id!=='sun'){assert(P.norm(P.add(q,P.scale(p,-1)))>0,'moving orbit');moving++;}
 const r=b.parent?p:null,n=b.parent?at(ms+60000):null,x=P.basis(b,ms,r,n),y=P.basis(b,ms+3600000,r,n);
 assert(x.flat().every(Number.isFinite)&&y.flat().every(Number.isFinite),'finite orientation');
 for(const v of x)assert(Math.abs(P.norm(v)-1)<1e-5,'unit basis');
 if(b.rotation||PlanetaryOrientation.angles(b,ms)?.rate||b.id==='earth'){assert(P.norm(P.add(x[0],P.scale(y[0],-1)))>1e-10,'spinning');spinning++;}
 }catch(e){failures.push({id:b.id,ms,error:e.message});}}
 checks.push({ms,moving,spinning});console.log(JSON.stringify(checks.at(-1)));}
// Two-body propagation preserves its seed and tangential velocity.
const circular=P.continuation([1000,0,0],[0,1,0],0,1000);assert(P.norm(P.add(circular(0),[-1000,0,0]))<1e-9);assert(P.norm(P.add(circular(100),[-1000,-.1,0]))<.00001);
// Smooth update at an identical simulated date, including opposite directions.
const native=JPLEphemeris.heliocentric,ms=Date.UTC(2027,0,1),body=planets.find(b=>b.id==='earth'),motion=new ContinuousMotion();
JPLEphemeris.heliocentric=()=>null;const first=motion.sample(body,ms,0,null,null);
JPLEphemeris.heliocentric=()=>({position:P.scale(P.scale(first,-1),P.AU),velocity:[0,30,0]});
const start=motion.sample(body,ms,1000,null,null);assert(P.norm(P.add(start,P.scale(first,-1)))<1e-10,'no arrival jump');
let prev=start,maxStep=0,minRadius=Infinity;
for(let t=1016;t<=18000;t+=16){const p=motion.sample(body,ms,t,null,null);maxStep=Math.max(maxStep,P.norm(P.add(p,P.scale(prev,-1))));minRadius=Math.min(minRadius,P.norm(p));prev=p;}
assert(maxStep<.01&&minRadius>.9*P.norm(first),'orbital interpolation stays outside center');
JPLEphemeris.heliocentric=native;
const results={catalog:all.length,checks,unknown:[...unknown],failures,maxStep,minRadius};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(results,null,2));console.log(JSON.stringify({failures:failures.slice(0,10),count:failures.length,unknown:[...unknown]}));assert(!failures.length);assert.deepStrictEqual([...unknown],['mcatalog-saturn-s2009s1']);assert(checks.every(c=>c.moving===all.length-2));

// The long-term approximation must join without a phase jump in either direction.
for(const edge of [P.boundedTime(-1e20),P.boundedTime(1e20)])for(const sign of [-1,1])for(const b of all){
 const parent=parents.get(b.parent),at=t=>b.parent?P.relative(b,t,parent):P.heliocentric(b,t),a=at(edge),z=at(edge+sign);
 if(a&&b.id!=='sun')assert(P.norm(P.add(a,P.scale(z,-1)))/P.norm(a)<1e-5,'boundary phase continuity '+b.id);
 const x=P.basis(b,edge,b.parent?a:null,b.parent?at(edge+60000):null),y=P.basis(b,edge+sign,b.parent?z:null,b.parent?at(edge+60000+sign):null);
 assert(P.norm(P.add(x[0],P.scale(y[0],-1)))<1e-4,'boundary spin continuity '+b.id);
}
// Network scheduling stays bounded and replaces obsolete queued years.
(async()=>{
 const E=new JPLEphemeris.constructor(),calls=[];let release;const gate=new Promise(resolve=>release=resolve);
 E.load=async(year,group)=>{calls.push([year,group]);await gate;E.cache.set(year+'-'+group,{});};
 E.update(Date.UTC(2026,0,1),[],31557600);E.update(Date.UTC(2040,0,1),[],-31557600);
 assert(E.workers===3&&calls.length===3,'bounded concurrent requests');assert(E.queue.every(q=>q[0]===2040||q[0]===2039),'obsolete queued years removed');
 release();for(let n=0;n<20;n++)await Promise.resolve();assert(!E.workers,'downloads completed');
 const F=new JPLEphemeris.constructor();let failures=0;F.load=async()=>{failures++;throw Error('offline')};
 F.update(Date.UTC(2026,0,1));for(let n=0;n<20;n++)await Promise.resolve();const count=failures;
 F.update(Date.UTC(2026,0,1));for(let n=0;n<20;n++)await Promise.resolve();assert(failures===count&&F.workers===0,'backoff prevents retry storm');
 console.log('PASS: long-term continuity, correction smoothing, bounded background downloads and offline retry.');
})().catch(error=>{console.error(error);process.exitCode=1;});
