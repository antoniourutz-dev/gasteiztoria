# Retrato de un personaje con sus propias texturas, para las fichas. Uso: retratos.py <id> <carpeta> <salida.png> [clip:cuadro] [giro] [lado] [cuerpo]
import sys,math,bpy,mathutils,numpy as np
AQUI=__file__.rsplit('/',1)[0] or '.';sys.path[:0]=[AQUI]
import rostros as R
ID,DE,SAL=sys.argv[1:4];CL=sys.argv[4] if len(sys.argv)>4 else 'suelto:0';GI=float(sys.argv[5]) if len(sys.argv)>5 else 32;LA=int(sys.argv[6]) if len(sys.argv)>6 else 640;CU=len(sys.argv)>7;import os;DE=os.path.abspath(DE)
D=np.load(f'{DE}/{ID}-g.npz');v=D['n0_v'];I=D['n0_i'];K=np.load('/tmp/fig/clips.npz');c,q=CL.split(':');M=K[c][int(q)%len(K[c])];X=np.einsum('vb,bij->vij',v[:,8:28],M);P=np.einsum('vij,vj->vi',X[:,:,:3],v[:,:3])+X[:,:,3];mat=v[I[:,0],29].astype(int);fl=v[I[:,0],30].astype(int);cp=np.array(R.CARAS[ID]['cpelo'])*(1-R.CARAS[ID]['cana']*.5)+np.array([.38,.36,.33])*R.CARAS[ID]['cana']*.5
sab=c in('guia','jinete','jinetePaso','jineteGalope');cat=c in('catalejo','senala');ver=(fl==0)|((fl==17)&sab)|((fl==18)&(not sab))|((fl==19)&cat)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def imagen(n,dato=False):
    i=bpy.data.images.load(f'{DE}/{n}.png');
    if dato:i.colorspace_settings.name='Non-Color'
    return i
def objeto(k,nombre):
    t=I[k];u,inv=np.unique(t,return_inverse=True);m=bpy.data.meshes.new(nombre);m.from_pydata([(a,-c_,b) for a,b,c_ in P[u].tolist()],[],inv.reshape(-1,3).tolist());l=m.uv_layers.new();l.data.foreach_set('uv',v[t.ravel(),6:8].astype('f').ravel());m.shade_smooth();o=bpy.data.objects.new(nombre,m);S.collection.objects.link(o);a=m.color_attributes.new('ao','FLOAT_COLOR','POINT');A=v[u,28];a.data.foreach_set('color',np.c_[A,A,A,A*0+1].astype('f').ravel());return o
def material(o,tex,nor=None,rm=None,tinte=None,alfa=None,rug=.5,sss=0):
    m=bpy.data.materials.new('m');m.use_nodes=True;n=m.node_tree;p=n.nodes['Principled BSDF'];N=n.nodes.new;t=N('ShaderNodeTexImage');t.image=imagen(tex,bool(tinte is not None));s=t.outputs[0]
    if tinte is not None:x=N('ShaderNodeVectorMath');x.operation='MULTIPLY';x.inputs[1].default_value=[float(a)*2.4 for a in tinte];n.links.new(s,x.inputs[0]);s=x.outputs[0]
    n.links.new(s,p.inputs['Base Color']);p.inputs['Roughness'].default_value=rug
    if alfa:a=N('ShaderNodeTexImage');a.image=imagen(alfa,True);n.links.new(a.outputs[0],p.inputs['Alpha'])
    if nor and c=='nada':pass
    if nor:
        # Relieve a partir del mapa en espacio del cuerpo: se pasa a una altura aproximada con la propia luz del color
        b=N('ShaderNodeBump');g=N('ShaderNodeTexImage');g.image=imagen(nor,True);bw=N('ShaderNodeRGBToBW');n.links.new(g.outputs[0],bw.inputs[0]);n.links.new(bw.outputs[0],b.inputs['Height']);b.inputs['Strength'].default_value=.0
    if rm:r=N('ShaderNodeTexImage');r.image=imagen(rm,True);sp=N('ShaderNodeSeparateColor');n.links.new(r.outputs[0],sp.inputs[0]);n.links.new(sp.outputs[1],p.inputs['Metallic']);mr=N('ShaderNodeMapRange');mr.inputs[3].default_value=.95;mr.inputs[4].default_value=.22;n.links.new(sp.outputs[0],mr.inputs[0]);n.links.new(mr.outputs[0],p.inputs['Roughness'])
    if sss:p.inputs['Subsurface Weight'].default_value=sss;p.inputs['Subsurface Radius'].default_value=(1,.35,.16);p.inputs['Subsurface Scale'].default_value=.006
    o.data.materials.append(m);return m,n,p
