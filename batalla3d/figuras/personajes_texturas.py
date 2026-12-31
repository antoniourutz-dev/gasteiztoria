# Segunda parte: despliega la ropa de un personaje, pinta sus texturas y las de su cara, y guarda la malla en dos niveles.
# Uso: personajes_texturas.py <id> <carpeta>. Lee <id>-m.npz de personajes.py.
import sys,math,bpy,numpy as np
AQUI=__file__.rsplit('/',1)[0] or '.';sys.path[:0]=[AQUI]
import rostros as R,pintura as pin
from pintura import ruido,fbm,cresta,sm
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from PIL import Image
ID,DE=sys.argv[1:3];L=2048
D=np.load(f'{DE}/{ID}-m.npz',allow_pickle=True);PT=list(D['partes']);CB=list(D['cab']);J=D['J'].item();HU=D['HU'].item();hue=lambda k,e='head':J[HU[k][e]];K=R.CARAS[ID]
src=open(AQUI+'/personajes.py').read();i=src.index("AZUL=");exec(src[i:src.index("O=ROPA[ID]")]);O=ROPA[ID]
hx=lambda s:np.array([int(s[i:i+2],16)/255 for i in(1,3,5)]);lin=lambda c:np.where(np.asarray(c)<.04045,np.asarray(c)/12.92,((np.asarray(c)+.055)/1.055)**2.4);srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
abanico=lambda f:[t for q in f for t in([(0,1,2)] if len(q)==3 else [(0,i,i+1) for i in range(1,len(q)-1)])]
def tri(f):return [[q[a],q[b],q[c]] for q in f for a,b,c in([(0,1,2)] if len(q)==3 else [(0,i,i+1) for i in range(1,len(q)-1)])]
def normales(V,G):
    N=np.zeros_like(V);a=np.cross(V[G[:,1]]-V[G[:,0]],V[G[:,2]]-V[G[:,0]])
    for i in range(3):np.add.at(N,G[:,i],a)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def raster(UV,G,datos,lado,cual):
    """Reparte valores de vértice (o de esquina) por los puntos de la textura."""
    W,H=lado;out=np.zeros((H,W,datos.shape[-1]),'f');quien=np.full((H,W),-1,np.int32);P=UV*[W,-H]+[0,H]
    for t in range(len(P)):
        A,B,C=P[t];x0,y0=np.maximum(np.floor(np.minimum(np.minimum(A,B),C)-2).astype(int),0);x1=min(int(max(A[0],B[0],C[0])+3),W);y1=min(int(max(A[1],B[1],C[1])+3),H);d=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1])
        if abs(d)<1e-9 or x1<=x0 or y1<=y0:continue
        Y,X=np.mgrid[y0:y1,x0:x1]+.5;a=((B[1]-C[1])*(X-C[0])+(C[0]-B[0])*(Y-C[1]))/d;b=((C[1]-A[1])*(X-C[0])+(A[0]-C[0])*(Y-C[1]))/d;c=1-a-b
        la=[np.linalg.norm(B-C),np.linalg.norm(C-A),np.linalg.norm(A-B)];e=[1.6*l/abs(d) for l in la];z=quien[y0:y1,x0:x1];k=((a>=0)&(b>=0)&(c>=0))|((a>=-e[0])&(b>=-e[1])&(c>=-e[2])&(z<0))
        if not k.any():continue
        w=np.clip(np.stack([a[k],b[k],c[k]],1),0,1);w/=w.sum(1,keepdims=True);out[y0:y1,x0:x1][k]=w.astype('f')@(datos[G[t]] if datos.ndim==2 else datos[t]);z[k]=t
    return out,quien
def derrama(im,M,n=6):
    a=im.copy();w=M.astype('f')
    for _ in range(n):
        A=0;S=0
        for i,j in((0,1),(1,0),(0,-1),(-1,0)):A=A+np.roll(a*w[...,None],(i,j),(0,1));S=S+np.roll(w,(i,j),(0,1))
        f=(w<=0)&(S>0);a[f]=(A/np.maximum(S,1e-9)[...,None])[f];w[f]=1
    a[w<=0]=a[M].mean(0) if M.any() else .5;return a
def guarda(a,n,lado=None,cal=88):
    i=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
    if lado:i=i.resize(lado,Image.LANCZOS)
    i.save(f'{DE}/{ID}-{n}.png')
