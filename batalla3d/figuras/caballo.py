# Caballo: malla y textura CC0 de OpenGameArt, con arreos modelados aquí y aires calcados del caballo animado de Quaternius (CC0).
import math,numpy as np,bpy
from PIL import Image
S='/tmp/fig/';H=np.load(S+'caballo.npy',allow_pickle=True).item();Q=np.load(S+'gait.npy',allow_pickle=True).item()
ESC=1.08;NB=20
v=H['v'].copy();v[:,0]-=(v[:,0].min()+v[:,0].max())/2;v[:,2]-=v[:,2].min();V0=np.stack([v[:,0],v[:,2],-v[:,1]],1);V0[:,2]-=V0[:,2].mean();V0*=1.86/V0[:,1].max()*ESC
sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
# Huesos: 0 tronco 1 cuello 2 cuello alto 3 cabeza 4 cola 5 cola baja · 6-8 mano izq · 9-11 mano dcha · 12-15 pata izq · 16-19 pata dcha
j=lambda y,z,x=0:np.array([x,y,z])*ESC
DEL=[j(.98,.39,.20),j(.455,.30,.205),j(.185,.255,.20),j(.04,.30,.20)];TRA=[j(1.14,-.62,.2),j(.90,-.60,.2),j(.455,-.87,.205),j(.17,-.89,.20),j(.04,-.845,.20)]
esp=lambda p:p*[-1,1,1]
O=np.array([j(1.1,-.1),j(1.26,.42),j(1.50,.62),j(1.70,.80),j(1.22,-.93),j(.95,-1.02)]+DEL[:3]+[esp(p) for p in DEL[:3]]+TRA[:4]+[esp(p) for p in TRA[:4]])
PAD=[-1,0,1,2,0,4,0,6,7,0,9,10,0,12,13,14,0,16,17,18]
def pesos(p):
    x,y,z=(p/ESC).T;w=np.zeros((len(p),NB));iz=x>0
    # Cuello y cabeza, a lo largo de su eje
    e=np.array([.62,.78]);e/=np.linalg.norm(e);t=(z-.42)*e[0]+(y-1.26)*e[1];arr=sm(-.10,.12,t)*sm(.24,.42,z);t2=sm(.16,.34,t);t3=sm(.40,.54,(z-.42)*.72+(y-1.26)*.70+0*t)*sm(.70,.80,z)
    w[:,1]=arr*(1-t2);w[:,2]=arr*t2*(1-t3);w[:,3]=arr*t3
    cola=sm(-.90,-.97,z)*sm(1.10,1.16,y);w[:,4]=np.maximum(w[:,4],cola)
    d=sm(1.02,.70,y)*sm(.10,.18,np.abs(x)+.25*sm(.8,.7,y))*sm(.08,.2,z)*(arr<.5);k=sm(.51,.41,y);c=sm(.215,.155,y)
    for b,s in((6,iz),(9,~iz)):w[:,b]+=d*(1-k)*s;w[:,b+1]+=d*k*(1-c)*s;w[:,b+2]+=d*k*c*s
    d=sm(1.22,.86,y)*sm(-.38,-.56,z+.12*sm(.95,.75,y)*0)*(1-cola)*sm(.02,.12,np.abs(x)+.25*sm(.8,.7,y));m=sm(.98,.76,y);k=sm(.52,.40,y);c=sm(.20,.14,y)
    for b,s in((12,iz),(16,~iz)):w[:,b]+=d*(1-m)*s;w[:,b+1]+=d*m*(1-k)*s;w[:,b+2]+=d*k*(1-c)*s;w[:,b+3]+=d*k*c*s
    w[:,0]=np.maximum(0,1-w[:,1:].sum(1));return w/w.sum(1,keepdims=True)
