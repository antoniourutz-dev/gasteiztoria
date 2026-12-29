# Modela al soldado de a pie: cuerpo de MakeHuman (CC0), uniforme de 1813 y equipo. Escribe /tmp/fig/soldado.npz
import sys,math,numpy as np
sys.path[:0]=['/tmp/fig','.']
from cuerpo import *
import bpy,bmesh
from mathutils.bvhtree import BVHTree
from mathutils import Vector
RNG=np.random.default_rng(1813)
# Ranuras de color de la paleta
P=dict(piel=0,casaca=1,vueltas=2,pantalon=3,bota=4,tocado=5,plumero=6,correaje=7,mochila=8,madera=9,acero=10,laton=11,falda=12,manta=13,ojo=14,solapa=15,lona=16)
# Piezas que solo lleva quien le toca (0 = siempre)
Q=dict(siempre=0,chaco=1,sombrero=2,colbac=3,casco=4,bicornio=5,gorra=6,frances=7,falda=11,equipo=12,britanico=13,mosquete=14,bigote=15,faldon=16,sable=17,patillas=18,tambor=19)
v,vt,g=carga([('caucasian-male-young',1),('male-young-averagemuscle-averageweight-idealproportions',.3)])
HU,J=articula(v);y0=v[[i for q in g['body'] for i,_ in q],1].min();v[:,1]-=y0;J={k:j-[0,y0,0] for k,j in J.items()}
hue=lambda n,e='head':J[HU[n][e]]
W=pesos(len(v));F=lambda k:[[i for i,_ in q] for q in g[k]]
partes=[]
def nor(v,f):
    n=np.zeros_like(v)
    for q in f:
        a=np.cross(v[q[1]]-v[q[0]],v[q[2]]-v[q[0]]) if len(q)==3 else np.cross(v[q[2]]-v[q[0]],v[q[3]]-v[q[1]])
        for i in q:n[i]+=a
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def compacta(v,f,*x):
    u=sorted({i for q in f for i in q});m={a:b for b,a in enumerate(u)};return (v[u],[[m[i] for i in q] for q in f],*[a[u] for a in x])
def tris(f): return [t for q in f for t in ([q] if len(q)==3 else [[q[0],q[i],q[i+1]] for i in range(1,len(q)-1)])]
def pon(nombre,v,f,w,slot,pieza=0,dens=1.,meta=None,zona=0):
    v=np.asarray(v,float);f=[list(q) for q in f];w=np.asarray(w,float)
    # Las cintas y chapas miran siempre hacia fuera del cuerpo.
    if nombre.rstrip('ID') in ('tirante','charretera','hombrera','puño','faldon','barbuquejo','cinta','cuello','correaManta','chapa','visera') or 'cinta' in nombre:
        c=v.mean(0) if nombre=='correaManta' else np.array([0,v[:,1].mean(),0.]) if nombre.rstrip('ID')!='puño' else v.mean(0);sg=0
        for q in f:
            a=np.cross(v[q[1]]-v[q[0]],v[q[2]]-v[q[0]]);sg+=a@(v[q].mean(0)-c)
        if sg<0:f=[q[::-1] for q in f]
    w=np.tile(w,(len(v),1)) if w.ndim==1 else w
    partes.append(dict(n=nombre,v=v,f=[list(map(int,q)) for q in f],w=w/w.sum(1,keepdims=True),slot=P[slot],pieza=Q[pieza] if pieza else 0,dens=dens,meta=meta,zona=zona))
def h1(*b):
    w=np.zeros(20)
    for k in b: w[B.index(k)]=1
    return w
def alinear(v,f,n,modo='SUBSURF',nivel=1,ratio=None,lisa=0):
    """Pasa una malla por Blender: suavizado, subdivisión o reducción, conservando atributos por vértice."""
    m=bpy.data.meshes.new('t');m.from_pydata(v.tolist(),[],f);o=bpy.data.objects.new('t',m);bpy.context.scene.collection.objects.link(o)
    for k in range(n.shape[1]):
        a=m.attributes.new(f'w{k}','FLOAT','POINT');a.data.foreach_set('value',n[:,k].astype('f'))
    if lisa: d=o.modifiers.new('s','SMOOTH');d.iterations=lisa;d.factor=.5
    if modo=='SUBSURF': d=o.modifiers.new('d','SUBSURF');d.levels=nivel
    if ratio: d=o.modifiers.new('r','DECIMATE');d.ratio=ratio;d.use_symmetry=False
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());q=e.to_mesh();V=np.array([p.co[:] for p in q.vertices]);G=[list(p.vertices) for p in q.polygons]
    N=np.zeros((len(V),n.shape[1]))
    for k in range(n.shape[1]):
        t=np.zeros(len(V),'f');q.attributes[f'w{k}'].data.foreach_get('value',t);N[:,k]=t
    e.to_mesh_clear();bpy.data.objects.remove(o);return V,G,N
