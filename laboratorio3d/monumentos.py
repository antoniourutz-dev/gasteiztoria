"""Modelos dibujados por perfiles locales en Blender. X este, Z sur, H sobre 510 m.
Ejecutar con blender -b --factory-startup --python monumentos.py -- destino.glb
"""
import bpy, math, sys
from math import cos,sin,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
stone='d0b38b'; ash='b19b7c'; light='ead8b4'; dark='50463f';tile='ae5037';copper='527570';slate='454953';sand='dabe93';gold='c69344'
def frame(x,z,rot=0):
 global X,Z,C,S
 X,Z,C,S=x,z,cos(rot),sin(rot)
def face(col,*pts):
 start=len(verts)
 for x,z,h in pts:verts.append((X+C*x-S*z,-Z-S*x-C*z,h))
 faces.append(tuple(range(start,len(verts))));colors.append(col)
def walls(lo,hi,col,top=None):
 for i in range(len(lo)):
  face(col,lo[i-1],lo[i],hi[i],hi[i-1])
 if top:face(top,*hi)
def rect(x,z,w,d,h):
 return [(x+u*w*.5,z+v*d*.5,h)for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))]
def box(x,z,a,b,w,d,col):
 walls(rect(x,z,w,d,a),rect(x,z,w,d,b),col,col)
def roof(x,z,a,b,w,d,col=tile,hip=.1):
 u=rect(x,z,w+.45,d+.45,a);v=rect(x,z,max(.08,w-hip*d),.08,b)
 walls(u,v,col,col)
def drum(x,z,a,b,r,t,n=8,col=stone,ang=pi/8):
 def ring(h,w):return [(x+w*cos(2*pi*i/n+ang),z+w*sin(2*pi*i/n+ang),h)for i in range(n)]
 walls(ring(a,r),ring(b,max(.02,t)),col,col)
def profile(x,z,n,pairs,col):
 for (a,r),(b,t) in zip(pairs,pairs[1:]):drum(x,z,a,b,r,t,n,col)
def opening(x,z,h,w,H,axis=0,col=dark,point=False):
 # Silueta de arco, sobre una cara fija.
 u,v=cos(axis),sin(axis)
 def pt(l,y):return(x+l*u,z+l*v,h+y)
 r=w*.5
 outline=[pt(-r,0),pt(r,0)]
 for i in range(7):
  a=pi*i/6;outline.append(pt(cos(a)*r,H-r+sin(a)*r*(1.55 if point else 1)))
 face(col,*outline)
def gallery(x,z,base,length,count,height,depth,side=1,col=stone):
 # Arcadas abiertas con dovelas y columnas corpóreas.
 unit=length/count;r=unit*.40
 for i in range(count+1):
  a=x-length*.5+unit*i
  box(a,z,base-1,base+height-r,.2*unit,depth,col)
  box(a,z,base+height-r-.25,base+height-r+.12,.29*unit,depth+.2,light)
  if i==count:continue
  t=a+unit*.5
  def arc(k,d):return (t+cos(pi*k/6)*r,z+d,base+height-r+sin(pi*k/6)*r)
  for j in range(6):
   for k in (-depth/2,depth/2):
    a0=arc(j,k);a1=arc(j+1,k)
    face(col,a0,a1,(a1[0],z+k,base+height+.18),(a0[0],z+k,base+height+.18))
   face(ash,arc(j,-depth/2),arc(j+1,-depth/2),arc(j+1,depth/2),arc(j,depth/2))
 box(x,z,base+height+.17,base+height+.55,length+.4,depth+.25,light)
def nave(w,d,b,e,h,n,cap=True):
 box(0,0,b-3,e,w,d,stone)
 roof(0,0,e,h,w,d,tile,.65 if cap else .1)
 for side in (-1,1):
  for i in range(n+1):
   x=(i/n-.5)*(w-1.6);z=side*(d/2+.24)
   box(x,z,b-1,e-.45,.85,1.15,ash)
   if i<n:opening(x+(w-1.6)/n*.5,z-side*.18,e-7,1.6,5.6,0,dark,True)
  box(0,side*(d/2+.15),e-.55,e-.25,w,.55,light)
