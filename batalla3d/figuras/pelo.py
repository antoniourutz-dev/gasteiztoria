# Láminas de pelo, cejas y pestañas de MakeHuman (CC0) reunidas en una textura gris con su recorte aparte.
# Uso: pelo.py <carpeta de salida>
import sys,numpy as np
sys.path[:0]=[__file__.rsplit('/',1)[0] or '.']
import rostros as R
from PIL import Image
L=2048;c=np.zeros((L,L),'f');a=np.zeros((L,L),'f')
def pon(ruta,x,y,l,medio):
    im=np.asarray(Image.open(ruta).convert('RGBA').resize((l,l),Image.LANCZOS),'f')/255;t=im[...,3];g=im[...,:3]@np.array([.3,.55,.15],'f');m=g[t>.5].mean() if (t>.5).any() else 0;g=np.clip(.5*(g/m)**medio,0,1) if m>.03 else np.full_like(g,.5)
    # El color sigue por fuera del recorte para que el filtrado no traiga bordes
    w=(t>.25).astype('f');k=g*w
    for _ in range(12):
        S=sum(np.roll(w,(i,j),(0,1)) for i,j in((0,1),(1,0),(0,-1),(-1,0)));K=sum(np.roll(k,(i,j),(0,1)) for i,j in((0,1),(1,0),(0,-1),(-1,0)));f=(w<=0)&(S>0);k[f]=(K/np.maximum(S,1e-6))[f];w[f]=1
    k[w<=0]=.5;c[y:y+l,x:x+l]=k;a[y:y+l,x:x+l]=t
pon(R.A+'hair/short02/short02_diffuse.png',0,0,1024,1.15);pon(R.A+'hair/short04/short04_diffuse.png',1024,0,1024,1.1)
for i in range(12):pon(R.A+f'eyebrows/eyebrow{i+1:03d}/eyebrow{i+1:03d}.png',int(i%6*L/6),1024+int(i//6*L/6),341,.7)
pon(R.A+'eyelashes/eyelashes01/eyelashes01.png',0,L-341,341,.3)
Image.fromarray((np.stack([c]*3,2)*255).astype(np.uint8)).save(sys.argv[1]+'/pelo.png');Image.fromarray((np.stack([a]*3,2)*255).astype(np.uint8)).save(sys.argv[1]+'/pelo-t.png')