# ---------------------------------------------------------------- Despliegue de la ropa
bpy.ops.wm.read_factory_settings(use_empty=True)
V=np.concatenate([p['v'] for p in PT]);ini=np.cumsum([0]+[len(p['v']) for p in PT]);G=[];ids=[]
for k,p in enumerate(PT):t=tri(p['f']);G+=[[i+ini[k] for i in q] for q in t];ids+=[k]*len(t)
G=np.array(G);ids=np.array(ids);E=np.concatenate([(p['v']-p['v'].mean(0))*p['dens']+p['v'].mean(0)+[0,0,k*0] for k,p in enumerate(PT)])
m=bpy.data.meshes.new('m');m.from_pydata(E.tolist(),[],G.tolist());ob=bpy.data.objects.new('m',m);bpy.context.scene.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob;ob.select_set(True)
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(72),island_margin=.0018,area_weight=.3,correct_aspect=False,scale_to_bounds=False);bpy.ops.object.mode_set(mode='OBJECT')
uv=np.zeros(len(m.loops)*2,'f');m.uv_layers.active.data.foreach_get('uv',uv);uv=np.clip(uv.reshape(-1,3,2),0,1);N=normales(V,G)
def alisa(a,G,veces=3):
    # Entre capas pegadas la oclusión sale a manchas: se reparte con los vecinos y nunca llega a negro.
    e=np.concatenate([G[:,[0,1]],G[:,[1,2]],G[:,[2,0]]]);n=np.bincount(e.ravel(),minlength=len(a))+1.
    for _ in range(veces):s=np.bincount(e[:,0],a[e[:,1]],len(a))+np.bincount(e[:,1],a[e[:,0]],len(a));a=(a+s)/n
    return .30+.70*a
def oclusion(V,N,bv,n=26,lej=.30):
    g=np.random.default_rng(3);dr=g.normal(size=(n,3));dr/=np.linalg.norm(dr,axis=1,keepdims=True);o=np.zeros(len(V))
    for i,(p,q) in enumerate(zip(V,N)):
        s=t=0
        for d in dr:
            c=d@q
            if c<0:d=-d;c=-c
            t+=c;s+=0 if bv.ray_cast(Vector(p+q*.009),Vector(d),lej)[0] is not None else c
        o[i]=s/t
    return o
pone=np.array([p.get('suelta',0) in(0,18) for p in PT])[ids];cv=np.concatenate([c['v'] for c in CB]);ci=np.cumsum([0]+[len(c['v']) for c in CB]);cg=np.concatenate([np.array(tri(c['f']))+ci[k] for k,c in enumerate(CB) if c['mat']<2])
bv=BVHTree.FromPolygons(np.concatenate([V,cv]).tolist(),np.concatenate([G[pone],cg+len(V)]).tolist());AO=alisa(oclusion(V,N,bv),G)
# Piel de las manos: coordenadas de la foto original en cada esquina
esq=np.zeros((len(G),3,2),'f')
for k,p in enumerate(PT):
    if 'uvp' in p:esq[ids==k]=np.array(tri(p['uvp']))
im,qu=raster(uv,G,np.c_[V,N],(L,L),None);im2,_=raster(uv,G,esq,(L,L),None);M=qu>=0;p=im[M][:,:3].astype('d');n=im[M][:,3:].astype('d');n/=np.linalg.norm(n,axis=1,keepdims=True);pid=ids[qu[M]];z=np.array([q['zona'] for q in PT])[pid];print('cubierto',M.mean())
# ---------------------------------------------------------------- Relieve
DD=dict(J=np.array(J,dtype=object),HU=np.array(HU,dtype=object),cab=(np.array([[0,0,0],[1,0,0],[0,1,0.]]),[[0,1,2]]))
n2,lum,br,uso,_,_=pin.pinta(p,n,z,pid,PT,DD);x,y,w=p.T;ax=np.abs(x)
def extra(q,z):
    h=np.zeros(len(q));x,y,w=q.T
    k=z==30;an=np.arctan2(np.abs(x[k])-.18,w[k]);h[k]=.0035*np.exp(-((y[k]-.12)/.05)**2)*cresta(ruido(np.c_[y[k]*46+np.sin(an),np.cos(an)*1.5,np.sin(an)*1.5]))+.0012*fbm(q[k]*[30,18,30])
    k=z==34;an=np.arctan2(x[k],w[k]);h[k]=.0035*cresta(ruido(np.c_[y[k]*95+np.sin(an*2.)*.9,np.cos(an)*2.1,np.sin(an)*2.1]))
    k=z==35;an=np.arctan2(x[k],w[k]);h[k]=.0042*cresta(ruido(np.c_[y[k]*70+np.sin(an*3)*.6,np.cos(an)*1.7,np.sin(an)*1.7]))
    k=z==41;h[k]=.0016*fbm(q[k]*[22,30,22])+.0004*ruido(q[k]*420);k=np.isin(z,(31,32,33));h[k]=.0009*fbm(q[k]*30)
    k=np.isin(z,(38,39));h[k]=.0010*np.sin((q[k]@[1,.4,1.3])*2600);k=z==43;h[k]=.0008*np.sin(np.arctan2(y[k]-y[k].mean(),(x[k]+w[k])-(x[k]+w[k]).mean())*18);k=z==36;h[k]=.0008*np.sin(q[k]@[900,900,0]);return h