PT=[];SL=dict(caballo=17,crin=18,mantilla=19,arreos=20,laton=11,manta=13)
def pon(n,v,f,slot,w=None,uv=None,pieza=0):PT.append(dict(n=n,v=np.asarray(v,float),f=[list(q) for q in f],slot=SL[slot],w=pesos(np.asarray(v,float)) if w is None else w,uv=uv,pieza=pieza))
def hueso(b,n):w=np.zeros((n,NB));w[:,b]=1;return w
bpy.ops.wm.read_factory_settings(use_empty=True)
def cuerpo(nivel,ratio=None):
    m=bpy.data.meshes.new('c');m.from_pydata(V0.tolist(),[],H['f']);m.uv_layers.new().data.foreach_set('uv',H['uv'].astype('f').ravel());o=bpy.data.objects.new('c',m);bpy.context.scene.collection.objects.link(o)
    if nivel:d=o.modifiers.new('s','SUBSURF');d.levels=nivel
    if ratio:d=o.modifiers.new('d','DECIMATE');d.ratio=ratio
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());h=e.to_mesh();h.calc_loop_triangles();v=np.array([p.co[:] for p in h.vertices]);u=np.zeros(len(h.loops)*2,'f');h.uv_layers[0].data.foreach_get('uv',u);u=u.reshape(-1,2);L=np.array([t.loops[:] for t in h.loop_triangles]);vi=np.zeros(len(h.loops),'i');h.loops.foreach_get('vertex_index',vi);T=vi[L]
    if (np.einsum('ij,ij->i',np.cross(v[T[:,1]]-v[T[:,0]],v[T[:,2]]-v[T[:,0]]),v[T[:,0]]-v.mean(0))).mean()<0:L=L[:,::-1];T=vi[L]
    e.to_mesh_clear();return v,T,u[L]
from mathutils.bvhtree import BVHTree
from mathutils import Vector
vb,tb,_=cuerpo(1);bvh=BVHTree.FromPolygons(vb.tolist(),tb.tolist())
def fuera(x,y,z,d):
    """Punto sobre el pelo a la altura y, visto desde el costado, separado d."""
    c=np.array([0,1.05*ESC if y is None else y,z]);r=bvh.ray_cast(Vector((x,y,z)),Vector((-np.sign(x),0,0)),2);return r
def anillo(z,a0,a1,n,d,cy=1.12*ESC):
    """Contorno del lomo entre dos ángulos medidos desde la vertical."""
    P=[]
    for a in np.linspace(a0,a1,n):
        e=np.array([math.sin(a),math.cos(a),0]);h=bvh.ray_cast(Vector(np.array([0,cy,z])+e*1.2),Vector(-e),1.3);P.append(np.array(h[0])+e*d if h[0] else np.array([0,cy,z])+e*.3)
    return P
def rejilla(F):
    n,m=len(F),len(F[0]);V=np.array(F).reshape(-1,3);G=[[i*m+k,i*m+k+1,(i+1)*m+k+1,(i+1)*m+k] for i in range(n-1) for k in range(m-1)];return V,G
def tubo(P,r,n=6,cierra=True,plano=1.):
    P=np.asarray(P,float);r=np.broadcast_to(r,len(P));V=[]
    for i,p in enumerate(P):
        t=P[min(i+1,len(P)-1)]-P[max(i-1,0)];t/=np.linalg.norm(t);a=np.cross(t,[0,1,0] if abs(t[1])<.9 else [0,0,1]);a/=np.linalg.norm(a);b=np.cross(a,t);V+=[p+a*math.cos(q)*r[i]*plano+b*math.sin(q)*r[i] for q in np.arange(n)/n*2*math.pi]
    G=[[i*n+k,(i+1)*n+k,(i+1)*n+(k+1)%n,i*n+(k+1)%n] for i in range(len(P)-1) for k in range(n)]
    if cierra:G+=[list(range(n)),list(range((len(P)-1)*n,len(P)*n))[::-1]]
    return np.array(V),G
# Mantilla (chabraca): cubre lomo y grupa, con puntas atrás
F=[]
for z in np.linspace(.17,-.74,13)*ESC:
    t=(z/ESC-.17)/-.91;am=1.35+.55*sm(.55,.95,t);F.append(anillo(z,-am,am,17,.022))
