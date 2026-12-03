/* Mobile-only NASA ISS LOD. Desktop keeps iss.glb and its original loader. */
(function(root){
  'use strict';
  if(!matchMedia('(pointer:coarse)').matches)return;
  const T=root.THREE,Base=root.ISSCraft;
  let libraries;
  function loadLibraries(){
    if(T.GLTFLoader)return Promise.resolve();
    if(!libraries)libraries=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='vendor/iss-loaders.js';script.onload=resolve;script.onerror=()=>{script.remove();reject(Error('No se pudo preparar el modelo móvil de la ISS.'));};document.head.append(script);}).catch(error=>{libraries=null;throw error;});
    return libraries;
  }
  root.ISSCraft=class MobileISSCraft extends Base{
    constructor(){super();this.group.userData.modelProfile='mobile';}
    async load(onProgress=()=>{}){
      await loadLibraries();if(this.disposed)return;
      // This asset is already simplified and quantized offline. No runtime
      // Draco worker, WASM memory, or full desktop model is needed on phones.
      const model=await new Promise((resolve,reject)=>new T.GLTFLoader().load('assets/iss/iss-mobile.glb?v=3a50cf2ffa42',resolve,event=>onProgress(event.total?event.loaded/event.total:null),reject));
      if(this.disposed){const old=this.group;this.group=model.scene;super.dispose();this.group=old;return;}
      const scene=model.scene,bounds=new T.Box3().setFromObject(scene),size=bounds.getSize(new T.Vector3()),reference=scene.userData.mobileReference,center=reference?new T.Vector3(...reference.center):bounds.getCenter(new T.Vector3()),scale=reference?.scale||109/Math.max(size.x,size.y,size.z);
      scene.position.sub(center);const mount=new T.Group();mount.add(scene);mount.scale.setScalar(scale);mount.rotation.y=Math.PI/2;this.group.add(mount);
      this.group.userData.dimensionsMeters=[size.z*scale,size.y*scale,size.x*scale];
      scene.traverse(node=>{if(!node.isMesh)return;node.castShadow=node.receiveShadow=true;
        for(const material of Array.isArray(node.material)?node.material:[node.material]){
          material.forceSinglePass=true;
          if(material.transparent&&material.opacity>=.999)material.alphaTest=Math.max(material.alphaTest,.05);
          for(const value of Object.values(material))if(value?.isTexture)value.anisotropy=2;
        }
      });
      this.group.userData.modelReady=true;onProgress(1);
    }
  };
})(globalThis);
