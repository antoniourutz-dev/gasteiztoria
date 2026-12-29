# Reúne mallas, huesos y movimientos en un solo archivo para la web.
import gzip,json,sys,numpy as np
from PIL import Image
S='/tmp/fig/';DE=sys.argv[1]
bloques=[];n=0;ind=dict(mallas={},clips={})
def mete(a):
    global n
    b=a.tobytes();b+=b'\0'*(-len(b)%4);bloques.append(b);o=n;n+=len(b);return o
def malla(nom,D,niv):
    v=D[niv+'_v'];d=D[niv+'_d'];I=D[niv+'_i'];W=d[:,:20];o=np.argsort(-W,1)[:,:2];w0=np.take_along_axis(W,o,1);w0=w0/np.maximum(w0.sum(1,keepdims=True),1e-6)
    p=np.zeros((len(v),4),'<i2');p[:,:3]=np.round(v[:,:3]*10000);p[:,3]=d[:,21]
    q=np.zeros((len(v),4),'i1');q[:,:3]=np.round(v[:,3:6]*127);q[:,3]=np.round(np.clip(d[:,20],0,1)*127)
    u=np.round(np.clip(v[:,6:8]*[1,-1]+[0,1],0,1)*65535).astype('<u2');h=np.zeros((len(v),4),'u1');h[:,0]=o[:,0];h[:,1]=o[:,1];h[:,2]=np.round(w0[:,0]*255);h[:,3]=d[:,22]
    # Triángulos ordenados por pieza, para poder dibujar solo las que lleva cada uno
    pz=d[I[:,0],22].astype(int);k=np.argsort(pz,kind='stable');I=I[k];assert len(v)<65536
    ind['mallas'][nom]=dict(n=len(v),t=len(I),p=mete(p),q=mete(q),u=mete(u),h=mete(h),i=mete(I.astype('<u2')))
s=np.load(S+'sol.npz');c=np.load(S+'cab.npz')
for i in range(4):malla(f'sol{i}',s,f'n{i}');malla(f'cab{i}',c,f'n{i}')
k=np.load(S+'canon.npz');W=np.zeros((len(k['v']),23));W[:,0]=1;W[:,20]=k['ao'];W[:,21]=k['s'];W[:,22]=k['q'];malla('canon',dict(a_v=np.c_[k['v']*.45,k['n'],np.zeros((len(k['v']),2))],a_d=W,a_i=k['f']),'a')
def movs(nom,D):
    f=0;L=[];cl={}
    for i,k in enumerate(D['orden']):
        a=D[str(k)];b=int(D['bucle'][i]) if 'bucle' in D else 1;cl[str(k)]=[f,len(a),int(D['fps'][i]),b];L.append(a);f+=len(a)
    A=np.concatenate(L).astype('<f2');ind['clips'][nom]=dict(filas=f,o=mete(A.reshape(f,60,4)),lista=cl)
movs('sol',np.load(S+'clips.npz'));movs('cab',np.load(S+'cabclips.npz'))
j=json.dumps(ind,separators=(',',':')).encode();j+=b' '*(-(len(j)+4)%4)
raw=len(j).to_bytes(4,'little')+j+b''.join(bloques);z=gzip.compress(raw,9,mtime=0);open(DE+'/figuras.bin','wb').write(z);print(len(raw),len(z))
g=lambda n:Image.open(S+n)
g('sol_n.png').convert('RGB').save(DE+'/figura-n.webp',quality=90,method=6)
d=np.asarray(g('sol_d.png').convert('RGB'));m1=np.asarray(g('sol_m1.png').convert('RGB'));m2=np.asarray(g('sol_m2.png').convert('RGB'))
Image.fromarray(d).save(DE+'/figura-d.webp',quality=86,method=6)
Image.fromarray(np.concatenate([m1,m2],1)).save(DE+'/figura-m.webp',quality=86,method=6)
im=np.asarray(g('cab_d.png').convert('RGB').resize((768,768),Image.LANCZOS)).astype(float)/255
Image.fromarray((im*255).astype(np.uint8)).save(DE+'/caballo.webp',quality=86,method=6)
print('media pelo',im.reshape(-1,3).mean(0))