def bells(x,z,b,r,hh,n=8):
 drum(x,z,b,b+hh,r,r,n,stone,pi/n)
 drum(x,z,b-.55,b+.1,r+.45,r+.45,n,light,pi/n)
 drum(x,z,b+hh-.18,b+hh+.4,r+.38,r+.38,n,light,pi/n)
 for i in range(n):
  a=i*2*pi/n;u=cos(a);v=sin(a);m=r*cos(pi/n)+.05
  opening(x+u*m,z+v*m,b+.62,1.75,hh-1.55,a+pi/2)
  drum(x+r*cos(a+pi/n),z+r*sin(a+pi/n),b,b+hh,.24,.24,5,light)
def cross(x,z,h):
 box(x,z,h,h+2.25,.17,.17,slate);box(x,z,h+1.35,h+1.55,1.35,.2,slate)
def tower(x,z,b,e,w):
 box(x,z,b-4,e,w,w,ash)
 for u in (-1,1):
  for v in (-1,1):box(x+u*(w/2-.2),z+v*(w/2-.2),b-3,e,.65,.65,stone)
  for h in range(b+8,e-2,7):
   opening(x,z+u*(w*.5+.04),h,.72,2.4)
   opening(x+u*(w*.5+.04),z,h,.72,2.4,pi/2)
 box(x,z,e-.6,e,w+.7,w+.7,light)
def santa():
 frame(11,-493,-.31)
 nave(49,12,25,50,55.4,7,False)
 for side in (-1,1):
  box(-2,side*9,23,43,43,7,ash);roof(-2,side*9,43,47,43,7)
  for i in range(6):
   x=-20+i*6.4
   box(x,side*12.7,24,44,1.3,1.5,stone)
   for k in (-.4,.4):face(light,(x+k,side*12.8,43),(x+k,side*6,49),(x+k,side*6,47),(x+k,side*12.8,41))
 drum(23,0,22,48,10,10,10,stone);drum(23,0,48,54,10.2,0,10,tile)
 for i in (-1,0,1):
  x=24+8*cos(.91*i);z=8*sin(.91*i)
  drum(x,z,21,41,4.6,4.6,8,ash);drum(x,z,41,45,4.8,0,8,tile)
 frame(24,-497,pi/2-.31);nave(47,12,26,49,55,6)
 frame(-17,-492,-.29);nave(16,18,26,41,46,3)
 frame(36,-467,-.25);nave(20,12,26,40,44,3)
 frame(-13,-477,-.29);tower(0,0,27,56,9.3)
 bells(0,0,56,4.85,9)
 profile(0,0,8,[(65.4,5.3),(67,4.2),(70,3),(72,1.8),(73,2.4),(75,1.7),(83,.12)],slate)
 cross(0,0,83)
def pedro():
 frame(-183,-223,-.13);nave(36,12,12,32,37.4,5)
 for s in (-1,1):
  box(-3,s*10,8,25,31,9,ash);roof(-3,s*10,25,28.5,31,9)
  drum(12,s*9,9,27,5,5,8,stone);drum(12,s*9,27,31,5.4,0,8,tile)
 drum(15,0,7,31,7,7);drum(15,0,31,37,7.3,0,8,tile)
 frame(-181,-219,pi/2-.13);nave(41,10,11,30,36.3,6)
 frame(-169,-211,-.13);tower(0,0,12,39,7.1);bells(0,0,39,4,8)
 profile(0,0,8,[(47.5,4.6),(49,3.8),(52,2.3),(53,2.4),(55,1.4),(56,1.9),(58,1.2),(66,.08)],slate)
 for x in (-2.8,2.8):
  for z in (-2.8,2.8):drum(x,z,47,51,.45,0,6,light)
 cross(0,0,66)