bpy.ops.wm.read_factory_settings(use_empty=True)
# ---------------------------------------------------------------- Manos cerradas sobre el arma
def rot(e,a):
    e=np.asarray(e)/np.linalg.norm(e);K=np.array([[0,-e[2],e[1]],[e[2],0,-e[0]],[-e[1],e[0],0]]);return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
import json
wf=json.load(open(S+'default_weights.mhw'))['weights'];agarre={}
vm=v.copy()
for s,lado in (('.L',1),('.R',-1)):
    nud=[hue(f'finger{k}-1{s}') for k in (2,3,4,5)];muñ=hue('wrist'+s);ded=hue('finger3-1'+s)-muñ;ded/=np.linalg.norm(ded)
    trav=nud[0]-nud[3];trav-=ded*(trav@ded);trav/=np.linalg.norm(trav)          # hacia el índice
    palma=np.cross(ded,trav)*lado                                                  # sale de la palma
    # Comprobar el sentido con el pulgar, que queda del lado de la palma.
    if (hue('finger1-3'+s)-nud[0])@palma<0: palma=-palma
    for k in (2,3,4,5):
        M=np.eye(3);T=np.zeros(3);ang=(1.12,1.22,.8)
        for j in (1,2,3):
            p=hue(f'finger{k}-{j}{s}');eje=np.cross(ded,palma);R=rot(eje,ang[j-1]);R2=M@R@np.linalg.inv(M) if 0 else M@R
            c=M@p+T;M=R2;T=c-M@p
            for i,x in wf.get(f'finger{k}-{j}{s}',[]): vm[i]+=x*((M@v[i]+T)-v[i])
    M=np.eye(3);T=np.zeros(3)
    for j,a in ((1,.35),(2,.45),(3,.6)):
        p=hue(f'finger1-{j}{s}');d=hue(f'finger1-{j}{s}','tail')-p;hacia=palma*.55-trav*.5+ded*.1;eje=np.cross(d,hacia);R=rot(eje,a);c=M@p+T;M=M@R;T=c-M@p
        for i,x in wf.get(f'finger1-{j}{s}',[]): vm[i]+=x*((M@v[i]+T)-v[i])
    centro=np.mean(nud,0)+palma*.030+ded*.004
    agarre['I' if lado>0 else 'D']=dict(muñ=muñ,centro=centro,trav=trav,palma=palma,ded=ded)
cuerpo=F('body')
for s,b in (('I','manoI'),('D','manoD')):
    i=B.index(b);f=[q for q in cuerpo if W[q][:,i].mean()>.42];V,G,N=compacta(vm,f,W);V,G,N=alinear(V,G,N,None,ratio=.30);n=nor(V,G);pon('mano'+s,V,G,N,'piel',dens=.8,zona=3)
# ---------------------------------------------------------------- Cabeza
f=[q for q in cuerpo if v[q,1].mean()>1.475 and abs(v[q,0]).max()<.095 and W[q][:,5:].sum()<.4*len(q)]
V,G,N=compacta(v,f,W)
CAB=(V.copy(),[list(q) for q in G])
V,G,N=alinear(V,G,N,None,ratio=.30);N=np.tile(h1('cabeza'),(len(V),1))*np.clip((V[:,1:2]-1.50)/.05,0,1)+np.tile(h1('cuello'),(len(V),1))*(1-np.clip((V[:,1:2]-1.50)/.05,0,1))+1e-6*h1('cabeza')
pon('cabeza',V,G,N,'piel',dens=1.7,zona=1)
for s in 'lr':
    V,G=compacta(v,F(f'helper-{s}-eye'));pon('ojo'+s,V,G,h1('cabeza'),'ojo',dens=2.,zona=2)
bvhC=BVHTree.FromPolygons(CAB[0].tolist(),CAB[1])
def sobre(bvh,o,d,l=1.):
    h=bvh.ray_cast(Vector(o),Vector(d),l);return (np.array(h[0]),np.array(h[1])) if h[0] else (None,None)
# Bigote y patillas, pegados a la cara
def pegote(cam,ancho,gr,slot,pieza,n=7):
    V=[];G=[]
    for t in np.linspace(0,1,n):
        o=np.array([np.interp(t,np.linspace(0,1,len(cam)),[c[k] for c in cam]) for k in range(6)]);p,nn=sobre(bvhC,o[:3],o[3:],.4)
        if p is None: continue
        w=np.interp(t,[0,.25,.75,1],ancho);e=np.array([0,1,0]) if abs(o[5])>.5 else np.array([0,0,1.])
        for a in (-1,0,1): V.append(p+e*w*a+nn*(gr if a==0 else .0005))
    m=len(V)//3;G=[[3*i+a,3*i+3+a,3*i+4+a,3*i+1+a] for i in range(m-1) for a in (0,1)];pon(pieza,V,G,h1('cabeza'),slot,pieza,.5)
