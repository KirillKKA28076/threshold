"""Generate seamless packed surface maps. R = patina, G = relief, B = roughness."""
from PIL import Image,ImageDraw
from pathlib import Path
import numpy as np
rng=np.random.default_rng(81563)
out=Path(__file__).resolve().parents[1]/'assets'/'textures'
out.mkdir(parents=True,exist_ok=True)
N=8192
def field(nx,ny):
    noise=rng.integers(0,256,(ny,nx),dtype=np.uint8)
    # Pad using opposite borders so bicubic filtering joins the edges.
    im=Image.fromarray(np.pad(noise,2,mode='wrap'))
    return im.resize((N,N),Image.Resampling.BICUBIC,box=(2,2,nx+2,ny+2))
def octaves(layers):
    data=np.zeros((N,N),np.float32)
    for x,y,strength in layers:
        data+=(np.asarray(field(x,y),dtype=np.float32)-127)*strength
    return Image.fromarray((data+127).clip(0,255).astype('uint8'))
patina=octaves([(7,7,.35),(19,19,.25),(56,56,.19),(121,121,.15),(310,310,.14),(735,830,.09),(2100,2100,.08)])
relief=octaves([(64,64,.1),(1200,1200,.24),(2560,2560,.32),(4096,4096,.30),(N,N,.24)])
rough=octaves([(18,18,.29),(170,170,.22),(570,85,.17),(2700,340,.24),(N,N,.22)])
for im in [rough,relief]:
    pen=ImageDraw.Draw(im)
    for i in range(6800):
        x,y=rng.integers(256,N-256,2)
        dx,dy=rng.normal(0,35,2)
        pen.line([(x,y),(x+dx*.6,y+dy*.57),(x+dx,y+dy)],int(rng.integers(30,139)),int(rng.integers(1,4)))
packed=Image.merge('RGB',(patina,relief,rough))
for size in [8192,4096,2048,1024,256]:
    image=packed if size==N else packed.resize((size,size),Image.Resampling.LANCZOS)
    image.save(out/('surface-%s.jpg'%size),quality=80,subsampling=2)
    if size==256:
        gray=image.getchannel('R').point(lambda p: min(255,round(p*.52+172)))
        gray.save(out/'wear.jpg',quality=90)