def miguel():
 frame(-18,-124,.12);nave(42,13,22,40,45.5,6)
 for z in (-11,11):
  box(0,z,18,34,41,10,ash);roof(0,z,34,38,41,10)
  for k in range(7):opening(k*6-18,z+5.1*(1 if z>0 else -1),26,1.9,6,point=True)
 drum(18,0,18,39,6.8,6.8);drum(18,0,39,44,7,0,8,tile)
 box(0,20,13,23,40,9,stone)
 gallery(-1,22.7,23,36,6,7,1.6);roof(-1,20,30.5,33.5,37,7)
 for i in range(11):box(-1,24+i*.52,13,23-i*.62,28-i*.55,1.15,light)
 frame(-42,-128,.12);tower(0,0,21,43,8.5);bells(0,0,43,5,8,4)
 bells(0,0,51.4,3.8,5.4)
 profile(0,0,8,[(57.2,4.5),(58,4.2),(61,2.6),(62,1.65),(64,1.8),(65,1.1),(73,.08)],slate)
 cross(0,0,73)
def vicente():
 for j in (-1,0,1):
  frame(94+j*5.7,-156+j*9.3,-.55);nave(42-abs(j)*3,10.6,30,50-j,55.5-j,6)
 frame(99,-144,-.55);gallery(0,7,29,30,5,7.2,1.5)
 roof(0,5,36.8,40.5,31,6)
 frame(80,-134,-.55);tower(0,0,31,57,7.5)
 for h,r,H in [(57,4.15,6),(63.4,4,6.5),(70.3,3.6,4.2)]:bells(0,0,h,r,H)
 for i in range(8):
  a=i*pi/4;drum(3.55*cos(a),3.55*sin(a),74.5,77.7,.58,0,6,stone)
 profile(0,0,8,[(74.9,4.15),(77,3),(84,.12)],slate);cross(0,0,84)
def front(w,z,lower,n,rows,gap,side=1):
 for j in range(rows):
  y=lower+j*gap
  for i in range(n):
   x=(i+.5-n/2)*w/n
   box(x,z,y,y+gap*.58,1.26,.11,dark)
   box(x,z+side*.06,y-.15,y,1.65,.32,light)
   if not j:box(x,z+side*.3,y+.1,y+.69,1.55,.12,slate)
def palacio():
 for j in range(4):
  a=-.14+j*pi/2
  frame(-1-12*sin(a),-254+12*cos(a),a)
  box(0,0,31,47.5,31,9,stone)
  roof(0,0,47.5,51.4,31,9,tile,.85)
  front(28,4.55,38,7,2,4.5)
  gallery(0,-5,35,18,5,4.8,1.1)
 frame(-1,-254,-.14)
 for x in (-12,12):
  box(x,12,30,49.5,8,8,ash);roof(x,12,49.5,52.5,8,8,tile,.99)
  for u in (-1.6,1.6):opening(x+u,16.14,41,1.8,4,0,dark,True)
 opening(0,16.68,34.3,4.1,5.7)
 box(0,16.66,39.6,40.5,6.1,1.4,light)
def arquillos():
 frame(35,-86,.124)
 box(0,-2.4,13,31.7,56,10,sand)
 box(0,3.8,11,19.5,56,5.5,ash)
 gallery(0,5.6,19.5,56,15,5,1.55)
 box(0,4,24.9,32,56,5,sand)
 for i in range(15):opening((i-7)*56/15,6.65,14,1.82,3.9)
 front(55,6.55,25.55,15,2,3.18);roof(0,0,32,36,56,14)
 frame(-12,-88,.12)
 box(0,-.7,15,23.8,37,8,ash);gallery(0,4,21.5,37,10,5.6,1.4)
 roof(0,0,27.7,30,37,10)
 for i in range(10):opening((i-4.5)*3.7,3.41,16.1,1.6,3)
