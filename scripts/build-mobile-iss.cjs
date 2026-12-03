/* Build a separate mobile ISS from the existing NASA-derived desktop asset.
 * Dependencies: @gltf-transform/{core,extensions,functions} 4.5.1,
 * meshoptimizer 0.24.0, draco3dgltf 1.5.7, mikktspace 1.1.1;
 * Pillow prepares the PBR images.
 * First: python scripts/prepare-mobile-iss-textures.py input.glb work-directory
 * Then: node scripts/build-mobile-iss.cjs input.glb output.glb tools-directory work-directory
 * The optional tools directory contains a package.json and node_modules.
 */
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module'),{createHash}=require('node:crypto');
const [input,output,tools,prepared]=process.argv.slice(2);
if(!input||!output||!prepared)throw Error('Provide input.glb, output.glb, tools-directory (or -), and the prepared texture directory.');
const sourcePath=path.resolve(input),targetPath=path.resolve(output),samePath=process.platform==='win32'?sourcePath.toLowerCase()===targetPath.toLowerCase():sourcePath===targetPath;
if(samePath)throw Error('The desktop asset must never be overwritten.');
const lib=tools&&tools!=='-'?createRequire(path.resolve(tools,'package.json')):require;
const {NodeIO,VertexLayout,getBounds}=lib('@gltf-transform/core'),{ALL_EXTENSIONS}=lib('@gltf-transform/extensions');
const {dedup,weld,unweld,simplify,flatten,join,prune,quantize,tangents}=lib('@gltf-transform/functions');
const {generateTangents}=lib('mikktspace');
const {MeshoptSimplifier}=lib('meshoptimizer'),draco=lib('draco3dgltf');
function stats(doc){
 const root=doc.getRoot(),accessors=new Set();let triangles=0,vertices=0,primitives=0;
 for(const m of root.listMeshes())for(const p of m.listPrimitives()){
  primitives++;const pos=p.getAttribute('POSITION'),idx=p.getIndices();vertices+=pos.getCount();triangles+=(idx?idx.getCount():pos.getCount())/3;
  for(const sem of p.listSemantics())accessors.add(p.getAttribute(sem));if(idx)accessors.add(idx);
 }
 return {triangles,vertices,primitives,materials:root.listMaterials().length,textures:root.listTextures().length,geometryBytes:[...accessors].reduce((s,a)=>s+a.getArray().byteLength,0),textureBytes:root.listTextures().reduce((s,t)=>{const [w,h]=t.getSize();return s+w*h*4*4/3;},0)};
}
function sanitizeTangents(doc){
 for(const mesh of doc.getRoot().listMeshes())for(const p of mesh.listPrimitives()){
  const tangent=p.getAttribute('TANGENT');if(!tangent)continue;
  if(!p.getMaterial()?.getNormalTexture()){p.setAttribute('TANGENT',null);continue;}
  const a=tangent.getArray(),normal=p.getAttribute('NORMAL'),n=[0,0,0];
  for(let i=0;i<tangent.getCount();i++){
   const o=i*4,len=Math.hypot(a[o],a[o+1],a[o+2]);
   if(len>1e-6){a[o]/=len;a[o+1]/=len;a[o+2]/=len;}
   else{normal.getElement(i,n);const t=Math.abs(n[2])<.9?[-n[1],n[0],0]:[n[2],0,-n[0]],l=Math.hypot(...t)||1;for(let k=0;k<3;k++)a[o+k]=t[k]/l;}
   a[o+3]=a[o+3]<0?-1:1;
  }
 }
}
async function main(){
 await MeshoptSimplifier.ready;
 const io=new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco.createDecoderModule()});
 console.log('Decoding the source on the build computer…');
 const doc=await io.read(input),root=doc.getRoot(),before=stats(doc),bounds=getBounds(root.getDefaultScene()),center=bounds.min.map((n,i)=>(n+bounds.max[i])/2),size=bounds.min.map((n,i)=>bounds.max[i]-n),scale=109/Math.max(...size);
 const reference={center,scale,dimensionsMeters:[size[2]*scale,size[1]*scale,size[0]*scale]};
 root.getDefaultScene().setExtras({...root.getDefaultScene().getExtras(),mobileReference:reference});
 console.log('Before',JSON.stringify(before));
 for(const ext of root.listExtensionsUsed())if(ext.extensionName==='KHR_draco_mesh_compression')ext.dispose();
 const manifest=JSON.parse(fs.readFileSync(path.join(prepared,'manifest.json'))),opaqueTextures=new Set();
 for(const t of root.listTextures()){
  const key=createHash('sha256').update(t.getImage()).digest('hex'),image=manifest[key];if(!image)throw Error('Missing prepared texture '+t.getName());
  t.setImage(new Uint8Array(fs.readFileSync(path.join(prepared,image.file)))).setMimeType('image/webp');if(image.opaque)opaqueTextures.add(t);
 }
 const opaque=[];
 for(const material of root.listMaterials()){
  if(material.getAlphaMode()!=='BLEND'||material.getBaseColorFactor()[3]<.999)continue;
  const t=material.getBaseColorTexture();
  if(!t||opaqueTextures.has(t)){material.setAlphaMode('OPAQUE');opaque.push(material.getName());}
 }
 console.log('Simplifying geometry…');
 const mobileSimplifier={...MeshoptSimplifier,simplify:(indices,positions,stride,count,error,flags)=>MeshoptSimplifier.simplify(indices,positions,stride,count,error,[...flags,'Prune'])};
 await doc.transform(dedup(),weld(),simplify({simplifier:mobileSimplifier,ratio:.02,error:.03}),flatten(),join(),prune(),unweld(),tangents({generateTangents}),sanitizeTangents,weld(),quantize({quantizePosition:14,quantizeNormal:8,quantizeTexcoord:12}));
 const after=stats(doc);await io.write(output,doc);
 const report={source:path.basename(input),target:path.basename(output),sourceSha256:createHash('sha256').update(fs.readFileSync(input)).digest('hex'),targetSha256:createHash('sha256').update(fs.readFileSync(output)).digest('hex'),before,after,reference,opaqueMaterials:opaque,downloadBytes:fs.statSync(output).size,geometryCompression:'none; no runtime Draco/meshopt decoder',simplification:{ratio:.02,error:.03,componentPruning:true},textureLimits:{colour:256,prominentColour:512,normal:128,prominentNormal:256,metalRoughnessOcclusion:128}};
 fs.writeFileSync(output+'.json',JSON.stringify(report,null,2)+'\n');console.log('After',JSON.stringify(report));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