pegote([(-.036,1.578,.4,0,0,-1),(-.015,1.592,.4,0,0,-1),(0,1.594,.4,0,0,-1),(.015,1.592,.4,0,0,-1),(.036,1.578,.4,0,0,-1)],[.004,.007,.007,.004],.007,'bota','bigote',9)
# ---------------------------------------------------------------- Ropa: parte de la malla de ropa de MakeHuman
T=F('helper-tights');tv,tf,tw=compacta(v,T,W);tn=nor(tv,tf)
pel,esp,pec=[B.index(k) for k in('pelvis','espalda','pecho')]
brazo=tw[:,5:13].sum(1);piernas=tw[:,13:19].sum(1)
def capa(sel,off,lisa=2,nivel=1,ratio=None):
    f=[q for q in tf if all(sel[i] for i in q)];V,G,N=compacta(tv+tn*off[:,None],f,tw);return alinear(V,G,N,'SUBSURF' if nivel else None,nivel,ratio,lisa)
x,y,z=tv.T
# Pantalón: holgado de rodilla abajo, cae sobre el zapato
hol=.010+.020*np.clip((.62-y)/.4,0,1)*np.clip((y-.07)/.05,0,1)+.006*np.clip((y-.6)/.3,0,1)
sel=(y>.055)&(y<1.06)&(brazo<.05);V,G,N=capa(sel,hol,6,1,.42)
for s,b in ((1,'piernaI'),(-1,'piernaD')):
    q=(V[:,0]*s>0)&(V[:,1]<.36);c=V[q][:,[0,2]].mean(0);k=np.clip((.36-V[q,1])/.3,0,1)[:,None]*.16;V[np.ix_(q,[0,2])]+=(V[np.ix_(q,[0,2])]-c)*k
pon('pantalon',V,G,N,'pantalon',dens=.72,zona=5)
# Zapatos
sel=(y<.14);V,G,N=capa(sel,np.full(len(tv),.007),3,1,.40);V[:,1]=np.maximum(V[:,1],.004);pon('zapato',V,G,N,'bota',dens=.6)
# Casaca: talle alto y ajustado
tal=1.005
relleno=.012+.011*np.exp(-((y-1.30)/.10)**2)*(z>0.03)*(brazo<.3)+.004*(brazo>.5)
sel=(y>tal-.045)&((brazo>.02)|(y>tal-.045));sel&=~((piernas>.3)&(brazo<.05)&(y<tal-.045))
V,G,N=capa(sel,relleno,3,1,.50)
br=N[:,5:13].sum(1)
CAS=(V.copy(),[list(q) for q in G]);pon('casaca',V,G,N,'casaca',dens=1.55,zona=4)
bvh=BVHTree.FromPolygons(CAS[0].tolist(),CAS[1])
# Peso del tronco por altura, para lo que cuelga de él
def wt(p):
    a=np.interp(p[1],[.95,1.06,1.10,1.22,1.27],[0,.35,.65,1,1]);b=np.interp(p[1],[1.12,1.30],[0,1]);w=np.zeros(20);w[0]=1-a;w[1]=a*(1-b);w[2]=a*b;return w
WT=lambda V:np.array([wt(p) for p in V])
# Anillos elípticos apilados: (y, rx, rz, cz)
def torno(an,n=16,tapa=False,cx=0,arco=None):
    V=[];G=[]
    t=np.linspace(0,2*math.pi,n,endpoint=False) if arco is None else np.linspace(*arco,n)
    for a in an:
        yy,rx,rz,cz=a[:4]
        for k in t: V.append([cx+math.sin(k)*rx,yy+(a[4]*math.cos(k) if len(a)>4 else 0),cz+math.cos(k)*rz])
    m=n if arco is None else n-1
    for j in range(len(an)-1):
        for i in range(m):
            k=(i+1)%n;G.append([j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i])
    if tapa: G.append(list(range((len(an)-1)*n,len(an)*n)))
    return np.array(V),G
def caja(c,d,bis=.012,tx=1.,ry=0):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=d,verts=bm.verts)
    if bis: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bis,segments=2,profile=.6,affect='EDGES')
    V=np.array([p.co[:] for p in bm.verts]);G=[[q.index for q in f.verts] for f in bm.faces];bm.free()
    V[:,0]*=1+(tx-1)*(V[:,1]/d[1]+.5);return V@rot([0,1,0],ry).T+np.array(c),G
def tubo(cam,r,n=7,tapa=True):
    cam=np.array(cam,float);r=np.broadcast_to(r,len(cam));V=[];G=[];u=None
    for i,p in enumerate(cam):
        t=cam[min(i+1,len(cam)-1)]-cam[max(i-1,0)];t/=np.linalg.norm(t);u=np.cross(t,[0,0,1.] if abs(t[2])<.9 else [1.,0,0]) if u is None else u-t*(u@t);u/=np.linalg.norm(u);w=np.cross(t,u)
        for k in range(n):a=2*math.pi*k/n;V.append(p+r[i]*(math.cos(a)*u+math.sin(a)*w))
    for j in range(len(cam)-1):
        for i in range(n):k=(i+1)%n;G.append([j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i])
    if tapa:G+= [list(range(n))[::-1],list(range((len(cam)-1)*n,len(cam)*n))]
    return np.array(V),G
