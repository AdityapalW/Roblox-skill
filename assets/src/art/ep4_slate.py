"""Seeded slate albedo for the Episode 4 cemetery. Run before ep4-meadow.mjs."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
rng = np.random.default_rng(418)
N = 768
def noise(w, h):
    field = rng.standard_normal((h,w)).astype('float32')
    return np.asarray(Image.fromarray(field).resize((N,N), Image.Resampling.BICUBIC))
y,x = np.mgrid[:N,:N]/N
grain = noise(N,N)
cloud = .65*noise(8,8)+.35*noise(28,28)
stain = np.maximum(noise(90,6)+.45*noise(250,10),0)
value = 66+20*cloud+11*noise(84,84)+13*grain-16*stain
value += 34*(grain>1.65)-27*(grain<-1.55)
rgb = np.stack([value*1.07,value,value*.89],axis=-1)
# Broken sage and ochre crusts, with a pale mineral rim.
lichen = noise(18,18)+.52*noise(67,67)+.32*noise(230,230)+.19*grain
for threshold, tint in [(1.39,[164,157,124]),(1.56,[105,110,67]),(2.02,[71,79,43])]:
    rgb=np.where((lichen>threshold)[...,None],np.array(tint)+.38*(value[...,None]-55),rgb)
im=Image.fromarray(rgb.clip(12,218).astype('uint8'))
draw=ImageDraw.Draw(im,'RGBA')
for i in range(21):
    p=rng.uniform(0,N,2)
    line=[tuple(p)]
    for j in range(rng.integers(4,18)):
        p=p+rng.normal([2,6],[5,3])
        line.append(tuple(p))
    draw.line([(a+1,b+1) for a,b in line],(197,185,152,95),2)
    draw.line(line,(12,13,11,185),2)
im.save(Path(__file__).resolve().parents[2]/'art/ep4-slate.png')
