# Láminas de trigo y de hierba: el trigo se modela espiga a espiga; la hierba es «grass_medium_01» de Poly Haven (CC0).
import bpy,math,numpy as np,sys
from mathutils import Vector
from PIL import Image
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;rng=np.random.default_rng(5)
def mat(n,c,tr=.35):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=.6;b.inputs['Specular IOR Level'].default_value=.2;return m
paja=[mat('p%d'%i,c) for i,c in enumerate([(.62,.47,.19),(.55,.43,.17),(.50,.44,.17),(.40,.40,.14)])];grano=[mat('g%d'%i,c) for i,c in enumerate([(.70,.50,.20),(.62,.44,.17),(.56,.43,.17)])];barba=mat('b',(.78,.62,.30))
def malla(V,F,m,col):
    e=bpy.data.meshes.new('x');e.from_pydata([tuple(v) for v in V],[],F);o=bpy.data.objects.new('x',e);col.objects.link(o);e.shade_smooth();e.materials.append(m);return o
def tubo(P,r,n=5):
    V=[];F=[]
    for i,p in enumerate(P):
        t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]);t/=np.linalg.norm(t);a=np.cross(t,[0,1,0.01]);a/=np.linalg.norm(a);b=np.cross(a,t)
        for q in range(n):V.append(p+(a*math.cos(q/n*6.283)+b*math.sin(q/n*6.283))*r[i])
    for i in range(len(P)-1):
        for q in range(n):F.append((i*n+q,i*n+(q+1)%n,(i+1)*n+(q+1)%n,(i+1)*n+q))
    return V,F
cols=[]
def trigo(sem,n):
    global rng;rng=np.random.default_rng(sem);col=bpy.data.collections.new('t%d'%sem);S.collection.children.link(col)
    for k in range(n):
        x=(k+.5)/n*.80-.40+rng.normal()*.012;y=rng.uniform(-.14,.14);H=rng.uniform(.68,.90);cx=np.clip(rng.normal()*.045,-.07,.07);cy=rng.normal()*.05;m=paja[rng.integers(4)]
        t=np.linspace(0,1,9);P=np.stack([x+cx*t**2,y+cy*t**2,H*t],1);V,F=tubo(P,.0036-.0013*t);malla(V,F,m,col)
        for j in range(3):   # hojas
            h=H*rng.uniform(.15,.75);a=rng.uniform(0,6.28);L=rng.uniform(.14,.28);s=np.linspace(0,1,8);b=np.array([x+cx*(h/H)**2,y+cy*(h/H)**2,h]);d=np.array([math.cos(a),math.sin(a)]);R=[];w=.0062*np.sin(np.pi*np.clip(s*.92+.08,0,1))**.6
            for q,sq in enumerate(s):
                p=b+np.array([d[0]*L*sq*.75,d[1]*L*sq*.75,L*(sq*.8-1.35*sq*sq)]);e=np.array([-d[1],d[0],.3])*w[q];R+=[p-e,p+e]
            malla(R,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(7)],paja[rng.integers(4)],col)
        # espiga, algo inclinada por el peso
        b=P[-1];di=np.array([cx*1.6+rng.normal()*.12,cy*1.6+rng.normal()*.12,1.]);di/=np.linalg.norm(di);g=grano[rng.integers(3)];L=rng.uniform(.075,.10);u=np.cross(di,[0,1,0]);u/=np.linalg.norm(u);v=np.cross(di,u);gi=rng.uniform(0,3.14);u,v=u*math.cos(gi)+v*math.sin(gi),v*math.cos(gi)-u*math.sin(gi);VV=[];FF=[]
        for i in range(22):
            s=i/21;ce=b+di*L*s+u*(.0052 if i%2 else -.0052)*(1-.45*s)-np.array([0,0,.012*s*s]);e=u*(.5 if i%2 else -.5)+di;e/=np.linalg.norm(e);Q=np.linspace(-1,1,5);PP=np.array([ce+e*q*.0088 for q in Q]);A,B=tubo(PP,.0052*np.sqrt(np.clip(1-Q**2,.02,1)),5);o=len(VV);VV+=A;FF+=[tuple(z+o for z in f) for f in B]
        malla(VV,FF,g,col);VV=[];FF=[]
        for i in range(16):
            s=i/15;ce=b+di*L*s;e=di+u*(.28 if i%2 else -.28)+v*rng.normal()*.10;e/=np.linalg.norm(e);LL=rng.uniform(.05,.08);w=np.cross(e,[0,1,0]);w=w/np.linalg.norm(w)*.0007;o=len(VV);VV+=[ce-w,ce+w,ce+e*LL];FF.append((o,o+1,o+2))
        malla(VV,FF,barba,col)
    cols.append(col)