k=z>=30
if k.any():
    q=p[k];zz=z[k];e=.0012;h=extra(q,zz);g=np.stack([extra(q+np.eye(3)[i]*e,zz)-h for i in range(3)],1)/e;nk=n[k];g-=nk*(g*nk).sum(1,keepdims=True);r=nk-g*np.clip(.9/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-6),0,1.1);n2[k]=r/np.linalg.norm(r,axis=1,keepdims=True);lum[k]=.86+.30*np.clip(h/.0035,0,1)
# ---------------------------------------------------------------- Color
col=np.stack([lin(hx(q['col'])) for q in PT])[pid];metal=np.array([q.get('metal',0) for q in PT])[pid].astype(float);brillo=np.array([q.get('brillo',-1) for q in PT])[pid];brillo=np.where(brillo<0,np.where(z==3,.28,.10),brillo);lana=np.array([q.get('lana',0) for q in PT])[pid].astype(float)
def tinta(mk,c,me=None,b=None):
    mk=np.clip(np.asarray(mk,float),0,1);global col,metal,brillo
    col=col*(1-mk[:,None])+lin(hx(c))*mk[:,None]
    if me is not None:metal=metal*(1-mk)+me*mk
    if b is not None:brillo=brillo*(1-mk)+b*mk
def hojas(u,v,an,paso=.024):
    """Bordado de hojas a los dos lados de un tallo: u a lo largo, v desde el eje, an ancho total."""
    s=0
    for l in(1,-1):
        t=u/paso+(0 if l>0 else .5);f=(t-np.floor(t)-.5)*paso;c=v*l-an*.24;a=.62;U=f*np.cos(a)+c*np.sin(a);W_=-f*np.sin(a)+c*np.cos(a);s=np.maximum(s,sm(1.15,.85,(U/(paso*.52))**2+(W_/(an*.17))**2)*(1-.55*sm(.0011,.0004,np.abs(W_))))
    return np.maximum(s,sm(.0017,.0009,np.abs(v)))
def tira(u,v,a,b,c,denso=1):
    """Orla bordada entre v=a y v=b."""
    m_=(a+b)/2;an=abs(b-a);return tinta(np.maximum(hojas(u,v-m_,an*.78),np.maximum(sm(.0016,.0008,np.abs(v-a-.0012*np.sign(b-a))),sm(.0016,.0008,np.abs(v-b+.0012*np.sign(b-a))))),c,.8,.5)
gal=O.get('bordado');fr=w>.015
# Escote: chaleco y camisa bajo las solapas
if O['abierta']:
    vw=np.interp(y,[1.145,1.20,1.47],[0,.012,.066]);k=(z==4)&fr&(ax<vw+.004)&(y>1.14);tinta(k,O['chaleco'],0,.08);lum[k]=.95+.12*(fbm(p[k]*30)-.5)
    if O['abierta']==2:kk=k&(y>1.30)&(ax<.045);tinta(kk,O['camisa'],0,.08)
    f_=(y-1.02)/.046;tinta(k&(np.hypot(x,(f_-np.round(f_))*.046)<.0062)&(y<1.32),'#a8905c' if ID!='zarate' else '#3a2c1c',.4,.4)
k=(z==4)&fr&(ax<.0016)&(y<1.15 if O['abierta'] else y<2);lum[k]*=.6
pl=.050+.062*sm(1.08,1.38,y)-.02*sm(1.42,1.47,y)
if O.get('solapa'):
    k=(z==4)&fr&(ax<pl);tinta(k,O['solapa'],0,.08);k=(z==4)&fr&(np.abs(ax-pl)<.0035);tinta(k,gal,.8,.5)
