# Pieza de campaña de 1813: tubo de bronce torneado, cureña, ruedas de radios, armón y caja de municiones.
import math,numpy as np,bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
V=[];N=[];S=[];Q=[];U=[];F=[]
def mete(v,n,f,slot,pz,u=None):
    b=sum(len(x) for x in V);V.append(np.asarray(v,float));N.append(np.asarray(n,float));S.append(np.full(len(v),slot));Q.append(np.full(len(v),pz));U.append(np.zeros((len(v),2)) if u is None else np.asarray(u,float));F.extend([[i+b for i in t] for t in f])
HIE,LAT,MAD,CUE=10,11,9,15
def torno(P,slot,pz,eje='z',c=(0,0,0),n=20,inc=0.):
    """Superficie de revolución; P: (a lo largo, radio), con aristas vivas donde se repite un punto."""
    P=np.array(P,float);c=np.array(c,float);v=[];nn=[];f=[];k=0
    for i in range(len(P)-1):
        a,b=P[i],P[i+1];t=b-a
        if np.hypot(*t)<1e-6:continue
        m=np.array([-t[1],t[0]])/np.hypot(*t)      # (eje, radio)
        def nm(j,propio):
            q=[propio]
            for x,y in((j-1,j),(j,j+1)):
                if 0<=x and y<len(P):
                    s=P[y]-P[x];h=np.hypot(*s)
                    if h>1e-6:
                        g=np.array([-s[1],s[0]])/h
                        if g@propio>.75:q.append(g)
            g=np.mean(q,0);return g/np.hypot(*g)
        for p,g in((a,nm(i,m)),(b,nm(i+1,m))):
            for q in range(n+1):
                w=q/n*2*math.pi;cw,sw=math.cos(w),math.sin(w);e=[p[1]*cw,p[1]*sw,p[0]];h=[g[1]*cw,g[1]*sw,g[0]]
                if eje=='x':e=[e[2],e[1],e[0]];h=[h[2],h[1],h[0]]
                v.append(e);nn.append(h)
        for q in range(n):
            o=k;f+=[[o+q,o+q+1,o+n+1+q+1],[o+q,o+n+1+q+1,o+n+1+q]]
        k+=2*(n+1)
    v=np.array(v);nn=np.array(nn)
    if inc:
        r=np.array([[1,0,0],[0,math.cos(inc),-math.sin(inc)],[0,math.sin(inc),math.cos(inc)]]);v=v@r.T;nn=nn@r.T
    mete(v+c,nn,f,slot,pz)
def caja(c,d,slot,pz,R=None,b=.008,est=(1,1)):
    """Caja con cantos matados; est estrecha el extremo +z en x e y."""
    d=np.array(d)/2;c=np.array(c,float);v=[];n=[];f=[]
    for ax in range(3):
        for s in(-1,1):
            u,w=(ax+1)%3,(ax+2)%3;o=len(v)
            for a,bb in((-1,-1),(1,-1),(1,1),(-1,1)):
                p=np.zeros(3);p[ax]=s*d[ax];p[u]=a*(d[u]-b);p[w]=bb*(d[w]-b);g=np.zeros(3);g[ax]=s;v.append(p);n.append(g)
            f+=[[o,o+1,o+2],[o,o+2,o+3]]
    # cantos
    for ax in range(3):
        u,w=(ax+1)%3,(ax+2)%3
        for su in(-1,1):
            for sw in(-1,1):
                o=len(v)
                for a in(-1,1):
                    p=np.zeros(3);p[ax]=a*(d[ax]-b);p[u]=su*d[u];p[w]=sw*(d[w]-b);q=p.copy();q[u]=su*(d[u]-b);q[w]=sw*d[w];g=np.zeros(3);g[u]=su;h=np.zeros(3);h[w]=sw;m=(g+h)/2**.5;v+=[p,q];n+=[m,m]
                f+=[[o,o+1,o+3],[o,o+3,o+2]]
    v=np.array(v);n=np.array(n);t=(v[:,2]/d[2]+1)/2;v[:,0]*=1+(est[0]-1)*t;v[:,1]*=1+(est[1]-1)*t
    if R is not None:v=v@np.array(R).T;n=n@np.array(R).T
    mete(v+c,n,f,slot,pz)