# Cuello alto, abierto un dedo por delante
V,G=torno([(1.462,.083,.088,.002,-.030),(1.49,.071,.076,.008,-.022),(1.525,.069,.074,.016,-.010),(1.527,.064,.069,.016,-.010),(1.50,.063,.068,.012,-.018)],20,arco=(.10,2*math.pi-.10))
pon('cuello',V,G,h1('cuello')*.6+h1('pecho')*.4,'vueltas',dens=1.1,zona=6)
V,G=torno([(1.47,.060,.062,.012,-.02),(1.538,.060,.064,.020,-.008)],14);pon('corbatin',V,G,h1('cuello'),'bota',dens=.3)
# Puños
for s,lado in (('I',1),('D',-1)):
    e='.L' if lado>0 else '.R';a=hue('lowerarm01'+e);b=hue('wrist'+e);d=(b-a);L=np.linalg.norm(d);d/=L
    u=np.cross(d,[0,0,1]);u/=np.linalg.norm(u);w=np.cross(d,u);V=[];G=[];n=14
    for t,r in ((L-.105,.0),(L-.103,.0062),(L-.012,.0075),(L-.008,.0),(L-.012,-.006)):
        for k in range(n):
            q=2*math.pi*k/n;dr=math.cos(q)*u+math.sin(q)*w;o=a+d*min(t,L-.045);p,_=sobre(bvh,o+dr*.2,-dr,.3);rr=np.linalg.norm(p-o) if p is not None else .045
            V.append(a+d*t+dr*(min(rr,.06)+r))
    for j in range(4):
        for k in range(n):q=(k+1)%n;G.append([j*n+k,j*n+q,(j+1)*n+q,(j+1)*n+k] if lado>0 else [j*n+k,j*n+q,(j+1)*n+q,(j+1)*n+k])
    pon('puño'+s,V,G,h1('ante'+s),'vueltas',dens=1.,zona=7)
    # Hombrera y su remate
    o=hue('upperarm01'+e);V=[];G=[]
    for t in np.linspace(0,1,5):
        for k in (-1,1):
            p,nn=sobre(bvh,[lado*(.085+.115*t),1.75,.0+k*.024],[0,-1,0],.6);V.append(p+nn*.006)
    G=[[2*i,2*i+1,2*i+3,2*i+2] for i in range(4)];pon('hombrera'+s,V,G,h1('clav'+s)*.7+h1('pecho')*.3,'casaca',dens=.8,zona=8)
    V=[];G=[];n=9
    for j,(dl,al) in enumerate(((0,.004),(.018,.016),(.036,.004))):
        for k in range(n):
            a_=np.interp(k,[0,n-1],[-1.35,1.35]);p,nn=sobre(bvh,o+np.array([lado*(-.005+dl),0,0])+np.array([0,math.cos(a_),math.sin(a_)])*.2,-np.array([0,math.cos(a_),math.sin(a_)]),.4)
            if p is None:p=o+np.array([lado*dl,math.cos(a_)*.06,math.sin(a_)*.06]);nn=np.array([0,math.cos(a_),math.sin(a_)])
            V.append(p+nn*al)
    for j in range(2):
        for k in range(n-1):G.append([j*n+k,j*n+k+1,(j+1)*n+k+1,(j+1)*n+k])
    pon('charretera'+s,V,G,h1('clav'+s)*.5+h1('brazo'+s)*.5,'solapa',dens=.5)
# Faldones
for lado in (1,-1):
    V=[];G=[];nx,ny=5,6
    for j in range(ny):
        t=j/(ny-1);yy=tal+.012-t*.30
        for i in range(nx):
            q=i/(nx-1);a=(math.pi-.02)-q*(1.15-.62*t);rx,rz=.170+.012*t,.128+.035*t;V.append([lado*math.sin(a)*rx,yy+.035*(1-t)*q*0,math.cos(a)*rz-.012-.012*t])
    for j in range(ny-1):
        for i in range(nx-1):G.append([j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i])
    V=np.array(V);w=np.zeros((len(V),20));k=np.clip((tal-V[:,1])/.3,0,1);w[:,0]=1-.55*k;w[:,13 if lado>0 else 16]=.55*k;pon('faldon',V,G,w,'casaca',0,1.,zona=9)