V,G=rejilla(F);pon('mantilla',V,G,'mantilla',hueso(0,len(V)));bd=np.array([[i,k] for i in range(13) for k in range(17)]);BORDE=((bd[:,0]<1)|(bd[:,0]>11)|(bd[:,1]<1)|(bd[:,1]>15))
# Silla y maleta
V,G=rejilla([anillo(z,-.95,.95,11,.045+h) for z,h in((.16,.0),(.13,.075),(.08,.06),(.0,.012),(-.12,.01),(-.20,.05),(-.24,.085),(-.27,.0))]);pon('silla',V,G,'arreos',hueso(0,len(V)))
V,G=tubo([(-.27,1.475*ESC,-.42*ESC),(-.25,1.48*ESC,-.42*ESC),(.25,1.48*ESC,-.42*ESC),(.27,1.475*ESC,-.42*ESC)],[.07,.092,.092,.07],9);pon('maleta',V,G,'mantilla',hueso(0,len(V)))
# Cincha, pretal y estribos
for s in(-1,1):
    x=.36*s;P=[(.30*s,1.24*ESC,.05),(x*1.06,1.0,.06),(.375*s,.80,.05)];V,G=tubo(P,.013,4,plano=2);pon('ación',V,G,'arreos',hueso(0,len(V)))
    P=[(x+.055*math.cos(a)*s,.755+.055*math.sin(a),.05) for a in np.linspace(-.6,3.75,9)];V,G=tubo(P,.008,4);pon('estribo',V,G,'laton',hueso(0,len(V)))
P=anillo(.20*ESC,-3.0,3.0,25,.012);V=np.array([p+[0,0,d] for p in P for d in(-.028,.028)]);G=[[2*i,2*i+1,2*i+3,2*i+2] for i in range(24)];pon('cincha',V,G,'arreos',hueso(0,len(V)))
# Crines: varias láminas sobre el filo del cuello, caídas a la derecha
rng=np.random.default_rng(4);cr=[(1.30,.18),(1.40,.33),(1.475,.44),(1.565,.51),(1.655,.60),(1.72,.69),(1.775,.79)]
def filo(t):
    k=t*(len(cr)-1);i=min(int(k),len(cr)-2);f=k-i;a,b=np.array(cr[i]),np.array(cr[i+1]);q=a*(1-f)+b*f;return np.array([0,q[0]+.012,q[1]])*ESC
for capa in range(3):
    F=[]
    for k in range(15):
        t=.12+.88*k/14;p=filo(t);L=(.17+.09*math.sin(t*3.1)+.05*rng.random())*(1+.12*capa);fila=[]
        for q in np.linspace(0,1,5):
            o=p+np.array([-.010-.105*min(1,q*1.6)-.012*capa+.010*rng.random(),.014-L*q**1.25,-.05*q+.012*rng.random()]);h=bvh.find_nearest(Vector(o));n=np.array(h[1]);d=(o-np.array(h[0]))@n
            if d<.012+.010*capa:o=np.array(h[0])+n*(.014+.010*capa)
            fila.append(o)
        F.append(fila)
    V,G=rejilla(F);pon('crin',V,G,'crin')
F=[[np.array([x*(1-.2*q),1.79-.16*q-.03*q*q,.845+.115*q+.025*(1-abs(x)/.04)])*ESC for x in(-.04,-.014,.014,.04)] for q in np.linspace(0,1,4)];V,G=rejilla(F);pon('flequillo',V,G,'crin',hueso(3,len(V)))
P=np.array([(0,1.205,-.955),(0,1.20,-1.02),(0,1.10,-1.075),(0,.95,-1.10),(0,.78,-1.10),(0,.62,-1.085),(0,.48,-1.07)])*ESC;V,G=tubo(P,[.03,.045,.062,.075,.078,.06,.012],8);t=np.clip((1.12-V[:,1]/ESC)/.35,0,1);w=np.zeros((len(V),NB));w[:,4]=1-t;w[:,5]=t;pon('cola',V+0*V,G,'crin',w)
# Cabezada y riendas
def cinta(P,an,b,d=.007):
    V=[];P=np.array(P)*ESC
    for i,p in enumerate(P):
        h=bvh.find_nearest(Vector(p));n=np.array(h[1]);q=np.array(h[0])+n*d;t=P[min(i+1,len(P)-1)]-P[max(i-1,0)];e=np.cross(t,n);e/=np.linalg.norm(e)+1e-9;V+=[q-e*an,q+e*an]
    G=[[2*i,2*i+1,2*i+3,2*i+2] for i in range(len(P)-1)];pon('cabezada',V,G,'arreos',hueso(b,len(V)))
