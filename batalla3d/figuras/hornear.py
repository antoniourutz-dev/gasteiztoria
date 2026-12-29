# Despliega la figura, pinta sus texturas a partir de la posición de cada punto y prepara tres niveles de detalle.
import sys,math,numpy as np,bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from PIL import Image
OR,DE=sys.argv[1:3];LADO=int(sys.argv[3]) if len(sys.argv)>3 else 1024;SS=2
D=np.load(OR,allow_pickle=True);PT=list(D['p'])
tris=lambda f:[t for q in f for t in ([q] if len(q)==3 else [[q[0],q[i],q[i+1]] for i in range(1,len(q)-1)])]
def malla(pp,escala=True):
    V=[];G=[];ids=[];n=0
    for k,p in enumerate(pp):
        c=p['v'].mean(0);V.append((p['v']-c)*p['dens']+c if escala else p['v']);t=tris(p['f']);G+=[[i+n for i in q] for q in t];ids+=[k]*len(t);n+=len(p['v'])
    m=bpy.data.meshes.new('m');m.from_pydata(np.concatenate(V).tolist(),[],G);o=bpy.data.objects.new('m',m);bpy.context.scene.collection.objects.link(o);return o,np.array(ids),np.array(G)
bpy.ops.wm.read_factory_settings(use_empty=True)
o,ids,G=malla(PT);bpy.context.view_layer.objects.active=o;o.select_set(True)
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(70),island_margin=.0022,area_weight=.3,correct_aspect=False,scale_to_bounds=False);bpy.ops.object.mode_set(mode='OBJECT')
uv=np.zeros(len(o.data.loops)*2,'f');o.data.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,3,2);print('uv',uv.min(),uv.max(0).max(0))
e2=uv[:,1]-uv[:,0];e3=uv[:,2]-uv[:,0];print('ocupación',abs(e2[:,0]*e3[:,1]-e2[:,1]*e3[:,0]).sum()/2)
V=np.concatenate([p['v'] for p in PT]);ini=np.cumsum([0]+[len(p['v']) for p in PT])
# Normales suaves por parte
N=np.zeros_like(V);a=np.cross(V[G[:,1]]-V[G[:,0]],V[G[:,2]]-V[G[:,0]])
for i in range(3):np.add.at(N,G[:,i],a)
N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
# Oclusión ambiental por vértice, con el equipo habitual puesto
pone=[k for k,p in enumerate(PT) if p['pieza'] in D['ao_piezas'].tolist()] if 'ao_piezas' in D else [k for k,p in enumerate(PT) if p['pieza'] in (0,1,12)]
Go=np.concatenate([G[ids==k] for k in pone]);bv=BVHTree.FromPolygons(V.tolist(),Go.tolist());rng=np.random.default_rng(3);dirs=rng.normal(size=(28,3));dirs/=np.linalg.norm(dirs,axis=1,keepdims=True)
AO=np.zeros(len(V))
for i,(p,n) in enumerate(zip(V,N)):
    s=0;t=0
    for d in dirs:
        c=d@n
        if c<0:d=-d;c=-c
        t+=c
        if bv.ray_cast(Vector(p+n*.006),Vector(d),.35)[0] is None:s+=c
    AO[i]=s/t
print('ao',AO.min(),AO.mean())
# ---------------------------------------------------------------- Rasterizado
R=LADO*SS;pos=np.zeros((R,R,3),'f');nrm=np.zeros((R,R,3),'f');zo=np.zeros((R,R),np.uint8);tri=np.full((R,R),-1,np.int32)
zona=np.array([p['zona'] for p in PT],np.uint8)
UV=uv*[1,-1]*R+[0,R]
for t in range(len(G)):
    A,B,C=UV[t];x0,y0=np.floor(np.minimum(np.minimum(A,B),C)-1).astype(int);x1,y1=np.ceil(np.maximum(np.maximum(A,B),C)+1).astype(int);x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,R),min(y1,R)
    d=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1])
    if abs(d)<1e-9 or x1<=x0 or y1<=y0:continue
    Y,X=np.mgrid[y0:y1,x0:x1]+.5;a=((B[1]-C[1])*(X-C[0])+(C[0]-B[0])*(Y-C[1]))/d;b=((C[1]-A[1])*(X-C[0])+(A[0]-C[0])*(Y-C[1]))/d;c=1-a-b
    # Un punto de margen para que el filtrado no coja el fondo
    e=-.75/max(1,abs(d)**.5);dentro=(a>=0)&(b>=0)&(c>=0);k=(a>=e*2)&(b>=e*2)&(c>=e*2)&(dentro|(tri[y0:y1,x0:x1]<0))
    if not k.any():continue
    w=np.stack([a[k],b[k],c[k]],1).astype('f');q=(slice(y0,y1),slice(x0,x1));pos[q][k]=w@V[G[t]];nrm[q][k]=w@N[G[t]];zo[q][k]=zona[ids[t]];tri[q][k]=t