# Falda escocesa
sk=F('helper-skirt');V,G,N=compacta(v,sk,W);f=[q for q in G if .60<V[q,1].mean()<1.04];V,G,N=compacta(V,f,N);V,G,N=alinear(V,G,N,None,ratio=.8);a=np.arctan2(V[:,0],V[:,2]);V[:,[0,2]]*=(1.05+.03*np.sin(a*22))[:,None];pon('falda',V,G,N,'falda','falda',.9,zona=10)
# ---------------------------------------------------------------- Correaje: cintas tendidas sobre la casaca
def banda(p0,p1,ancho,alza,slot,pieza,nombre,n=30,desde=0,hasta=1,centro=None,dens=.7,peso=None):
    """Cinta que rodea el tronco en el plano que pasa por el hombro p0 y la cadera p1."""
    p0,p1=np.array(p0,float),np.array(p1,float);c=(p0+p1)/2 if centro is None else np.array(centro);e=p1-p0;e/=np.linalg.norm(e);f=np.array([0,0,1.]);f-=e*(f@e);f/=np.linalg.norm(f);nn=np.cross(e,f);L=np.linalg.norm(p1-p0)/2
    V=[];G=[]
    for i in range(n+1):
        t=2*math.pi*(desde+(hasta-desde)*i/n);d=-e*math.cos(t)*L*1.0+f*math.sin(t)*.16;d/=np.linalg.norm(d)
        for k in (-1,1):
            o=c+nn*k*ancho/2;q,m=sobre(bvh,o+d*.7,-d,.7)
            V.append(q+m*alza if q is not None else o+d*.15)
    V=np.array(V).reshape(n+1,2,3);dist=np.linalg.norm(np.diff(V.mean(1),axis=0),axis=1)
    for _ in range(2): V[1:-1]=V[1:-1]*.5+(V[:-2]+V[2:])*.25
    # Tras alisar, se vuelve a apoyar sobre el paño.
    for i in range(n+1):
        d=V[i].mean(0)-c;d/=np.linalg.norm(d)
        for k in (0,1):
            q,m=sobre(bvh,V[i,k]+d*.35,-d,.5)
            if q is not None:V[i,k]=q+m*alza
    V=V.reshape(-1,3);nv=np.repeat(V.reshape(n+1,2,3).mean(1)-c,2,0);nv/=np.linalg.norm(nv,axis=1,keepdims=True)
    # Canto: la cinta tiene grosor
    U=np.concatenate([V,V-nv*.006]);m=len(V)
    for i in range(n):
        a=2*i;G+=[[a,a+1,a+3,a+2],[a+m,a,a+2,a+2+m],[a+1,a+1+m,a+3+m,a+3]]
    pon(nombre,U,G,WT(U) if peso is None else peso,slot,pieza,dens)
    return V
banda((.105,1.50,.0),(-.165,1.00,.0),.054,.007,'correaje','equipo','bandolera1',36)
banda((-.105,1.50,.0),(.165,1.00,.0),.054,.0115,'correaje','equipo','bandolera2')
# Placa del correaje
p,nn=sobre(bvh,[0,1.275,.5],[0,0,-1],.6);V,G=torno([(0,.0,.0,0),(0,.024,.030,0)],10);V=np.c_[V[:,0],V[:,2],np.repeat([.014,.008],10)]+p+[0,0,.004];pon('placa',V,G,h1('pecho'),'laton','equipo',.5)
# Mochila, manta enrollada y tirantes
V,G=caja((0,1.285,-.205),(.345,.315,.115),.022,.97);pon('mochila',V,G,h1('pecho'),'mochila','equipo',.75,zona=11)
V,G=caja((0,1.315,-.268),(.335,.21,.018),.007);V[:,2]-=.0;pon('solapaMochila',V,G,h1('pecho'),'mochila','equipo',.5,zona=11)
V,G=tubo([(-.205,1.500,-.195),(-.195,1.500,-.195),(-.10,1.503,-.197),(0,1.504,-.197),(.10,1.503,-.197),(.195,1.500,-.195),(.205,1.500,-.195)],[.035,.056,.060,.059,.060,.056,.035],11);pon('manta',V,G,h1('pecho'),'manta','equipo',.6,zona=12)
for k in (-.105,.105):
    V,G=torno([(-.013,.064,.064,0),(.013,.064,.064,0)],12);V=np.c_[V[:,1]+k,V[:,0]+1.503,V[:,2]-.197];pon('correaManta',V,G,h1('pecho'),'correaje','equipo',.3)
    V,G=caja((k,1.27,-.281),(.024,.30,.006),0);pon('correaMochila',V,G,h1('pecho'),'correaje','equipo',.3)
for s,lado in (('I',1),('D',-1)):
    cam=[]
    for a in np.linspace(-.75,2.65,18):
        o=np.array([lado*.125,1.35,-.02]);d=np.array([0,math.cos(a),math.sin(a)]);q,m=sobre(bvh,o+d*.45,-d,.45);cam.append((q+m*.011) if q is not None else o+d*.12)
    cam=np.array([(lado*.12,1.455,-.15)]+cam+[(lado*.13,1.16,-.155)]);cam[1:-1]=cam[1:-1]*.6+(cam[:-2]+cam[2:])*.2
    V=np.concatenate([cam+[k*.017,0,0] for k in(-1,1)]);n=len(cam);G=[[i,i+1,i+1+n,i+n] for i in range(n-1)];pon('tirante'+s,V,G,h1('pecho')*.8+h1('clav'+s)*.2,'correaje','equipo',.4)