for s in(-1,1):
    cinta([(0,1.775,.80),(.07*s,1.70,.80),(.105*s,1.60,.83),(.09*s,1.51,.93),(.06*s,1.45,1.03)],.011,3)
    cinta([(0,1.56,1.05),(.05*s,1.53,1.04),(.075*s,1.47,1.0),(.04*s,1.42,.97)],.010,3);cinta([(0,1.735,.89),(.06*s,1.71,.86),(.09*s,1.665,.82)],.010,3)
    n=9;A=np.array([.065*s,1.445,1.04])*ESC;B=np.array([.03*s,(1.50+.27)/ESC,.27/ESC])*ESC;P=[A*(1-t)+B*t+np.array([.11*s*math.sin(t*math.pi),-.10*math.sin(t*math.pi),0]) for t in np.linspace(0,1,n)];V,G=tubo(P,.0075,3,False);t=np.repeat(np.linspace(0,1,n),3);w=np.zeros((len(V),NB));w[:,3]=np.clip(1-t*2.2,0,1);w[:,1]=np.clip(1-np.abs(t-.45)*2.2,0,1);w[:,0]=np.clip(t*2.2-1.2,0,1);pon('riendas',V,G,'arreos',w/w.sum(1,keepdims=True))
# ---- Niveles
out={}
def nor(v,T):
    n=np.zeros_like(v);c=np.cross(v[T[:,1]]-v[T[:,0]],v[T[:,2]]-v[T[:,0]])
    for i in range(3):np.add.at(n,T[:,i],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def nivel(nom,sub,ratio,quita=(),aligera=False):
    v,T,u=cuerpo(sub,ratio);n=nor(v,T);k=np.c_[T.ravel(),np.round(u.reshape(-1,2)*65535)].astype(np.int64);_,pr,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);s=T.ravel()[pr];w=pesos(v)
    ao=.62+.38*np.clip(v[:,1]/ESC*0+.5+.5*n[:,1]+.35*np.clip((np.abs(v[:,0])-.12)/.2,0,1),0,1);A=[np.c_[v[s],n[s],u.reshape(-1,2)[pr]]];D=[np.c_[w[s],ao[s],np.full(len(s),17),np.zeros(len(s))]];I=[inv.reshape(-1,3)];b=len(s)
    visto=0
    for p in PT:
        if p['n'] in quita:continue
        if p['n']=='crin':
            visto+=1
            if aligera and visto>1:continue
        q=p['v']
        if p['n']=='mantilla' and nom in('n1','n2','n3'):q=q+(q-[0,1.05*ESC,0])*[1,1,0]*(.05 if nom=='n1' else .10)
        T=np.array([t for f in p['f'] for t in([f] if len(f)==3 else [[f[0],f[i],f[i+1]] for i in range(1,len(f)-1)])]);n=nor(q,T)
        if p['n'] in('mantilla','silla','cincha','cabezada','crin','flequillo'):
            c=np.array([0,1.0*ESC,0]) if p['n'] in('mantilla','silla','cincha') else np.array([0,1.45,.6]) if p['n']!='cabezada' else np.array([0,1.56,.93])*ESC
            fl=((q-c)*n).sum(1).mean()<0
            if fl:n=-n;T=T[:,::-1]
        uv=np.zeros((len(q),2));
        if p['n']=='mantilla':uv[:,0]=BORDE
        if p['slot']==18:uv[:,0]=np.tile(np.linspace(0,1,len(q)//4 if p['n']=='flequillo' else 5 if p['n']=='crin' else 8),len(q))[:len(q)];uv[:,1]=q[:,2]*3
        A.append(np.c_[q,n,uv]);D.append(np.c_[p['w'],np.full(len(q),.95),np.full(len(q),p['slot']),np.zeros(len(q))]);I.append(T+b);b+=len(q)
    out[nom+'_v']=np.concatenate(A).astype('f');out[nom+'_d']=np.concatenate(D).astype('f');out[nom+'_i']=np.concatenate(I).astype('i');print(nom,b,len(out[nom+'_i']))
M={'cabezada','estribo','ación','riendas','flequillo','cincha'}
nivel('n0',1,None);nivel('n1',0,None,{'estribo'},False);nivel('n2',0,.62,M,True);nivel('n3',0,.28,M|{'silla'},True);np.savez(S+'cab.npz',**out)
im=Image.open(S+'src/horse_diffuse.png').convert('RGB').resize((1024,1024),Image.LANCZOS);im.save(S+'cab_d.png')
# ---- Aires
BQ=Q['B'];qi=lambda n:BQ.index(n);C=np.array([[1,0,0],[0,0,1],[0,-1,0.]]);kq=1.46/3.1
ang=lambda d:math.atan2(d[2],d[1])   # ángulo en el plano sagital, desde la vertical
rx=lambda a:np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]])
CAD=[(['FrontUpperLeg.L','FrontLowerLeg.L','IKFrontLeg.L','FF.L'],6),(['FrontUpperLeg.R','FrontLowerLeg.R','IKFrontLeg.R','FF.R'],9),(['BackLeg.L','BackUpperLeg.L','BackLowerLeg.L','IKBackLeg.L','FFB.L'],12),(['BackLeg.R','BackUpperLeg.R','BackLowerLeg.R','IKBackLeg.R','FFB.R'],16),(['Back','Torso3'],0),(['Neck1','Neck2'],1),(['Neck2','Head'],2),(['Head','Ear3.L'],3),(['Tail2','Tail4'],4),(['Tail4','Tail7'],5)]
def cuadro(K,am=1.):
    p=lambda M,n:C@M[qi(n)][:,3];A=np.zeros(NB)
    for ns,b in CAD:
        for i in range(len(ns)-1):
            d=ang(p(K,ns[i+1])-p(K,ns[i]))-ang(p(Q['rest'],ns[i+1])-p(Q['rest'],ns[i]));A[b+i]=(d+math.pi)%(2*math.pi)-math.pi
    dt=(p(K,'Torso')-p(Q['rest'],'Torso'))*kq;
    for b in(4,5):A[b]=max(-.75,min(.5,A[b]*.55))
    return A,dt