M=tri>=0;p=pos[M].astype('d');n=nrm[M].astype('d');n/=np.linalg.norm(n,axis=1,keepdims=True);z=zo[M];pid=ids[tri[M]];print('cubierto',M.mean())
import importlib.util
sp=importlib.util.spec_from_file_location('pintura',sys.argv[4] if len(sys.argv)>4 else 'pintura.py');pin=importlib.util.module_from_spec(sp);sp.loader.exec_module(pin)
n2,lum,brillo,uso,m1,m2=pin.pinta(p,n,z,pid,PT,D)
def saca(x,fondo,nombre):
    a=np.zeros((R,R,3),'f');a[M]=x;w=M[...,None].astype('f')
    a=a.reshape(LADO,SS,LADO,SS,3).sum((1,3));w=w.reshape(LADO,SS,LADO,SS,1).sum((1,3))
    # Derrame hacia fuera de cada isla
    for _ in range(10):
        f=w[...,0]<=0
        if not f.any():break
        A=sum(np.roll(a,(i,j),(0,1)) for i,j in((0,1),(1,0),(0,-1),(-1,0)));B=sum(np.roll(w,(i,j),(0,1)) for i,j in((0,1),(1,0),(0,-1),(-1,0)));a[f]=(A/np.maximum(B,1e-9))[f];w[f]=(B>0).astype('f')[f]
    a=np.where(w>0,a/np.maximum(w,1e-9),fondo);Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(DE+nombre+'.png')
saca(n2*.5+.5,.5,'_n');saca(np.stack([lum/2,brillo,uso],1),.5,'_d');saca(m1,0,'_m1');saca(m2,0,'_m2')
# ---------------------------------------------------------------- Niveles de detalle, conservando el despliegue
out={}
def nivel(nom,ratio):
    VV=[];II=[];base=0;dat=[]
    for k,pt in enumerate(PT):
        r=ratio(pt);
        if r<=0:continue
        f=G[ids==k]-ini[k];m=bpy.data.meshes.new('q');m.from_pydata(pt['v'].tolist(),[],f.tolist());l=m.uv_layers.new();l.data.foreach_set('uv',uv[ids==k].astype('f').ravel());q=bpy.data.objects.new('q',m);bpy.context.scene.collection.objects.link(q)
        ex=np.c_[pt['w'],AO[ini[k]:ini[k+1]]]
        for j in range(ex.shape[1]):m.attributes.new(f'w{j}','FLOAT','POINT').data.foreach_set('value',ex[:,j].astype('f'))
        if r<1:d=q.modifiers.new('r','DECIMATE');d.ratio=r
        e=q.evaluated_get(bpy.context.evaluated_depsgraph_get());h=e.to_mesh();h.calc_loop_triangles();v=np.array([c.co[:] for c in h.vertices]);L=np.array([t.loops[:] for t in h.loop_triangles]).ravel();vi=np.zeros(len(h.loops),'i');h.loops.foreach_get('vertex_index',vi);u=np.zeros(len(h.loops)*2,'f');h.uv_layers[0].data.foreach_get('uv',u);u=u.reshape(-1,2)
        x=np.zeros((len(v),ex.shape[1]),'f')
        for j in range(ex.shape[1]):t=np.zeros(len(v),'f');h.attributes[f'w{j}'].data.foreach_get('value',t);x[:,j]=t
        e.to_mesh_clear();bpy.data.objects.remove(q)
        T=vi[L].reshape(-1,3);nn=np.zeros_like(v);c=np.cross(v[T[:,1]]-v[T[:,0]],v[T[:,2]]-v[T[:,0]])
        for i in range(3):np.add.at(nn,T[:,i],c)
        nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-12)
        key=np.c_[vi[L],np.round(u[L]*65535)].astype(np.int64);_,pr,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();s=vi[L][pr]
        VV.append(np.c_[v[s],nn[s],u[L][pr]]);dat.append(np.c_[x[s],np.full(len(s),pt['slot']),np.full(len(s),pt['pieza'])]);II.append(inv.reshape(-1,3)+base);base+=len(s)
    v=np.concatenate(VV);d=np.concatenate(dat);i=np.concatenate(II);out[nom+'_v']=v.astype('f');out[nom+'_d']=d.astype('f');out[nom+'_i']=i.astype('i');print(nom,len(v),'vértices',len(i),'triángulos')
for i,r in enumerate(pin.NIVELES):nivel(f'n{i}',r)
np.savez(DE+'.npz',**out)