rx=lambda a:np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]])
def barra(a,b,r0,r1,slot,pz,n=8):
    a,b=np.array(a,float),np.array(b,float);t=b-a;L=np.linalg.norm(t);t/=L;u=np.cross(t,[0,1,0] if abs(t[1])<.9 else [1,0,0]);u/=np.linalg.norm(u);w=np.cross(t,u);v=[];nn=[];f=[]
    for p,r in((a,r0),(b,r1)):
        for q in range(n):
            e=u*math.cos(q/n*2*math.pi)+w*math.sin(q/n*2*math.pi);v.append(p+e*r);nn.append(e)
    for q in range(n):f+=[[q,(q+1)%n,n+(q+1)%n],[q,n+(q+1)%n,n+q]]
    mete(v,nn,f,slot,pz)
def rueda(x,y,z,r,pz,rad=12,slot=CUE):
    s=1 if x>0 else -1
    torno([(-.036,r-.075),(-.036,r-.012),(-.036,r-.012),(.036,r-.012),(.036,r-.012),(.036,r-.075),(.036,r-.075),(-.036,r-.075)],slot,pz,'x',(x,y,z),30)
    torno([(-.034,r-.013),(-.034,r),(-.034,r),(.034,r),(.034,r),(.034,r-.013)],HIE,pz,'x',(x,y,z),30)
    q=[(-.17,.045),(-.17,.075),(-.17,.075),(-.10,.088),(-.035,.112),(.035,.112),(.09,.090),(.15,.072),(.15,.072),(.15,.03)];torno([(a*s,b) for a,b in q][::1 if s>0 else -1],slot,pz,'x',(x,y,z),14)
    for a in(-.145,-.055,.055,.13):torno([(a*s-.010,.094 if abs(a)>.1 else .112),(a*s-.010,.100 if abs(a)>.1 else .118),(a*s+.010,.100 if abs(a)>.1 else .118),(a*s+.010,.094 if abs(a)>.1 else .112)],HIE,pz,'x',(x,y,z),14)
    for i in range(rad):
        a=(i+.5)/rad*2*math.pi;d=np.array([0,math.sin(a),math.cos(a)]);barra(np.array([x+.012*s,y,z])+d*.10,np.array([x,y,z])+d*(r-.07),.027,.021,slot,pz,6)
# ---- Tubo (bronce, 1,85 m), con fajas, muñones y cascabel. Eje algo levantado.
inc=-.035;c0=np.array([0,1.02,.06]);pf=[(-.98,.0),(-.98,.030),(-.95,.046),(-.915,.040),(-.89,.026),(-.875,.05),(-.86,.105),(-.845,.142),(-.845,.142),(-.845,.158),(-.80,.158),(-.80,.158),(-.80,.147),(-.62,.143),(-.62,.150),(-.59,.150),(-.59,.141),(-.18,.130),(-.18,.140),(-.14,.140),(-.14,.124),(.10,.119),(.10,.127),(.13,.127),(.13,.110),(.74,.090),(.74,.098),(.765,.098),(.765,.092),(.83,.104),(.875,.122),(.90,.122),(.90,.122),(.905,.108),(.905,.108),(.905,.056),(.905,.056),(.60,.054)]
torno(pf[::-1],LAT,0,'z',c0,26,inc);torno([(-.24,.0),(-.24,.052),(-.24,.052),(.24,.052),(.24,.052),(.24,.0)][::-1],LAT,0,'x',c0+[0,-.02,-.05],14)
for x in(-.045,.045):
    P=[c0+np.array([x,.125+.045*math.sin(t*math.pi),-.02-.16*t]) for t in np.linspace(0,1,7)]
    for a,b in zip(P,P[1:]):barra(a,b,.013,.013,LAT,0,6)