# Cartuchera a la derecha, bayoneta y morral a la izquierda
V,G=caja((-.165,.965,-.085),(.055,.135,.195),.012,1,.25);pon('cartuchera',V,G,h1('pelvis'),'bota','equipo',.55,zona=13)
V,G=tubo([(.175,1.02,-.045),(.20,.83,-.085),(.222,.60,-.125)],[.017,.014,.007],6);pon('vaina',V,G,h1('pelvis')*.75+h1('musloI')*.25,'bota','equipo',.3)
V,G=caja((.185,.93,-.105),(.055,.22,.25),.02,1,-.3);pon('morral',V,G,h1('pelvis')*.85+h1('musloI')*.15,'lona','britanico',.45)
V,G=tubo([(.222,1.03,-.13),(.262,1.03,-.13)],[.082,.082],14);pon('cantimplora',V,G,h1('pelvis'),'madera','britanico',.4)
banda((-.072,1.51,.0),(.215,.96,-.05),.028,.013,'lona','britanico','correaMorral')
# ---------------------------------------------------------------- Tocados
HC=.051
def ch(an,n,slot,pieza,nombre,tapa=False,dens=.7,zona=0,**k): V,G=torno([(a[0],a[1],a[2],a[3] if len(a)>3 else HC) for a in an],n,tapa,**k);pon(nombre,V,G,h1('cabeza'),slot,pieza,dens,zona=zona)
def visera(yy,r,rz,largo,cae,slot,pieza,ang=1.25,n=11):
    V=[];
    for t,(e,dy) in enumerate(((0,0),(.6,-cae*.45),(1,-cae),(1,-cae-.003),(0,-.004))):
        for a in np.linspace(-ang,ang,n):
            k=math.cos(a/ang*math.pi/2)**.6*largo*e;V.append([math.sin(a)*(r+k*.25),yy+dy*math.cos(a/ang*1.2),HC+math.cos(a)*rz+k])
    pon('visera',V,[[j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i] for j in range(4) for i in range(n-1)],h1('cabeza'),slot,pieza,.4)
def chapa(yy,alto,ancho,zz,slot,pieza,forma,incl=0):
    V=[[0,0,0]]+[[math.sin(a)*ancho*forma(a),math.cos(a)*alto*forma(a),0] for a in np.linspace(0,2*math.pi,14,endpoint=False)];V=np.array(V);V[:,2]=-((V[:,0]/.09)**2)*.045+.005;V[0,2]+=.004;V[:,2]+=V[:,1]*incl
    pon('chapa',V+[0,yy,zz],[[0,(i+1)%14+1,i+1] for i in range(14)],h1('cabeza'),slot,pieza,.6)
def pluma(x0,yy,zz,alto,r,pieza,slot='plumero',curva=0): V,G=tubo([(x0,yy,zz),(x0,yy+alto*.25,zz),(x0,yy+alto*.65,zz+curva*.5),(x0,yy+alto,zz+curva)],[r*.55,r,r*.95,r*.25],7);pon('pluma',V,G,h1('cabeza'),slot,pieza,.35,zona=14)
def barbuquejo(pieza,slot='bota'):
    cam=[]
    for a in np.linspace(-2.1,2.1,15):
        o=np.array([0,1.60,.055]);d=np.array([math.sin(a),-math.cos(a),0.]);q,m=sobre(bvhC,o+d*.3,-d,.3);cam.append(q+m*.003 if q is not None else o+d*.09)
    cam=np.array(cam);cam[1:-1]=cam[1:-1]*.5+(cam[:-2]+cam[2:])*.25;n=len(cam);V=np.concatenate([cam+[0,0,-.007],cam+[0,0,.007]]);pon('barbuquejo',V,[[i,i+1,i+1+n,i+n] for i in range(n-1)],h1('cabeza'),slot,pieza,.3)