if gal:
    if O.get('hojas'):
        k=(z==4)&fr
        a=np.where(k,1,0);sub=col.copy(),metal.copy(),brillo.copy();tira(y,ax,.004,.046,gal);col=np.where(k[:,None],col,sub[0]);metal=np.where(k,metal,sub[1]);brillo=np.where(k,brillo,sub[2])
    elif not O.get('solapa') and ID!='morillo':
        k=(z==4)&fr;sub=col.copy(),metal.copy(),brillo.copy();tira(y,ax,.003,.026,gal);col=np.where(k[:,None],col,sub[0]);metal=np.where(k,metal,sub[1]);brillo=np.where(k,brillo,sub[2])
    # Cuello
    def solo(k,f):
        global col,metal,brillo
        s=col.copy(),metal.copy(),brillo.copy();f();col=np.where(k[:,None],col,s[0]);metal=np.where(k,metal,s[1]);brillo=np.where(k,brillo,s[2])
    an=np.arctan2(x,w);yc=y+.010*np.cos(an);solo(z==33,lambda:tira(an*.082,yc,1.488,1.531,gal))
    # Puños
    d_=hue('wrist.L')-hue('lowerarm01.L');Lb=np.linalg.norm(d_);d_=d_/Lb;a_=np.stack([ax,y,w],1)-hue('lowerarm01.L');s_=a_@d_;r_=a_-s_[:,None]*d_;u1=np.cross(d_,[0,0,1]);u1/=np.linalg.norm(u1);u2=np.cross(d_,u1);an=np.arctan2(r_@u2,r_@u1);solo(z==7,lambda:tira(an*.046,s_,Lb-.100,Lb-.055,gal))
    if O.get('bordes'):
        k=z==9;an=np.arctan2(ax,w+.01);solo(k,lambda:tira(y,(math.pi-.03-an)*.17,.004,.040,gal))
if O['corte']=='casaca':
    k=(z==9);an=np.arctan2(ax,w+.01);b=k&((math.pi-.03-an)*.17>.052)&((math.pi-.03-an)*.17<.056);tinta(b,O['vueltas'],0,.1)
for i,q in enumerate(PT):
    if q.get('borla'):k=(pid==i)&(y<q['v'][:,1].min()+.055);tinta(k,q['borla'],.75,.45);lum[k]*=.75+.5*(np.sin(x[k]*2600+w[k]*2100)*.5+.5)
k=np.isin(z,(38,39));lum[k]*=.72+.45*(np.sin((p[k]@[1,.4,1.3])*2600)*.5+.5);k=z==42;lum[k]*=.8+.35*(np.sin((x[k]+w[k])*1900)*.5+.5);k=z==14;lum[k]*=.8+.4*fbm(p[k]*[90,160,90])
if ID=='cadogan':
    k=(z==17)
# Paño gastado, polvo del camino y barro en los bajos
lum*=1+lana*(.20*(fbm(p*9)-.45)+.13*(fbm(p*55)-.45));col=col*np.clip(lum,.25,1.5)[:,None]
sk=lin(np.asarray(Image.open(R.A+'piel/'+K['piel']+'.png').convert('RGB'),'f')/255);uvm=im2[M];k=z==3;X=np.clip((uvm[k,0]*2047).astype(int),0,2047);Y=np.clip(((1-uvm[k,1])*2047).astype(int),0,2047);col[k]=sk[Y,X]*np.array(K['tono'])*np.array([.84,.78,.72])*.92
pol=np.clip(sm(.50,.06,y)*.55+.30*sm(.95,.55,y)*np.isin(z,(9,5)),0,1)*(.25+1.1*fbm(p*17))*np.where(z==3,0,np.where(np.isin(z,(30,0)),.35,1));pol=np.clip(pol,0,.62);col=col*(1-pol[:,None])+lin(hx('#8a7455'))*pol[:,None];brillo=brillo*(1-pol*.8)
if ID=='zarate':
    k=z!=3;b=.30*np.clip(fbm(p*6)-.35,0,1)[k];col[k]=col[k]*(1-b[:,None])+lin(hx('#7a6a50'))*b[:,None]