trigo(1,36);trigo(2,30)
antes=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath='/tmp/fig/src/gm/grass_medium_01_1k.gltf');nu=[o for o in bpy.data.objects if o not in antes and o.type=='MESH']
nu.sort(key=lambda o:-len(o.data.polygons));print([(o.name,[round(x,2) for x in o.dimensions]) for o in nu])
# alfa de la textura: el negro es vacío
im=[i for i in bpy.data.images if 'alpha' in i.name or 'diff' in i.name][0]
for m in bpy.data.materials:
    if m.name.startswith('grass'):
        nt=m.node_tree;b=nt.nodes['Principled BSDF'];t=next(n for n in nt.nodes if n.type=='TEX_IMAGE' and n.image==im);r=nt.nodes.new('ShaderNodeSeparateColor');mx=nt.nodes.new('ShaderNodeMath');mx.operation='GREATER_THAN';mx.inputs[1].default_value=.012
        for l in list(b.inputs['Alpha'].links):nt.links.remove(l)
        nt.links.new(t.outputs[0],r.inputs[0]);nt.links.new(r.outputs[1],mx.inputs[0]);nt.links.new(mx.outputs[0],b.inputs['Alpha'])
        for l in list(b.inputs['Normal'].links):nt.links.remove(l)
for o in nu:
    for c in list(o.users_collection):c.objects.unlink(o)
def hierba(sem,n,alto):
    r=np.random.default_rng(sem);col=bpy.data.collections.new('h%d'%sem);S.collection.children.link(col)
    for k in range(n):
        o=nu[r.integers(min(9,len(nu)))];q=bpy.data.objects.new('h',o.data);z=np.array([v.co[:] for v in o.data.vertices]);c=(z.min(0)+z.max(0))/2;D=z.max(0)-z.min(0);s=alto*r.uniform(.55,1.)/max(D[2],.02) if D[2]>D[0]*.35 else .8;s=min(s,3.);a=r.uniform(0,6.28);q.scale=(s,)*3;q.rotation_mode='XYZ';q.rotation_euler=(0,0,a);ca,sa=math.cos(a),math.sin(a);q.location=((k+.5)/n*.76-.38-(c[0]*ca-c[1]*sa)*s,r.uniform(-.1,.1)-(c[0]*sa+c[1]*ca)*s,-z.min(0)[2]*s);col.objects.link(q)
    cols.append(col)
hierba(3,9,.62);hierba(8,14,.38)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));cam.data.type='ORTHO';cam.data.ortho_scale=1.;S.collection.objects.link(cam);S.camera=cam;cam.location=(0,-5,.5);cam.rotation_euler=(math.pi/2,0,0)
S.world=bpy.data.worlds.new('w');S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);S.world.node_tree.nodes['Background'].inputs[1].default_value=.9
sun=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN'));sun.data.energy=1.1;sun.rotation_euler=(.7,.25,0);S.collection.objects.link(sun)
r=S.render;r.engine='CYCLES';S.cycles.samples=24;S.view_settings.view_transform='Standard';r.film_transparent=True;r.resolution_x=r.resolution_y=1024
try:r.image_settings.media_type='IMAGE'
except Exception:pass
r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA'
out=Image.new('RGBA',(2048,1024));L=512
A=np.zeros((512,2048,4),'f')
for i,c in enumerate(cols):
    for d in cols:d.hide_render=d!=c
    r.filepath='/tmp/fig/g%d.png'%i;bpy.ops.render.render(write_still=True);a=np.asarray(Image.open(r.filepath)).astype('f')/255;a[...,:3]*=a[...,3:];a=a.reshape(512,2,512,2,4).mean((1,3));A[:,i*512:(i+1)*512]=a
al=A[...,3];c=A[...,:3]/np.maximum(al,1e-4)[...,None];w=(al>.15).astype('f');c*=w[...,None]
for _ in range(24):
    f=w<=0;k=sum(np.roll(w,s,x) for s,x in((1,0),(-1,0),(1,1),(-1,1)));v=sum(np.roll(c,s,x) for s,x in((1,0),(-1,0),(1,1),(-1,1)));m=f&(k>0);c[m]=v[m]/k[m][:,None];w[m]=1
a8=lambda x:(np.clip(x,0,1)*255+.5).astype(np.uint8)
D='/home/user/gasteiztoria/batalla3d/datos/figuras/mieses';Image.fromarray(a8(c)).save(D+'.webp',quality=80,method=6);Image.fromarray(a8(al)).convert('RGB').save(D+'-t.webp',quality=90,method=6)
Image.fromarray(a8(c*al[...,None]+(1-al[...,None])*np.array([.25,.33,.4]))).save('/tmp/fig/a.jpg')