def normal_objeto(o,k,tex):
    """La normal del mapa está en reposo: se gira con el hueso y se escribe como normal de vértice en una malla fina."""
def con_normal(o,k,n,p,tex):
    # Giro por vértice (tres columnas) para llevar la normal del reposo a la postura
    t=I[k];u=np.unique(t);G=X[u][:,:,:3];N=n.nodes.new;im=N('ShaderNodeTexImage');im.image=imagen(tex,True);x=N('ShaderNodeVectorMath');x.operation='MULTIPLY_ADD';x.inputs[1].default_value=(2,2,2);x.inputs[2].default_value=(-1,-1,-1);n.links.new(im.outputs[0],x.inputs[0]);res=None
    for f,e in((0,1),(2,-1),(1,1)):
        a=o.data.attributes.new(f'g{f}','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',(G[:,f,:]*e).astype('f').ravel());at=N('ShaderNodeAttribute');at.attribute_name=f'g{f}';d=N('ShaderNodeVectorMath');d.operation='DOT_PRODUCT';n.links.new(at.outputs['Vector'],d.inputs[0]);n.links.new(x.outputs[0],d.inputs[1])
        if res is None:res=N('ShaderNodeCombineXYZ')
        n.links.new(d.outputs['Value'],res.inputs[{0:0,2:1,1:2}[f]])
    n.links.new(res.outputs[0],p.inputs['Normal'])
for k,f in((5,lambda o:material(o,ID+'-c',rm=ID+'-r')),(0,lambda o:material(o,ID+'-cara',rug=.46,sss=.18)),(1,lambda o:material(o,ID+'-cara',rug=.08)),(2,lambda o:material(o,'pelo',tinte=cp,alfa='pelo-t',rug=.42)),(3,lambda o:material(o,'pelo',tinte=cp*.8,alfa='pelo-t',rug=.6)),(4,lambda o:material(o,'pelo',tinte=(.02,.014,.01),alfa='pelo-t',rug=.6))):
    s=(mat==k)&ver;o=objeto(s,str(k));_,n,p=f(o)
    if k in(0,5):con_normal(o,s,n,p,ID+('-n' if k==5 else '-caran'))
S.world=bpy.data.worlds.new('w');S.world.use_nodes=True;wn=S.world.node_tree;wn.nodes['Background'].inputs[0].default_value=(.36,.44,.56,1);wn.nodes['Background'].inputs[1].default_value=.55
def luz(tipo,az,alt,en,col,tam=1.5,d=4):
    l=bpy.data.lights.new('l',tipo);l.energy=en;l.color=col
    if tipo=='AREA':l.size=tam
    o=bpy.data.objects.new('l',l);S.collection.objects.link(o);t=math.radians(az+GI);e=mathutils.Vector((math.sin(t)*math.cos(alt),-math.cos(t)*math.cos(alt),math.sin(alt)));o.location=mathutils.Vector((0,0,1.5))+e*d;o.rotation_euler=(-e).to_track_quat('-Z','Y').to_euler()
luz('AREA',48,.42,210,(1,.90,.76));luz('AREA',-150,.5,150,(1,.82,.62),1.2);luz('AREA',-70,.15,40,(.6,.75,1),2.5)
cab=P[(v[:,29]==0)].mean(0);cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));cam.data.lens=85;S.collection.objects.link(cam);S.camera=cam;t=math.radians(GI);e=mathutils.Vector((math.sin(t),-math.cos(t),-.02)).normalized();ob=mathutils.Vector((cab[0],-cab[2],cab[1]+(-.045 if not CU else -.62)));dist=1.78 if not CU else 5.4;cam.location=ob+e*dist;cam.rotation_euler=(-e).to_track_quat('-Z','Y').to_euler();cam.data.dof.use_dof=False
r=S.render;r.engine='CYCLES';S.cycles.samples=48;S.cycles.use_denoising=True;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.35;r.film_transparent=True;r.resolution_x=LA;r.resolution_y=int(LA*1.2);r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.filepath=os.path.abspath(SAL);bpy.ops.render.render(write_still=True)