yb=1.678
# Chacó británico de chimenea
ch([(yb-.012,.086,.109),(yb+.02,.0865,.1095),(yb+.17,.084,.106),(yb+.185,.0835,.1055)],18,'tocado','chaco','chacoB',True,.8,15);ch([(yb-.012,.0875,.1105),(yb+.012,.088,.111)],18,'bota','chaco','cinta',dens=.3);visera(yb-.006,.086,.108,.052,.020,'bota','chaco')
chapa(yb+.098,.060,.046,HC+.108,'laton','chaco',lambda a:.86+.14*math.cos(4*a));pluma(0,yb+.165,HC+.103,.155,.019,'chaco')
barbuquejo('chaco')
# Chacó francés de 1810, más ancho arriba, con cordón y carrilleras
ch([(yb-.012,.086,.109),(yb+.02,.088,.111),(yb+.165,.103,.126),(yb+.178,.104,.127),(yb+.180,.097,.119),(yb+.172,.06,.075)],18,'tocado','frances','chacoF',True,.8,15);ch([(yb+.150,.1035,.1265),(yb+.180,.1055,.1285)],18,'bota','frances','galonF',dens=.3);ch([(yb-.012,.0875,.1105),(yb+.012,.0885,.1115)],18,'bota','frances','cintaF',dens=.3);visera(yb-.006,.086,.108,.050,.022,'bota','frances')
chapa(yb+.080,.066,.056,HC+.116,'laton','frances',lambda a:1/(abs(math.sin(a))+abs(math.cos(a))),.10);V,G=caja((0,yb+.200,HC+.122),(.044,.044,.036),.016);pon('pompon',V,G,h1('cabeza'),'plumero','frances',.4,zona=14)
for l in (1,-1):
    cam=[(l*.104,yb+.135,HC),(l*.098,yb+.10,HC+.055),(l*.062,yb+.062,HC+.095),(0,yb+.045,HC+.118)] ;V,G=tubo(cam,.0045,5);pon('cordon',V,G,h1('cabeza'),'solapa','frances',.2)
barbuquejo('frances','laton')
# Sombrero de copa (guerrilla y paisanos)
V,G=torno([(yb+.0,.086,.109,HC),(yb+.004,.125,.150,HC),(yb+.018,.165,.190,HC),(yb+.022,.166,.191,HC),(yb+.010,.125,.150,HC),(yb+.012,.087,.110,HC),(yb+.04,.086,.108,HC),(yb+.12,.080,.099,HC),(yb+.135,.070,.086,HC)],18,True);pon('sombrero',V,G,h1('cabeza'),'tocado','sombrero',.7,zona=15);ch([(yb+.012,.0885,.1115),(yb+.042,.088,.110)],18,'plumero','sombrero','cintaS',dens=.3)
# Colbac de pelo
ch([(yb-.012,.092,.115),(yb+.05,.106,.131),(yb+.15,.118,.142),(yb+.21,.112,.132),(yb+.245,.086,.10),(yb+.255,.045,.05)],16,'tocado','colbac','colbac',True,.7,16);pluma(.112,yb+.10,HC,.26,.018,'colbac');chapa(yb+.075,.055,.050,HC+.136,'laton','colbac',lambda a:.8+.2*math.cos(a));barbuquejo('colbac','laton')
# Casco de dragón
ch([(yb-.012,.088,.111),(yb+.05,.089,.112),(yb+.10,.074,.095),(yb+.128,.045,.058),(yb+.137,.012,.018)],16,'laton','casco','casco',True,.6);ch([(yb-.012,.090,.113),(yb+.035,.092,.115)],16,'tocado','casco','banda',dens=.4);visera(yb-.006,.086,.108,.045,.018,'bota','casco')
V,G=[],[]
cr=[(HC+.105,yb+.065,.02),(HC+.085,yb+.125,.045),(HC+.03,yb+.175,.05),(HC-.04,yb+.165,.05),(HC-.10,yb+.10,.045)]
for zz,yy,a in cr:
    for k in(-1,1):V+=[[k*.012,yy-a*.6,zz],[k*.006,yy+a*.35,zz]]
for i in range(4):a=4*i;G+=[[a,a+1,a+5,a+4],[a+2,a+6,a+7,a+3],[a+1,a+3,a+7,a+5]]
pon('cimera',V,G,h1('cabeza'),'laton','casco',.4)
V,G=tubo([(0,yb+.17,HC+.03),(0,yb+.18,HC-.06),(0,yb+.10,HC-.145),(0,yb-.05,HC-.165),(0,yb-.20,HC-.165),(0,yb-.29,HC-.16)],[.022,.030,.034,.036,.028,.008],7);pon('crinera',V,G,h1('cabeza'),'bota','casco',.4,zona=16)
# Bicornio, de través en los franceses y de punta en los británicos: aquí, de punta
V=[];n=18
for yy,k in ((yb-.004,0),(yb+.05,.35),(yb+.115,.8),(yb+.15,1)):
    for a in np.linspace(0,2*math.pi,n,endpoint=False):
        ex=abs(math.cos(a))**2.2;V.append([math.sin(a)*(.090-.055*k+.012*math.sin(k*3.14)),yy+(ex*.0-(.075*k)*ex),HC+math.cos(a)*(.115+ex*(.115-.07*k))])