def clip(n,am=1.,cuello=0.):
    fr=[]
    for K in Q[n]:
        A,dt=cuadro(K);R=[rx(a) for a in A]
        for b,q in((1,.6),(2,.8),(3,.9)):R[b]=rx(A[b]*q+cuello*(1 if b<3 else .4))
        P=np.zeros((NB,3));P[0]=O[0]+[0,dt[1],dt[2]*.3 if n!='Death' else dt[2]]
        for b in range(1,NB):P[b]=P[PAD[b]]+R[PAD[b]]@(O[b]-O[PAD[b]])
        M=np.zeros((NB,3,4))
        for b in range(NB):M[b,:,:3]=R[b];M[b,:,3]=P[b]-R[b]@O[b]
        fr.append(M)
    fr=np.array(fr);W=out['n1_d'][:,:20];X=np.einsum('vb,fbij->fvij',W,fr);y=(np.einsum('fvij,vj->fvi',X[...,:3],out['n1_v'][:,:3])+X[...,3])[:,:,1]
    m=y.min(1);print(n,'suelo',m.round(3))
    s=m.min() if n in('Gallop',) else np.median(m);fr[:,:,1,3]-=s if n!='Death' else m[:,None];return fr
CL=dict(quieto=clip('Idle')[:-1:2],paso=clip('Walk')[:-1],galope=clip('Gallop')[:-1])
# El galope se dobla de fotogramas para que gane suavidad
g=CL['galope'];CL['galope']=np.stack([g,(g+np.roll(g,-1,0))/2],1).reshape(-1,NB,3,4)
np.savez(S+'cabclips.npz',O=O,orden=np.array(list(CL)),fps=np.array([12,26,44]),**{k:v.astype('f') for k,v in CL.items()})
