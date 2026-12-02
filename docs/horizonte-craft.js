/* Original Horizonte observation craft. Geometry is in metres; all materials
   and panel maps are authored here, independently of planetary map assets. */
(function(root){
  'use strict';
  const T=root.THREE;
  function texture(kind){
    const c=document.createElement('canvas');c.width=1024;c.height=512;
    const x=c.getContext('2d');
    if(kind==='solar'){
      x.fillStyle='#10223e';x.fillRect(0,0,1024,512);
      for(let y=8;y<512;y+=64)for(let a=8;a<1024;a+=64){
        const g=x.createLinearGradient(a,y,a+58,y+58);g.addColorStop(0,'#172c50');g.addColorStop(.6,'#254572');g.addColorStop(1,'#12233d');x.fillStyle=g;x.fillRect(a,y,57,57);
        x.strokeStyle='#8f9eae';x.lineWidth=1;for(let k=12;k<56;k+=12){x.beginPath();x.moveTo(a+k,y+2);x.lineTo(a+k,y+55);x.stroke();}
      }
    }else{
      x.fillStyle='#dddeda';x.fillRect(0,0,1024,512);
      for(let y=0;y<512;y+=128)for(let a=0;a<1024;a+=128){
        x.fillStyle=(a+y)%256===0?'#e5e5df':'#d6d8d4';x.fillRect(a+3,y+3,122,122);
        x.strokeStyle='#787f81';x.lineWidth=2;x.strokeRect(a+3,y+3,122,122);
        x.fillStyle='#676c6c';for(const dx of [10,117])for(const dy of [10,117]){x.beginPath();x.arc(a+dx,y+dy,2.4,0,Math.PI*2);x.fill();}
        x.fillStyle='#87908f';x.fillRect(a+18,y+96,25,2);x.fillRect(a+18,y+102,16,2);
      }
    }
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;return t;
  }
  class HorizonteCraft{
    constructor(){
      this.group=new T.Group();this.group.name='Horizonte';this.group.userData.lengthMeters=12.8;
      this.textures=[texture('hull'),texture('solar')];
      this.materials={
        hull:new T.MeshStandardMaterial({color:0xf2f1e8,map:this.textures[0],roughness:.62,metalness:.22}),
        glass:new T.MeshPhysicalMaterial({color:0x142b3b,roughness:.12,metalness:.28,clearcoat:1,clearcoatRoughness:.08,emissive:0x152f42,emissiveIntensity:.045}),
        frame:new T.MeshStandardMaterial({color:0x41484c,metalness:.72,roughness:.34}),
        metal:new T.MeshStandardMaterial({color:0xb1b4b3,metalness:.78,roughness:.4}),
        dark:new T.MeshStandardMaterial({color:0x181c20,metalness:.3,roughness:.82}),
        violet:new T.MeshStandardMaterial({color:0x8765ba,metalness:.3,roughness:.45}),
        solar:new T.MeshStandardMaterial({map:this.textures[1],color:0x91acdc,metalness:.15,roughness:.62,side:T.DoubleSide}),
        gold:new T.MeshStandardMaterial({color:0xa58c55,metalness:.72,roughness:.55})
      };
      this.build();
    }
    mesh(geometry,material,position=[0,0,0],scale=null){const m=new T.Mesh(geometry,typeof material==='string'?this.materials[material]:material);m.position.set(...position);if(scale)m.scale.set(...scale);this.group.add(m);return m;}
    box(size,pos,mat='frame'){return this.mesh(new T.BoxGeometry(...size),mat,pos);}
    cylinder(top,bottom,height,pos,mat='metal',open=false){const m=this.mesh(new T.CylinderGeometry(top,bottom,height,32,1,open),mat,pos);m.rotation.x=Math.PI/2;return m;}
    band(z,r,thickness=.065,mat='frame'){const m=this.mesh(new T.TorusGeometry(r,thickness,6,64),mat,[0,0,z]);m.scale.y=.82;return m;}
    build(){
      const profile=[[-6.1,.6],[-5.75,1.45],[-4.7,2.14],[-3.1,2.55],[-1.2,2.65],[.5,2.6],[2.3,2.55],[3.8,2.38],[4.5,2.05]],segments=64,positions=[],uv=[],indices=[],groups=[];
      for(let i=0;i<profile.length;i++)for(let j=0;j<=segments;j++){
        const a=j/segments*Math.PI*2,[z,r]=profile[i];positions.push(Math.cos(a)*r,Math.sin(a)*r*.82,z);uv.push(j/segments,i/(profile.length-1)*2);
      }
      for(let i=0;i<profile.length-1;i++)for(let j=0;j<segments;j++){
        const a=i*(segments+1)+j,b=a+segments+1,start=indices.length;
        indices.push(a,a+1,b,b,a+1,b+1);
        const window=i>=1&&i<=3&&j>=3&&j<=28;
        groups.push([start,6,window?1:0]);
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
      // Consolidate adjacent material groups to keep draw calls small.
      let last;for(const [start,count,mat] of groups){if(last&&last.materialIndex===mat)last.count+=count;else{g.addGroup(start,count,mat);last=g.groups[g.groups.length-1];}}
      this.mesh(g,[this.materials.hull,this.materials.glass]);
      const nose=this.mesh(new T.CircleGeometry(.6,32),'dark',[0,0,-6.1]);nose.rotation.y=Math.PI;nose.scale.y=.82;
      this.cylinder(2.05,2.05,.18,[0,0,4.5],'dark');
      for(const [z,r] of [[-5.78,1.45],[-4.7,2.14],[-1.2,2.65],[.5,2.6],[2.3,2.55],[3.8,2.38]])this.band(z,r,.045,z< -1?'frame':'metal');
      // Longitudinal windshield mullions follow the actual curved hull.
      for(const j of [3,9,16,22,28]){
        const a=j/segments*Math.PI*2,points=profile.slice(1,5).map(([z,r])=>new T.Vector3(Math.cos(a)*(r+.028),Math.sin(a)*(r+.028)*.82,z));
        this.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),12,.042,5,false),'frame');
      }
      for(const side of [-1,1]){
        this.box([.055,.7,1.15],[side*2.58,.15,.9],'violet');
        this.box([.5,.15,.9],[side*2.65,-.35,1.6],'metal');
        this.box([2.1,.12,.17],[side*3.5,-.36,1.6],'frame');
        const panel=this.box([3.6,.085,3.0],[side*5.2,-.33,1.6],'solar');panel.rotation.z=side*.025;
        for(const z of [.04,3.16])this.box([3.72,.13,.09],[side*5.2,-.32,z],'metal');
        for(const xx of [3.34,7.06])this.box([.09,.13,3.18],[side*xx,-.32,1.6],'metal');
        const lightMat=new T.MeshBasicMaterial({color:side<0?0xd3453d:0x7aa892});
        this.materials['nav'+side]=lightMat;this.mesh(new T.SphereGeometry(.055,8,6),lightMat,[side*7.08,-.25,1.6]);
        for(const z of [-4.6,3.5]){
          this.box([.42,.25,.5],[side*(z<0?1.8:2.15),1.15,z],'frame');
          for(const dz of [-.17,.17])this.cylinder(.075,.12,.22,[side*(z<0?1.8:2.15),1.28,z+dz],'metal');
        }
        this.box([.04,.45,.55],[side*2.57,.15,2.65],'dark');
      }
      this.cylinder(1.15,.72,.95,[0,0,5.02],'metal',true);
      this.cylinder(1.25,.8,1.15,[0,0,5.75],'dark',true);
      this.band(6.33,1.25,.09,'metal').scale.y=1;
      this.cylinder(1.12,1.12,.035,[0,0,5.12],'dark');
      this.box([.8,.12,.95],[0,2.16,1.35],'frame');
      this.box([.08,.8,.08],[.7,2.5,2.1],'metal');
      this.mesh(new T.SphereGeometry(.12,12,8),'dark',[.7,2.95,2.1]);
      const plaque=document.createElement('canvas');plaque.width=512;plaque.height=128;const x=plaque.getContext('2d');x.fillStyle='#e8e8e1';x.fillRect(0,0,512,128);x.fillStyle='#39414c';x.font='bold 48px sans-serif';x.fillText('HORIZONTE',25,73);x.fillStyle='#8060ae';x.fillRect(25,92,355,5);
      const tex=new T.CanvasTexture(plaque);tex.colorSpace=T.SRGBColorSpace;this.textures.push(tex);
      const label=new T.MeshStandardMaterial({map:tex,roughness:.7});this.materials.label=label;
      const plate=this.mesh(new T.PlaneGeometry(1.7,.43),label,[0,2.18,.95]);plate.rotation.x=-Math.PI/2;
    }
    dispose(){const geometries=new Set();this.group.traverse(n=>{if(n.geometry)geometries.add(n.geometry);});geometries.forEach(g=>g.dispose());Object.values(this.materials).forEach(m=>m.dispose());this.textures.forEach(t=>t.dispose());}
  }
  root.HorizonteCraft=HorizonteCraft;
})(globalThis);