G=[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(3) for i in range(n)]+[list(range(3*n,4*n))];pon('bicornio',V,G,h1('cabeza'),'tocado','bicornio',.7,zona=15)
V,G=tubo([(-.07,yb+.03,HC+.02),(-.066,yb+.085,HC+.02),(-.045,yb+.13,HC+.02)],[.007,.007,.005],5);pon('presilla',V,G,h1('cabeza'),'laton','bicornio',.3)
# Gorra escocesa con plumas
ch([(yb-.012,.0875,.1105),(yb+.030,.090,.113)],18,'solapa','gorra','dado',dens=.6,zona=17);ch([(yb+.03,.094,.117),(yb+.08,.122,.146),(yb+.16,.128,.150),(yb+.215,.105,.123),(yb+.24,.05,.06)],16,'tocado','gorra','gorra',True,.7,16);pluma(.115,yb+.04,HC+.03,.24,.016,'gorra')
# ---------------------------------------------------------------- Sable
V,G=tubo([(0,-.06,0),(0,.06,0)],[.013,.013],6);pon('puño_sable',V,G,h1('arma'),'bota','sable',.3)
V,G=tubo([(0,.065,-.035),(0,.068,.0),(0,.05,.045),(0,.0,.055),(0,-.06,.02)],[.006,.007,.006,.005,.005],5);pon('guarda',V,G,h1('arma'),'laton','sable',.3)
V=[];m=9
for i in range(m):
    t=i/(m-1);c=np.array([0,.07+.80*t,-.10*t*t*1.3]);a=.017*(1-t**6*.9);V+=[c+[0,0,a],c+[.0035,0,-a*.4],c+[0,0,-a],c+[-.0035,0,-a*.4]]
G=[[4*i+k,4*i+(k+1)%4,4*i+4+(k+1)%4,4*i+4+k] for i in range(m-1) for k in range(4)];pon('hoja',V,G,h1('arma'),'acero','sable',.4)
# ---------------------------------------------------------------- Mosquete (OpenGameArt, CC0). Eje del cañón = +Y del hueso «arma»; origen en la garganta de la culata
n0=len(partes)
bpy.ops.wm.open_mainfile(filepath='/tmp/fig/src/mosquete.blend')
dg=bpy.context.evaluated_depsgraph_get();E=1.50/4.75;MQ=[]
for o in bpy.data.objects:
    if o.type not in('MESH','CURVE'):continue
    e=o.evaluated_get(dg);m=e.to_mesh();V=np.array([(o.matrix_world@p.co)[:] for p in m.vertices]);G=[list(p.vertices) for p in m.polygons];mats=[x.name if x else '' for x in m.materials]or['']
    MQ.append((o.name,V,G,[mats[min(p.material_index,len(mats)-1)] for p in m.polygons]));e.to_mesh_clear()
bpy.ops.wm.read_factory_settings(use_empty=True)
# En el original: X lateral, Y a lo largo (culata en −Y o +Y), Z arriba. Se lleva a: Y hacia la boca, −Z hacia el gatillo.
cul=[q for q in MQ if q[0]=='Mosquete'][0][1];hacia=1 if np.ptp(cul[cul[:,1]>cul[:,1].max()-.3][:,2])<np.ptp(cul[cul[:,1]<cul[:,1].min()+.3][:,2]) else -1
gat=[q for q in MQ if q[0]=='Guarbamontes'][0][1].mean(0)
for nom,V,G,mt in MQ:
    r=dict(Mosquete=.62,Cube=.12,Martillo=.09,Guarbamontes=.22,AroAtras=.12,AroFrente=.12,Placa=.10).get(nom,.25);X=(V-[0,gat[1]-hacia*.32,0])*E;X=np.c_[X[:,0]*hacia,X[:,1]*hacia,X[:,2]]
    for mat in set(mt):
        f=[q for q,k in zip(G,mt) if k==mat];a,b=compacta(X,f);a,b,_=alinear(a,b,np.ones((len(a),1)),None,ratio=r);pon('mosq_'+nom,a,b,h1('arma'),'madera' if mat=='Madera' else 'laton' if nom in('Cube','Guarbamontes') else 'acero','mosquete',.55,zona=18)
mq=np.concatenate([p['v'] for p in partes[n0:]]);print('mosquete',mq.min(0).round(3),mq.max(0).round(3));boca=mq[:,1].max();zc=mq[mq[:,1]>boca-.03][:,2].mean()
V=[];m=7
for i in range(m):
    t=i/(m-1);r=.0125*(1-t**4*.92)
    for k in range(3):a=2*math.pi*k/3;V.append([.022+math.sin(a)*r,boca-.01+.43*t,zc+math.cos(a)*r])
G=[[3*i+k,3*i+(k+1)%3,3*i+3+(k+1)%3,3*i+3+k] for i in range(m-1) for k in range(3)];pon('bayoneta',V,G,h1('arma'),'acero','mosquete',.4)
V,G=tubo([(0,boca-.09,zc),(0,boca-.005,zc)],.0135,8);pon('cubo',V,G,h1('arma'),'acero','mosquete',.3)
np.savez('/tmp/fig/partes.npz',p=np.array(partes,dtype=object),J=J,agarre=agarre,HU=HU,cab=np.array(CAB,dtype=object))
print(len(partes),'partes',sum(len(tris(p['f'])) for p in partes),'triángulos');print({p['n']:len(tris(p['f'])) for p in partes})