# ---- Cureña: gualderas (2 francesa, 3 inglesa de mástil), eje, ruedas y herrajes
for x in(-.80,.80):rueda(x,.70,0,.70,0,14)
torno([(-.80,.045),(.80,.045)],HIE,0,'x',(0,.70,0),10);caja((0,.735,0),(1.16,.15,.17),CUE,0)
for s in(-1,1):
    # Francesa: dos gualderas largas que se juntan en la contera
    P=[(.62,.955,.15),(.10,.93,.20),(-.55,.72,.17),(-1.20,.43,.15),(-1.95,.13,.15)]
    for (z0,y0,h0),(z1,y1,h1) in zip(P,P[1:]):
        L=math.hypot(z1-z0,y1-y0);a=-math.atan2(y1-y0,z1-z0);x0=s*(.20-.05*((.62-(z0+z1)/2)/2.57)*1.6);caja((x0,(y0+y1)/2,(z0+z1)/2),(.075,(h0+h1)/2,L+.03),CUE,2,rx(a))
    for z,y in((.35,.985),(-.10,.90),(-.9,.57)):caja((s*.20*(1-.1*(z<-.5)),y,z),(.085,.24,.035),HIE,2,rx(-.25 if z<.2 else 0))
    # Inglesa: cureña de mástil, con gualderas cortas
    for (z0,y0,h0),(z1,y1,h1) in zip([(.45,.955,.17),(-.1,.92,.22)],[(-.1,.92,.22),(-.72,.72,.16)]):
        L=math.hypot(z1-z0,y1-y0);a=-math.atan2(y1-y0,z1-z0);caja((s*.19,(y0+y1)/2,(z0+z1)/2),(.07,(h0+h1)/2,L+.02),CUE,3,rx(a))
    caja((s*.52,.93,.02),(.34,.24,.40),CUE,3);caja((s*.52,1.06,.02),(.36,.025,.42),CUE,3)
    barra((s*.20,1.02,-.0),(s*.27,1.02,-.0),.075,.075,HIE,0,12)
for z,y in((-.45,.72),(-1.75,.22),(.45,.90)):caja((0,y,z),(.36 if z>-1 else .24,.11,.09),CUE,2)
caja((0,.44,-1.15),(.20,.20,1.95),CUE,3,rx(math.atan2(-.62,-1.75)+math.pi),est=(.85,.85));caja((0,.16,-1.97),(.24,.10,.22),HIE,0);barra((-.28,.40,-1.62),(.28,.40,-1.62),.018,.018,HIE,0,6);barra((0,.62,-.62),(0,.90,-.66),.026,.026,HIE,0,8)
for s in(-1,1):barra((s*.09,.24,-1.9),(s*.10,.95,-2.75),.022,.018,MAD,0,6)
# cubo, escobillón y atacador colgados
torno([(-.13,.0),(-.13,.11),(-.13,.11),(.13,.125),(.13,.125),(.10,.11),(.10,.0)],MAD,0,'x',(0,.42,-.16),12);barra((.27,.80,.55),(.25,.36,-1.55),.017,.017,MAD,0,6);barra((.27,.80,.55),(.27,.86,.83),.055,.055,MAD,0,8)
# ---- Armón (30): dos ruedas, caja de municiones y lanza
for x in(-.78,.78):rueda(x,.62,-3.05,.62,30,12)
caja((0,.66,-3.05),(1.2,.13,.15),CUE,30);torno([(-.78,.04),(.78,.04)],HIE,30,'x',(0,.62,-3.05),8);caja((0,.98,-3.05),(1.02,.42,.52),CUE,30);caja((0,1.21,-3.05),(1.06,.05,.56),CUE,30);barra((0,.66,-2.9),(0,.62,-2.05),.045,.03,HIE,30)
for x in(-.3,.3):caja((x,.98,-3.05),(.05,.44,.54),HIE,30);caja((x*.8,.70,-3.55),(.07,.09,1.0),CUE,30)
barra((0,.74,-3.5),(0,.92,-6.6),.05,.035,CUE,30);barra((-.62,.76,-3.75),(.62,.76,-3.75),.03,.03,CUE,30)
v=np.concatenate(V);n=np.concatenate(N);s=np.concatenate(S);q=np.concatenate(Q);u=np.concatenate(U);f=np.array(F)
g=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);m=np.einsum('ij,ij->i',g,n[f].sum(1))<0;f[m]=f[m][:,::-1];ok=np.linalg.norm(g,axis=1)>1e-10;f=f[ok]
rng=np.random.default_rng(1);D=rng.normal(size=(20,3));D/=np.linalg.norm(D,axis=1,keepdims=True)
def ao(sel):
    t=f[np.isin(q[f[:,0]],sel)];b=BVHTree.FromPolygons(v.tolist(),t.tolist());r=np.ones(len(v))
    for i in np.unique(t):
        h=k=0
        for d in D:
            c=d@n[i]
            if c<0:d,c=-d,-c
            k+=c
            if b.ray_cast(Vector(v[i]+n[i]*.004),Vector(d),.6)[0] is None:h+=c
        r[i]=h/k
    return r
A=ao([0,2,30]);B=ao([0,3,30]);A[q==3]=B[q==3]
np.savez('/tmp/fig/canon.npz',v=v,n=n,s=s,q=q,ao=A,f=f);print('cañón',len(v),len(f),v.min(0),v.max(0))