def plaza():
 # Los cuatro frentes miran al mismo patio. El lado norte contiene el reloj municipal.
 for j in range(4):
  a=.12+j*pi/2
  frame(18+40*sin(a),-18-40*cos(a),a)
  box(0,-2,8,26.8,78,11,sand)
  gallery(0,6.35,13.85,66,19,4.6,1.38)
  box(0,4.65,18.86,26.8,68,4.65,'e6c19a')
  box(0,3.5,26.4,26.94,68,7.65,light)
  roof(0,0,26.94,30.2,80,14,tile,.92)
  front(66,7.05,19.4,19,2,3.6)
  front(75,-7.57,15.2,19,3,4,-1)
  if j==0:
   box(0,7.5,18.65,19.28,18,2,light)
   box(0,7.1,26.8,28.2,21,1.4,light)
   face(stone,(-11,7.8,28.2),(11,7.8,28.2),(0,7.8,31.4))
   for i in range(16):
    a0=i*pi/8;a1=a0+pi/8
    face(dark,(0,7.95,29.3),(cos(a0),7.95,29.3+sin(a0)),(cos(a1),7.95,29.3+sin(a1)))
   box(0,8.06,29.3,30,.1,.05,light)
   box(.23,8.08,29.25,29.35,.48,.05,light)
   for x in (-8,-4,4,8):box(x,7.24,19.3,26.95,.58,.68,light)
   for x in (-6,0,6):drum(x,7,28,33,.08,.08,4,slate)
 frame(18,-18,.12);box(0,0,11.8,14.4,66,66,'cabca4')
def blanca():
 frame(-56,-27,.15)
 for i in range(5):drum(0,0,12,14.9+i*.42,7.4-i*.64,7.4-i*.64,12,'b8ab92')
 box(0,0,16.55,19.3,5.6,5.6,ash)
 box(0,0,19.3,19.8,6.2,6.2,light)
 drum(0,0,19.8,25.8,3.3,2.1,4,stone,pi/4)
 box(0,0,25.8,26.4,3.6,3.6,light)
 for i in range(12):
  a=i*pi/6;x=3.3*cos(a);z=3.3*sin(a)
  drum(x,z,16.45,18.8+i%3*.31,.58,.31,5,copper)
  drum(x,z,18.8+i%3*.31,19.34+i%3*.31,.3,.2,6,copper)
 drum(0,0,26.4,29.3,1,.41,7,copper)
 drum(0,0,29.3,30,.4,.29,7,copper)
 for i in (-1,1):face(copper,(0,0,27.3),(i*2.35,.1,30.35),(i*.54,.5,29.1))
def estacion():
 frame(1,533,.15)
 box(0,0,14,29,79,14,stone)
 roof(0,0,29,32.4,79,14,tile,.6)
 for z in (-7.16,7.16):front(77,z,18.1,23,2,5,-1 if z<0 else 1)
 box(0,0,14,34.1,17,15,'e8c999');roof(0,0,34.1,39,17,15,tile,.94)
 for s in (-1,1):
  for x in (-5,0,5):opening(x,7.61*s,17.4,3,8)
  for i in range(-2,3):opening(i*2.9,s*7.62,27,1.47,4.4)
  box(s*35,0,16,30.7,9,15,ash);roof(s*35,0,30.7,33.2,9,15,tile,.5)
  for x in (-2.4,0,2.4):opening(s*35+x,-7.62,20,1.5,6.8)
 box(0,11,21.9,22.26,88,7,slate)
 for i in range(15):box((i-7)*6,13,15,22,.24,.24,slate)
for make in (santa,pedro,miguel,vicente,palacio,arquillos,plaza,blanca,estacion):
 verts=[];faces=[];colors=[];make()
 me=bpy.data.meshes.new(make.__name__)
 me.from_pydata(verts,[],faces);me.update()
 attr=me.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
 for p,name in zip(me.polygons,colors):
  rgb=[int(name[i:i+2],16)/255 for i in (0,2,4)]
  for i in p.loop_indices:attr.data[i].color_srgb=(*rgb,1)
 ob=bpy.data.objects.new(make.__name__,me);bpy.context.collection.objects.link(ob)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1],export_format='GLB',export_normals=False,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_materials='NONE')
