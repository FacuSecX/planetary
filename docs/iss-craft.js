/* NASA/JSC/IGOAL ISS model, reduced for desktop WebGL. Materials retain the
   original base colour, metallic/roughness and normal maps. Not live attitude. */
(function(root){
  'use strict';
  const T=root.THREE;
  let libraries;
  function script(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>{s.remove();reject(Error('No se pudo cargar el modelo de la ISS.'));};document.head.append(s);});}
  function loadLibraries(){if(!libraries)libraries=script('vendor/iss-loaders.js').catch(e=>{libraries=null;throw e;});return libraries;}
  function dispose(group){const geometries=new Set(),materials=new Set(),maps=new Set();group.traverse(n=>{if(n.geometry)geometries.add(n.geometry);for(const m of n.material?(Array.isArray(n.material)?n.material:[n.material]):[]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)maps.add(v);}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());maps.forEach(t=>{t.source?.data?.close?.();t.dispose();});}
  class ISSCraft{
    constructor(){this.group=new T.Group();this.group.userData={vehicle:'iss',source:'NASA/JSC/IGOAL',modelReady:false};this.disposed=false;}
    async load(onProgress=()=>{}){
      await loadLibraries();if(this.disposed)return;
      this.decoder=new T.DRACOLoader().setDecoderPath('vendor/draco/').setWorkerLimit(2);
      try{
        const model=await new Promise((resolve,reject)=>new T.GLTFLoader().setDRACOLoader(this.decoder).load('assets/iss/iss.glb',resolve,e=>onProgress(e.total?e.loaded/e.total:null),reject));
        if(this.disposed){dispose(model.scene);return;}
        const scene=model.scene,bounds=new T.Box3().setFromObject(scene),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),scale=109/Math.max(size.x,size.y,size.z);
        // Normalise the source asset to NASA's published 109-m overall span.
        // The longest source axis is Z; put the transverse truss along X.
        scene.position.sub(center);const mount=new T.Group();mount.add(scene);mount.scale.setScalar(scale);mount.rotation.y=Math.PI/2;this.group.add(mount);this.group.userData.dimensionsMeters=[size.z*scale,size.y*scale,size.x*scale];
        scene.traverse(n=>{if(!n.isMesh)return;n.castShadow=n.receiveShadow=true;for(const m of Array.isArray(n.material)?n.material:[n.material]){for(const v of Object.values(m))if(v?.isTexture)v.anisotropy=8;}});
        this.group.userData.modelReady=true;onProgress(1);
      }finally{this.decoder?.dispose();this.decoder=null;}
    }
    reflection(renderer,radial,sun,radius,ms){
      if(this.environment&&Math.abs(ms-this.reflectionTime)<30000)return this.environment.texture;
      this.reflectionTime=ms;
      const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(256,128),ratio=6371/radius;
      // Earth-reflected sunlight on the metal; the visible background stays
      // black. Mean Earth albedo, rather than an unrelated studio environment.
      for(let y=0;y<128;y++)for(let x=0;x<256;x++){
        const lat=(.5-(y+.5)/128)*Math.PI,lon=((x+.5)/256-.5)*Math.PI*2,c=Math.cos(lat),d=new T.Vector3(c*Math.cos(lon),Math.sin(lat),c*Math.sin(lon)),along=-d.dot(radial),disc=along*along-(1-ratio*ratio),i=(y*256+x)*4;
        let light=0;if(along>0&&disc>=0){const t=along-Math.sqrt(disc),normal=radial.clone().addScaledVector(d,t).normalize();light=Math.max(0,normal.dot(sun))*.7+.002;}
        pixels.data[i]=Math.round(80*light);pixels.data[i+1]=Math.round(131*light);pixels.data[i+2]=Math.round(195*light);pixels.data[i+3]=255;
      }
      ctx.putImageData(pixels,0,0);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.mapping=T.EquirectangularReflectionMapping;
      this.pmrem??=new T.PMREMGenerator(renderer);const next=this.pmrem.fromEquirectangular(texture);texture.dispose();this.environment?.dispose();this.environment=next;return next.texture;
    }
    dispose(){this.disposed=true;this.decoder?.dispose();this.environment?.dispose();this.pmrem?.dispose();dispose(this.group);this.group.clear();}
  }
  root.ISSCraft=ISSCraft;
})(globalThis);
