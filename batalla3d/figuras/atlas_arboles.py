# Une las fotos de los árboles en un atlas: filas = especie, columnas = vista.
import numpy as np
from PIL import Image,ImageFilter
D='/home/user/gasteiztoria/batalla3d/datos/figuras/'
def bl(a,r):
    from numpy.fft import rfft2,irfft2
    h,w=a.shape[:2];y=np.fft.fftfreq(h)[:,None];x=np.fft.rfftfreq(w)[None];k=np.exp(-2*(np.pi*r)**2*(x*x+y*y))[...,None];return irfft2(rfft2(a,axes=(0,1))*k,s=(h,w),axes=(0,1))
C=[];N=[]
for i,(tinte) in enumerate([(1.0,1.0,1.0),(.80,.86,.95),(1.15,1.05,.95),(.95,1.02,1.)]):
    fc=[];fn=[]
    for v in np.load(f'/tmp/fig/arb/p{i}.npy').astype('f'):
        L=v.shape[1];q=np.arange(L)/L;bo=np.minimum(np.minimum(q[None],1-q[None])*np.ones((L,1)),q[:,None]*1.6);ru=bl(np.random.default_rng(i).normal(size=(L,L,1)),7.)[...,0];ru=ru/ru.std()*.022
        fu=np.clip((bo+ru-.05)/.03,0,1)[None,...,None];v=v*fu;a=np.clip(v[0,...,3:],0,1);c=v[0,...,:3]*np.array(tinte,'f');n=v[1,...,:3]*2-1*a;ao=v[2,...,:1]
        # el color se extiende fuera de la silueta para que los bordes no salgan negros
        w=a+1e-4;for_=[bl(c*1.,r)/np.maximum(bl(a,r),1e-3) for r in(2.,8.)];g=np.where(bl(a,2.)>.02,for_[0],for_[1]);c=np.where(a>.02,c/np.maximum(a,.02)*a+g*(1-a),g)
        s=bl(n,5.)/np.maximum(bl(a,5.),1e-3);n=np.where(a>.02,n/np.maximum(a,.02),s)*.55+s*1.1;n/=np.maximum(np.linalg.norm(n,axis=2,keepdims=True),1e-3)
        aa=bl(ao,1.)/np.maximum(bl(a,1.),1e-3);aa=np.clip(aa,0,1)
        fc.append(np.concatenate([np.clip(c,0,1)**(1/2.2),a],2));fn.append(np.concatenate([n[...,:2]*.5+.5,aa],2))
    C.append(np.hstack(fc));N.append(np.hstack(fn))
C=(np.clip(np.vstack(C),0,1)*255+.5).astype('u1');N=(np.clip(np.vstack(N),0,1)*255+.5).astype('u1');print(C.shape,C[...,:3][C[...,3]>200].mean(0))
Image.fromarray(C[...,:3]).save(D+'arboles.webp',quality=80,method=6);Image.fromarray(C[...,3]).convert('RGB').save(D+'arboles-t.webp',quality=90,method=6);Image.fromarray(N).resize((N.shape[1]//2,N.shape[0]//2),Image.LANCZOS).save(D+'arboles-n.webp',quality=80,method=6)
b=Image.new('RGB',(C.shape[1],C.shape[0]),(190,205,220));b.paste(Image.fromarray(C[...,:3]),mask=Image.fromarray(C[...,3]));b.save('/tmp/fig/b.jpg')
