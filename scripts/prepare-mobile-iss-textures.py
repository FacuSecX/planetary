"""Resize only the separate mobile model's embedded PBR maps; requires Pillow."""
from pathlib import Path
import sys,struct,json,hashlib,io,math
from PIL import Image
source,destination=map(Path,sys.argv[1:3]);destination.mkdir(parents=True,exist_ok=True)
raw=source.read_bytes();length=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+length]);binary=28+length
def image_index(texture):
 t=doc['textures'][texture['index']]
 return t.get('source',t.get('extensions',{}).get('EXT_texture_webp',{}).get('source'))
colour=set();normal=set()
for material in doc.get('materials',[]):
 for t in [material.get('pbrMetallicRoughness',{}).get('baseColorTexture'),material.get('emissiveTexture')]:
  if t:colour.add(image_index(t))
 if material.get('normalTexture'):normal.add(image_index(material['normalTexture']))
manifest={}
for index,im in enumerate(doc['images']):
 view=doc['bufferViews'][im['bufferView']];start=binary+view.get('byteOffset',0);data=raw[start:start+view['byteLength']];key=hashlib.sha256(data).hexdigest()
 prominent=im.get('name','').lower() in {'truss_diffuse','irosa_diffuse','uslab_diffuse','zvezda_diffuse','truss_normal','irosa_normal','uslab_normal','zvezda_normal'}
 target=(512 if prominent else 256) if index in colour else (256 if prominent else 128) if index in normal else 128
 image=Image.open(io.BytesIO(data));image=image.convert('RGBA' if 'A' in image.getbands() else 'RGB');image.thumbnail((target,target),Image.Resampling.LANCZOS)
 if index in normal and index not in colour:
  image=image.convert('RGB');pixels=[]
  for r,g,b in image.get_flattened_data() if hasattr(image,'get_flattened_data') else image.getdata():
   x,y,z=r/127.5-1,g/127.5-1,b/127.5-1;n=math.sqrt(x*x+y*y+z*z) or 1;pixels.append(tuple(round((v/n+1)*127.5) for v in (x,y,z)))
  image.putdata(pixels)
 out=destination/(key+'.webp');image.save(out,'WEBP',quality=85,method=4,lossless=index not in colour)
 opaque='A' not in image.getbands() or image.getchannel('A').getextrema()==(255,255)
 manifest[key]={'file':out.name,'width':image.width,'height':image.height,'opaque':opaque}
 if (index+1)%20==0:print('Resized',index+1,'of',len(doc['images']),'textures',flush=True)
(destination/'manifest.json').write_text(json.dumps(manifest,indent=2));print('Mobile textures ready',flush=True)
