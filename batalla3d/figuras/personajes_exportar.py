# Tercera parte: un archivo por personaje para la web, con sus dos niveles de malla, y sus texturas en WebP.
# Uso: personajes_exportar.py <carpeta de trabajo> <carpeta de salida> [id…] [--mallas: solo la geometría]
import sys,json,gzip,numpy as np
import os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
from rostros import CARAS
from PIL import Image
DE,SAL=sys.argv[1:3]
for ID in[a for a in sys.argv[3:]if a[0]!='-']or['wellington','alava','jose','jourdan','morillo','cadogan','picton','zarate']:
    D=np.load(f'{DE}/{ID}-g.npz');bl=[];n=0;ind=[]
    def mete(a):
        global n
        b=a.tobytes();b+=b'\0'*(-len(b)%4);bl.append(b);o=n;n+=len(b);return o
    for l in('n0','n1'):
        v=D[l+'_v'];I=D[l+'_i'];W=v[:,8:28];h=np.argsort(-W,1)[:,:4].astype('u1');w=np.take_along_axis(W,h.astype(int),1);w=np.floor(w/np.maximum(w.sum(1,keepdims=True),1e-6)*255+.5);w[:,0]+=255-w.sum(1);w=w.clip(0,255).astype('u1');p=np.zeros((len(v),4),'<i2');p[:,:3]=np.round(v[:,:3]*10000);p[:,3]=v[:,29]+v[:,30]*8  # material y si se quita y se pone
        q=np.zeros((len(v),4),'i1');q[:,:3]=np.round(v[:,3:6]*127);q[:,3]=np.round(np.clip(v[:,28],0,1)*127);u=np.round(np.clip(v[:,6:8]*[1,-1]+[0,1],0,1)*65535).astype('<u2');assert len(v)<65536
        ind.append(dict(n=len(v),t=len(I),p=mete(p),q=mete(q),u=mete(u),h=mete(h),w=mete(w),i=mete(I.astype('<u2'))))
    c=CARAS[ID];cp=np.array(c['cpelo'])*(1-c['cana']*.5)+np.array([.38,.36,.33])*c['cana']*.5
    j=json.dumps(dict(mallas=ind,pelo=[round(float(x),4) for x in cp]),separators=(',',':')).encode();j+=b' '*(-(len(j)+4)%4);z=gzip.compress(len(j).to_bytes(4,'little')+j+b''.join(bl),9,mtime=0);open(f'{SAL}/{ID}.bin','wb').write(z)
    if '--mallas' in sys.argv:print(ID,len(z)//1024,'KB');continue
    for t,c in(('c',84),('n',84),('r',80),('cara',88),('caran',86)):
        im=Image.open(f'{DE}/{ID}-{t}.png').convert('RGB')
        if t=='n':im=im.resize((1024,1024),Image.LANCZOS)
        im.save(f'{SAL}/{ID}-{t}.webp',quality=c,method=6)
    print(ID,len(z)//1024,'KB')
for t in('pelo','pelo-t'):Image.open(f'{DE}/{t}.png').convert('L').convert('RGB').resize((1024,1024),Image.LANCZOS).save(f'{SAL}/{t}.webp',quality=82,method=6)
