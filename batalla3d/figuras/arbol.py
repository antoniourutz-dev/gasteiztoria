# Árboles de Poly Haven (CC0) fotografiados desde seis ángulos: color, normal y luz ambiente.
import bpy,sys,math,numpy as np,os
from mathutils import Vector
m,sale,esc,lado=sys.argv[1],sys.argv[2],[float(v) for v in sys.argv[3].split(',')],int(sys.argv[4])
vistas=[(.04,0),(.04,1.57),(.04,3.14),(.04,4.71),(.6,.6),(1.25,.6)]
corte=float(sys.argv[5]) if len(sys.argv)>5 else 0
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=f'/tmp/fig/arb/{m}/1k/{m}_1k.gltf')
S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=14;S.cycles.use_denoising=False;S.cycles.max_bounces=0;S.cycles.transparent_max_bounces=32
S.render.film_transparent=True;S.view_settings.view_transform='Raw';S.render.resolution_x=S.render.resolution_y=lado;S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_mode='RGBA';S.render.threads_mode='FIXED';S.render.threads=2
os_=[o for o in S.objects if o.type=='MESH'];raiz=bpy.data.objects.new('r',None);S.collection.objects.link(raiz)
for o in os_:
    if o.parent is None:o.parent=raiz
raiz.scale=(esc[0],esc[0],esc[1]);bpy.context.view_layer.update()
P=np.array([o.matrix_world@Vector(c) for o in os_ for c in o.bound_box]);lo,hi=P.min(0),P.max(0);suelo=hi[2]*corte;alto=hi[2]-suelo;print(m,lo,hi)
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=1.1*alto;co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co
salida={}
for mt in bpy.data.materials:
    if not mt.node_tree:continue
    nt=mt.node_tree;b=next((n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if not b:continue
    e=nt.nodes.new('ShaderNodeEmission');ao=nt.nodes.new('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=alto*.3;ao.samples=4
    g=nt.nodes.new('ShaderNodeNewGeometry');vt=nt.nodes.new('ShaderNodeVectorTransform');vt.vector_type='NORMAL';vt.convert_from='WORLD';vt.convert_to='CAMERA';nt.links.new(g.outputs['Normal'],vt.inputs[0])
    ma=nt.nodes.new('ShaderNodeVectorMath');ma.operation='MULTIPLY_ADD';ma.inputs[1].default_value=(.5,.5,-.5);ma.inputs[2].default_value=(.5,.5,.5);nt.links.new(vt.outputs[0],ma.inputs[0])
    l=b.inputs['Base Color'].links;src=l[0].from_socket if l else None
    a=b.inputs['Alpha'].links;als=a[0].from_socket if a else None
    tr=nt.nodes.new('ShaderNodeBsdfTransparent');mx=nt.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=1
    if als:nt.links.new(als,mx.inputs[0])
    nt.links.new(tr.outputs[0],mx.inputs[1]);nt.links.new(e.outputs[0],mx.inputs[2]);out=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL');nt.links.new(mx.outputs[0],out.inputs[0])
    salida[mt.name]=(nt,e,src,ma.outputs[0],ao.outputs['Color'])
R=[]
for i,(el,az) in enumerate(vistas):
    c=Vector(((lo[0]+hi[0])*.5*(corte>0),(lo[1]+hi[1])*.5*(corte>0),suelo+alto*.5));d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)));co.location=c+d*alto*4;co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();cam.clip_end=alto*20
    v=[]
    for k in (2,3,4):
        for x in salida.values():
            if x[k] is not None:x[0].links.new(x[k],x[1].inputs[0])
        f=f'/tmp/fig/arb/{sale}_{i}_{k}.exr';S.render.filepath=f;bpy.ops.render.render(write_still=True)
        im=bpy.data.images.load(f);a=np.array(im.pixels[:],'f').reshape(lado,lado,4)[::-1];bpy.data.images.remove(im);v.append(a)
    R.append(np.stack(v))
np.save(f'/tmp/fig/arb/{sale}.npy',np.stack(R).astype('f2'));print('hecho',sale)
