/* Original Horizonte observation craft. Geometry is in metres; all materials
   and panel maps are authored here, independently of planetary map assets. */
(function(root){
  'use strict';
  const T=root.THREE;
  function mappedTexture(canvas,color=false,repeat=false){
    const t=new T.CanvasTexture(canvas);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=4;
    t.wrapS=t.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping;return t;
  }
  function solarTexture(){
    const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');x.fillStyle='#10223e';x.fillRect(0,0,1024,512);
    for(let y=8;y<512;y+=64)for(let a=8;a<1024;a+=64){const g=x.createLinearGradient(a,y,a+58,y+58);g.addColorStop(0,'#172c50');g.addColorStop(.6,'#254572');g.addColorStop(1,'#12233d');x.fillStyle=g;x.fillRect(a,y,57,57);x.strokeStyle='#8f9eae';x.lineWidth=1;for(let k=12;k<56;k+=12){x.beginPath();x.moveTo(a+k,y+2);x.lineTo(a+k,y+55);x.stroke();}}
    return mappedTexture(c,true,true);
  }
  function hullMaps(){
    const width=2048,height=1024,canvases=Array.from({length:3},()=>{const c=document.createElement('canvas');c.width=width;c.height=height;return c;}),[base,rough,bump]=canvases.map(c=>c.getContext('2d'));
    let seed=298417;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
    const pixels=canvases.map((c,i)=>c.getContext('2d').createImageData(width,height));
    const colorPixels=pixels[0].data,roughPixels=pixels[1].data,bumpPixels=pixels[2].data;
    for(let y=0;y<height;y++){
      const brush=(random()-.5)*5;
      for(let x=0;x<width;x++){const i=(y*width+x)*4,grain=(random()-.5)*3,n=183+brush+grain;
        colorPixels[i]=n*.94;colorPixels[i+1]=n*.98;colorPixels[i+2]=n;colorPixels[i+3]=255;
        const r=155+brush*3+grain*2;roughPixels[i]=roughPixels[i+1]=roughPixels[i+2]=r;roughPixels[i+3]=255;
        const b=128+brush*.5+grain*.6;bumpPixels[i]=bumpPixels[i+1]=bumpPixels[i+2]=b;bumpPixels[i+3]=255;
      }
    }
    canvases.forEach((c,i)=>c.getContext('2d').putImageData(pixels[i],0,0));
    const w=width/12,h=height/8;
    for(let row=0;row<8;row++)for(let col=0;col<12;col++){
      const x=col*w,y=row*h,shade=Math.round(145+random()*25);
      base.fillStyle=`rgba(${shade},${shade+8},${shade+13},0.10)`;base.fillRect(x+2,y+2,w-4,h-4);
      base.strokeStyle='#67737f';base.lineWidth=1.5;base.strokeRect(x+2,y+2,w-4,h-4);
      bump.strokeStyle='#5b5b5b';bump.lineWidth=2;bump.strokeRect(x+2,y+2,w-4,h-4);
      rough.strokeStyle='#bdbdbd';rough.lineWidth=3;rough.strokeRect(x+2,y+2,w-4,h-4);
      base.strokeStyle='#d3d8db90';base.lineWidth=1;base.beginPath();base.moveTo(x+4,y+h-5);base.lineTo(x+w-4,y+h-5);base.stroke();
      for(const dx of [11,w-11])for(const dy of [10,h-10]){for(const [ctx,color,radius] of [[base,'#66717d',2.1],[bump,'#b3b3b3',2.1],[rough,'#838383',2.1]]){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x+dx,y+dy,radius,0,Math.PI*2);ctx.fill();}base.fillStyle='#d9dce0';base.fillRect(x+dx,y+dy+1,1,1);}
      base.fillStyle='#737f89aa';base.fillRect(x+18,y+h-18,17,1);base.fillRect(x+18,y+h-14,9,1);
    }
    for(let k=0;k<90;k++){const x=random()*width,y=random()*height;base.strokeStyle='#e5e8ea18';base.beginPath();base.moveTo(x,y);base.lineTo(x+5+random()*20,y+.2);base.stroke();}
    // Lettering is etched directly into all three maps of the curved shell.
    // There is no decal plane, floating text or separate painted label plate.
    // +Y faces space; offset slightly from the centreline antenna housing.
    const exteriorU=.29;
    for(const [ctx,color] of [[base,'#65727d'],[rough,'#b7b7b7'],[bump,'#616161']]){
      ctx.save();ctx.translate(exteriorU*width,.3125*height);ctx.rotate(Math.PI/2);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 24px Arial, sans-serif';
      if(ctx===base){ctx.fillStyle='#e3e7e955';ctx.fillText('FacuSecX',.7,.8,94);}ctx.fillStyle=color;ctx.fillText('FacuSecX',0,0,94);ctx.restore();
    }
    // A small painted Argentine flag shares the shell's existing material maps.
    for(const ctx of [base,rough]){
      ctx.save();ctx.translate(exteriorU*width,.1875*height);ctx.rotate(Math.PI/2);
      if(ctx===base){
        ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.72;
        for(const [y,color] of [[-18,'#74acdf'],[-6,'#edf0ed'],[6,'#74acdf']]){ctx.fillStyle=color;ctx.fillRect(-29,y,58,12);}
        ctx.fillStyle='#bd923a';ctx.strokeStyle='#bd923a';ctx.lineWidth=.65;
        for(let i=0;i<32;i++){const a=i*Math.PI/16,r=i%2?5.1:5.8;ctx.beginPath();ctx.moveTo(Math.cos(a)*2.4,Math.sin(a)*2.4);ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);ctx.stroke();}
        ctx.beginPath();ctx.arc(0,0,2.6,0,Math.PI*2);ctx.fill();
      }else{ctx.globalAlpha=.10;ctx.fillStyle='#aaaaaa';ctx.fillRect(-29,-18,58,36);}
      ctx.restore();
    }

    return {color:mappedTexture(canvases[0],true),roughness:mappedTexture(canvases[1]),bump:mappedTexture(canvases[2])};
  }

  class HorizonteCraft{
    constructor(){
      this.group=new T.Group();this.group.name='Horizonte';this.group.userData.lengthMeters=12.8;this.group.userData.materialRevision=5;this.group.userData.brandingSurface="space-facing";this.group.userData.engraving='FacuSecX';this.group.userData.flag='Argentina';this.group.userData.flagFinish='anodized-metal';
      const maps=hullMaps(),solar=solarTexture();this.textures=[maps.color,maps.roughness,maps.bump,solar];
      this.materials={
        hull:new T.MeshPhysicalMaterial({color:0xffffff,map:maps.color,roughnessMap:maps.roughness,bumpMap:maps.bump,bumpScale:.014,roughness:.76,metalness:.68,clearcoat:.14,clearcoatRoughness:.32}),
        glass:new T.MeshPhysicalMaterial({color:0x142b3b,roughness:.12,metalness:.28,clearcoat:1,clearcoatRoughness:.08,emissive:0x152f42,emissiveIntensity:.045}),
        frame:new T.MeshStandardMaterial({color:0x5e6871,metalness:.75,roughness:.38}),
        metal:new T.MeshStandardMaterial({color:0xb5bfc5,metalness:.83,roughness:.33}),
        dark:new T.MeshStandardMaterial({color:0x181c20,metalness:.3,roughness:.82}),
        violet:new T.MeshStandardMaterial({color:0x8765ba,metalness:.3,roughness:.45}),
        solar:new T.MeshStandardMaterial({map:solar,color:0x91acdc,metalness:.15,roughness:.62,side:T.DoubleSide}),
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
        const a=j/segments*Math.PI*2,[z,r]=profile[i];positions.push(Math.cos(a)*r,Math.sin(a)*r*.82,z);uv.push(j/segments,i/(profile.length-1));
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
      this.hullMesh=this.mesh(g,[this.materials.hull,this.materials.glass]);this.hullMesh.name='Horizonte · casco metálico grabado';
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

    }
    dispose(){const geometries=new Set();this.group.traverse(n=>{if(n.geometry)geometries.add(n.geometry);});geometries.forEach(g=>g.dispose());Object.values(this.materials).forEach(m=>m.dispose());this.textures.forEach(t=>t.dispose());}
  }
  root.HorizonteCraft=HorizonteCraft;
})(globalThis);