def lienzo(a,f):A=np.full((L,L,a.shape[1]),f,'f');A[M]=a;return derrama(A,M)
guarda(lienzo(srgb(np.clip(col,0,1)),.4),'c');guarda(lienzo(n2*.5+.5,.5),'n');guarda(lienzo(np.stack([brillo,metal,lana],1),.1),'r',(L//2,L//2))
# ---------------------------------------------------------------- Cara: foto de la piel, patillas, barba y ojos
U0,V0,U1,V1=D['U'];CW,CH=1024,1408;fw=int(CW*.72)
s0=sk[int((1-V1)*2048):int((1-V0)*2048),int(U0*2048):int(U1*2048)];s1=np.stack([np.asarray(Image.fromarray(s0[...,i]).resize((fw,CH),Image.LANCZOS)) for i in range(3)],2)
c0=CB[0];Vc=c0['v'];Gc=np.array(tri(c0['f']));uc=np.array(tri(c0['uv']),'f');Nc=normales(Vc,Gc)
im,qu=raster(uc,Gc,np.c_[Vc,Nc],(CW,CH),None);Mc=qu>=0;pc=im[...,:3].astype('d');nc=im[...,3:].astype('d');nc/=np.maximum(np.linalg.norm(nc,axis=2,keepdims=True),1e-9)
A=np.zeros((CH,CW,3),'f');A[:,:fw]=np.clip(s1,0,1);gris=A@np.array([.3,.55,.15],'f')
A=A*np.array(K['tono'],'f')*np.array([.84,.78,.72],'f')
P=pc.reshape(-1,3);X_,Y_,Z_=P.T;aX=np.abs(X_)
ojoY=np.mean([c['v'][:,1].mean() for c in CB if c['mat']==1]);dy=ojoY-1.640;yy=Y_-dy
# Patilla: delante de la oreja, hasta media mejilla, con el pelo a trazos
hebra=np.clip(.45+1.1*(fbm(P*[420,60,420],2)-.35),0,1);la=.030*max(0,K['patilla']-.6)*sm(1.62,1.585,yy)
pt=sm(.030,.038,Z_)*sm(.0745,.0715,aX)*sm(.066+la,.054+la,Z_+.010*np.sin(yy*160))*sm(1.640-.075*K['patilla'],1.652-.075*K['patilla'],yy)*sm(1.70,1.68,yy)*sm(.050,.058,aX);pt=(pt*hebra*.92).reshape(CH,CW)
cp=np.array(K['cpelo'])*(1-K['cana']*.5)+np.array([.38,.36,.33])*K['cana']*.5
barba=(sm(1.612,1.590,yy)*sm(1.49,1.52,yy)*sm(.030,.070,Z_)*(1-np.exp(-(X_/.024)**4-((yy-1.5735)/.0095)**2))).reshape(CH,CW)*({'cadogan':.12,'jose':.42,'morillo':.62,'zarate':.75,'alava':.5}.get(ID,.30))*(.75+.5*np.random.default_rng(2).random((CH,CW)))
A=A*(1-barba[...,None]*np.array([.42,.36,.30]));rojo=(np.exp(-((aX-.040)/.018)**2-((yy-1.603)/.018)**2)*(Z_>.08)+.9*np.exp(-(X_/.013)**2-((yy-1.610)/.013)**2)*(Z_>.12)).reshape(CH,CW)*{'picton':.42,'cadogan':.30,'zarate':.35,'jourdan':.30}.get(ID,.18);A=A*(1-rojo[...,None]*np.array([.0,.40,.38]))
A=A*(1-pt[...,None])+cp*pt[...,None]
# Relieve de poros y arrugas, sacado de la propia foto
def difumina(a,r):
    k=np.exp(-.5*(np.arange(-int(3*r),int(3*r)+1)/r)**2);k/=k.sum()
    for e in(0,1):a=np.apply_along_axis(lambda f:np.convolve(np.pad(f,len(k)//2,'edge'),k,'valid'),e,a)
    return a
g8=difumina(gris,1.)-difumina(gris,9.);h=g8*.010+pt*.0010*hebra.reshape(CH,CW)
du=np.gradient(pc,axis=1);dv=np.gradient(pc,axis=0);hu_=np.gradient(h,axis=1);hv=np.gradient(h,axis=0);dU=(du**2).sum(2);dV=(dv**2).sum(2);gr=du*(hu_/np.maximum(dU,1e-9))[...,None]+dv*(hv/np.maximum(dV,1e-9))[...,None];lg=np.linalg.norm(gr,axis=2,keepdims=True);gr*=np.minimum(1,.55/np.maximum(lg,1e-6));gr[(dU>1e-5)|(dV>1e-5)]=0
nn=nc-gr;nn/=np.maximum(np.linalg.norm(nn,axis=2,keepdims=True),1e-9)
B_=derrama(np.clip(A,0,1),Mc,8);NN=derrama(nn*.5+.5,Mc,8)
im_=Image.open(R.A+'eyes/materials/'+K['iris']+'_eye.png').convert('RGB');W_=int(CW*.26);H_=int(CH*.26*(745/.72)/1403);ojo=lin(np.asarray(im_.resize((W_,H_),Image.LANCZOS),'f')/255);y0=CH-int(.02*CH)-H_;B_[y0:y0+H_,int(CW*.73):int(CW*.73)+W_]=(ojo*.55+.45*(ojo@np.array([.3,.55,.15]))[...,None])*.72
guarda(srgb(np.clip(B_,0,1)),'cara');guarda(NN,'caran')
# ---------------------------------------------------------------- Mallas: nivel cercano y nivel medio
import json
def nivel(nom,ratio):
    VV=[];II=[];base=0
    def une(V,G,uv,w,ao,mat,flag,cola):
        nonlocal base
        N=normales(V,G);k=np.c_[G.ravel(),np.round(uv.reshape(-1,2)*65535)].astype(np.int64);_,pr,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();s=G.ravel()[pr];VV.append(np.c_[V[s],N[s],uv.reshape(-1,2)[pr],w[s],ao[s],np.full(len(s),mat),np.full(len(s),flag)]);II.append(inv.reshape(-1,3)+base);base+=len(s)
    def baja(V,G,uv,w,ao,r):
        if r>=1 or len(G)<60:return V,G,uv,w,ao
        me=bpy.data.meshes.new('q');me.from_pydata(V.tolist(),[],G.tolist());l=me.uv_layers.new();l.data.foreach_set('uv',uv.astype('f').ravel());o=bpy.data.objects.new('q',me);bpy.context.scene.collection.objects.link(o);x=np.c_[w,ao]
        for j in range(x.shape[1]):me.attributes.new(f'w{j}','FLOAT','POINT').data.foreach_set('value',x[:,j].astype('f'))
        dm=o.modifiers.new('r','DECIMATE');dm.ratio=r;e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());h=e.to_mesh();h.calc_loop_triangles();v=np.array([c.co[:] for c in h.vertices]);Lp=np.array([t.loops[:] for t in h.loop_triangles]).ravel();vi=np.zeros(len(h.loops),'i');h.loops.foreach_get('vertex_index',vi);u=np.zeros(len(h.loops)*2,'f');h.uv_layers[0].data.foreach_get('uv',u);X=np.zeros((len(v),x.shape[1]))
        for j in range(x.shape[1]):t=np.zeros(len(v),'f');h.attributes[f'w{j}'].data.foreach_get('value',t);X[:,j]=t
        e.to_mesh_clear();bpy.data.objects.remove(o);return v,vi[Lp].reshape(-1,3),u.reshape(-1,2)[Lp].reshape(-1,3,2),X[:,:20],X[:,20]
    for k,q in enumerate(PT):
        if ratio<1 and q['n'] in('fleco','boton') and k%2:continue
        une(*baja(q['v'],G[ids==k]-ini[k],uv[ids==k],q['w'],AO[ini[k]:ini[k+1]],ratio),5,q.get('suelta',0),0)
    for k,c in enumerate(CB):
        t=np.array(tri(c['f']));u=np.array(tri(c['uv']),'f');nv=normales(c['v'],t);ao=oclusion(c['v'],nv,bv,14) if c['mat']<3 else np.ones(len(c['v']))*.8
        ao={0:lambda a:.25+.75*alisa(a,t),1:lambda a:a*0+.82,2:lambda a:.55+.45*a}.get(c['mat'],lambda a:a)(ao)
        une(*baja(c['v'],t,u,c['w'],ao,ratio if c['mat']!=1 else 1),c['mat'],0,0)
    v=np.concatenate(VV);i=np.concatenate(II);print(nom,len(v),'vértices',len(i),'triángulos');return v,i
a,ai=nivel('n0',1);b,bi=nivel('n1',.28);np.savez(f'{DE}/{ID}-g.npz',n0_v=a.astype('f'),n0_i=ai,n1_v=b.astype('f'),n1_i=bi)
