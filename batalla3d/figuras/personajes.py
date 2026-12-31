# Personajes principales: cada uno con su cara, su ropa y sus texturas. Comparten huesos y movimientos con la tropa.
# Uso: personajes.py <id> <carpeta de salida>. Necesita la carpeta de trabajo de soldado.py.
import sys,json,math,bpy,numpy as np
AQUI=__file__.rsplit('/',1)[0] or '.';sys.path[:0]=[AQUI]
import rostros as R,cuerpo as C,pintura as pin
from PIL import Image
ID,DE=sys.argv[1:3]
AZUL='#26304c';ORO='#c39a4a';PLATA='#b9bbbd';BLANCO='#d9d5c8';NEGRO='#1b1a1b'
# Ropa de cada uno. Donde no hay descripción del día, es la habitual de su cargo en campaña.
ROPA={
 'wellington':dict(casaca='#4d5464',vueltas='#4d5464',corte='levita',abierta=1,chaleco='#d3cebf',corbata='#e2dfd6',pantalon='#b3aa94',botas='altas',gorro='punta',ngorro=NEGRO,galon=None,escarapela='#161517',boton=ORO,sable=1),
 'alava':dict(casaca=AZUL,vueltas='#8e2a28',corte='casaca',abierta=0,chaleco=BLANCO,corbata='#1a191b',pantalon='#c9c3b2',botas='altas',gorro='punta',ngorro=NEGRO,galon=ORO,escarapela='#a22c28',boton=ORO,bordado=ORO,fajin='#96262a',charreteras=ORO,sable=1,bordes=1),
 'jose':dict(casaca=AZUL,vueltas='#d6d1c4',corte='casaca',abierta=0,solapa='#d6d1c4',chaleco=BLANCO,corbata='#e2dfd6',pantalon='#d3cebf',botas='altas',gorro='traves',ngorro=NEGRO,galon=ORO,escarapela='#a22c28',boton=ORO,bordado=ORO,charreteras=ORO,banda='#8d2338',placa=1,sable=1,bordes=1),
 'jourdan':dict(casaca=AZUL,vueltas=AZUL,corte='casaca',abierta=0,chaleco=BLANCO,corbata='#1a191b',pantalon='#d3cebf',botas='altas',gorro='traves',ngorro=NEGRO,galon=ORO,plumas='#ddd9cc',escarapela='#a22c28',boton=ORO,bordado=ORO,hojas=1,charreteras=ORO,fajin='#d2c39a',banda='#a3282c',placa=1,sable=1,bordes=1),
 'morillo':dict(casaca=AZUL,vueltas='#9a2d29',corte='casaca',abierta=0,chaleco=BLANCO,corbata='#1a191b',pantalon='#5e6069',botas='bajas',gorro='punta',ngorro=NEGRO,galon=PLATA,escarapela='#a22c28',boton=PLATA,bordado=PLATA,fajin='#96262a',charreteras=PLATA,sable=1),
 'cadogan':dict(casaca='#8c2a26',vueltas='#c9ab7c',corte='casaca',abierta=0,solapa='#c9ab7c',chaleco=BLANCO,corbata='#1a191b',pantalon='#7f8084',botas='bajas',gorro='chaco',ngorro='#262a33',galon=PLATA,boton=PLATA,bordado=PLATA,fajin='#7c2029',charreteras=PLATA,sable=1),
 'picton':dict(casaca='#2c3345',vueltas='#2c3345',corte='levita',abierta=1,chaleco='#c9bfa6',corbata='#d9d6cc',pantalon='#74716a',botas='bajas',gorro='copa',ngorro='#1d1b1b',galon=None,boton=ORO),
 'zarate':dict(casaca='#4a3625',vueltas='#4a3625',corte='chaqueta',abierta=2,chaleco='#6a5636',camisa='#cfc6b2',corbata=None,pantalon='#3c332a',botas='polainas',gorro='ala',ngorro='#241d18',galon=None,boton='#6d5a3c',fajin='#6b2328')}
O=ROPA[ID];hx=lambda s:np.array([int(s[i:i+2],16)/255 for i in(1,3,5)]);lin=lambda c:np.where(np.asarray(c)<.04045,np.asarray(c)/12.92,((np.asarray(c)+.055)/1.055)**2.4);srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
# ---------------------------------------------------------------- Cuerpo y prendas comunes
jt=json.load(open(R.S+'default.mhskel'))['joints']
def carga_de(_):
    b,vt,g=C.carga([('caucasian-male-young',1),('male-young-averagemuscle-averageweight-idealproportions',.3)]);v=R.cuerpo_con(ID,b*10,jt)*.1;p=max(0,R.CARAS[ID]['peso'])
    if p>0:
        # Barriga y pecho de los corpulentos; brazos y piernas siguen a los huesos comunes.
        i,d=R._t('universal-male-old-averagemuscle-maxweight');W=C.pesos(len(v));y=v[:,1]-v[:,1].min();t=W[:,:3].sum(1);h=y/ (y.max());k=np.clip((h-.50)/.08,0,1)*np.clip((.83-h)/.05,0,1)*np.clip(1-np.abs(v[:,0])/.2+.4,0,1);w=np.where(W.sum(1)>0,t,1)*k;v[i]+=d*.1*p*1.5*w[i][:,None]
    return v,vt,g
f=open(AQUI+'/soldado.py').read().split('# ---------------------------------------------------------------- Mosquete')[0]
f=f.replace("from cuerpo import *","from cuerpo import *\nfrom cuerpo import carga as _c").replace("v,vt,g=carga([('caucasian-male-young',1),('male-young-averagemuscle-averageweight-idealproportions',.3)])","v,vt,g=carga_de(0)")
f=f.replace("sel,hol,6,1,.42)","sel,hol,6,1,.8)").replace("sel,relleno,3,1,.50)","sel,relleno,3,1,.9)")
sys.argv=['x'];exec(compile(f,'soldado.py','exec'))
R,C,O=sys.modules['rostros'],sys.modules['cuerpo'],ROPA[ID]
por={};[por.setdefault(p['n'],p) for p in partes];TODAS=partes;partes=[]
def deja(n,col,**k):
    for p in TODAS:
        if p['n']==n:partes.append({**p,'pieza':0,'col':col,**k})
def nueva(n,V,G,w,col,dens=1.,zona=0,**k):
    # Las telas abiertas miran siempre hacia fuera
    V=np.asarray(V,float);G=[list(map(int,q)) for q in G];c=dict(cuelloVuelto=(0,1.40,-.004),cuello=(0,1.40,0),corbata=(0,1.5,.005),cuelloCamisa=(0,1.45,0),chorrera=(0,1.4,-.2),solapa=(0,1.3,-.3),boton=(0,1.2,-.3),estrella=(0,1.2,-.3),fajin=(0,1.045,-.01),faldonL=(0,.9,-.01),bicornio=(0,1.60,.051),galonGorro=(0,1.60,.051),presilla=(0,1.70,.051),escarapela=(0,1.72,.051),charreteraPala=(0,1.2,0),bandaOrden=(0,1.25,0)).get(n)
    if c is not None:
        m=len(G) if n not in('solapa','bicornio','faldonL','charreteraPala') else (len(G)-0)//2;m=max(1,min(m,len(G)));sg=0
        for q in (G[-len(G)//3:] if n in('cuelloVuelto','cuelloCamisa') else G[:max(1,m*4//5)]):
            a=np.cross(V[q[1]]-V[q[0]],V[q[2]]-V[q[0]]);e=V[q].mean(0)-c;e[1]*=(.2 if n!='charreteraPala' else 1);sg+=a@e
        if sg<0:G=[q[::-1] for q in G]
    slot='casaca';pon(n,V,G,w,slot,0,dens,zona=zona);partes[-1].update(col=col,**k)
hueco=lambda n:hue(n)
CU=[q for q in F('body')];bvhV=BVHTree.FromPolygons(v.tolist(),CU)
def anillo(perfil,n=40,arco=None,cz=.006,bv=None):
    """Vueltas de tela alrededor del cuello: (altura, separación, caída por delante)."""
    V=[];G=[];t=np.linspace(0,2*math.pi,n,endpoint=False) if arco is None else np.linspace(*arco,n);yb0=np.array([a[0] for a in perfil])
    for a in perfil:
        fila=[]
        for k in t:
            d=np.array([math.sin(k),0,math.cos(k)]);y_=a[0]-(a[2] if len(a)>2 else 0)*math.cos(k);h=(bv or bvhV).ray_cast(Vector((0,min(max(y_,1.478),1.545),cz)),Vector(d),.3)[0];r=math.hypot(h[0],h[2]-cz) if h else .07;h2=bvh.ray_cast(Vector((0,y_,cz)),Vector(d),.3)[0];r2=math.hypot(h2[0],h2[2]-cz) if h2 else 0;r=max(r,min(r2,.112)-.011 if a[1]>.0075 else 0);fila.append((min(r,.108),y_,d))
        r=np.array([q[0] for q in fila])
        for _ in range(3):r=np.r_[r[0],r[:-1]]*.25+r*.5+np.r_[r[1:],r[-1]]*.25 if arco is not None else np.roll(r,1)*.25+r*.5+np.roll(r,-1)*.25
        V+=[[d[0]*(q+a[1]),y_,cz+d[2]*(q+a[1])] for q,(_,y_,d) in zip(r,fila)]
    m=n if arco is None else n-1
    for j in range(len(perfil)-1):
        for i in range(m):k=(i+1)%n;G.append([j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i])
    return np.array(V),G
def sobreC(o,d,l=.8):return sobre(bvh,o,d,l)
def rejilla(nu,nv,f):
    V=[];G=[]
    for j in range(nv):
        for i in range(nu):V.append(f(i/(nu-1),j/(nv-1)))
    for j in range(nv-1):
        for i in range(nu-1):G.append([j*nu+i,j*nu+i+1,(j+1)*nu+i+1,(j+1)*nu+i])
    return np.array(V),G
def cierra(V,G,gr):
    """Da grueso a una lámina: cara de dentro y canto."""
    n=nor(V,G);m=len(V);B={}
    for q in G:
        for a,b in zip(q,q[1:]+q[:1]):B[(a,b)]=1
    b=[(a,c) for a,c in B if (c,a) not in B];return np.concatenate([V,V-n*gr]),G+[[i+m for i in q[::-1]] for q in G]+[[a,a+m,c+m,c][::-1] for a,c in b]
# ---------------------------------------------------------------- Ropa
lana=dict(lana=1)
if O['botas'] in('altas','polainas'):
    for p in TODAS:
        if p['n']=='pantalon':
            V=p['v'].copy()  # Calzón ceñido bajo la bota
            for s in(1,-1):
                q=(V[:,0]*s>0)&(V[:,1]<.50);c=np.array([np.interp(V[q,1],[.06,.45],[s*.205,s*.155]),np.interp(V[q,1],[.06,.45],[-.028,.004])]).T;V[np.ix_(q,[0,2])]=c+(V[np.ix_(q,[0,2])]-c)*.80
            f2=[q for q in p['f'] if max(V[i,1] for i in q)>.40];V,f2,w2=compacta(V,f2,p['w']);partes.append({**p,'v':V,'f':f2,'w':w2,'pieza':0,'col':O['pantalon'],**lana})
    if O['botas']=='altas':
        sel=(y<.475)&(y>.02);off=.010+.010*np.clip((y-.30)/.17,0,1);V,G,N=capa(sel,off,4,1,.8);nueva('botaAlta',V,G,N,'#1e1917',1.,zona=30,brillo=.55);V=None
        deja('zapato','#1e1917',brillo=.55)
    else:
        sel=(y<.455)&(y>.03);V,G,N=capa(sel,np.full(len(tv),.0145),3,1,.7);nueva('polaina',V,G,N,'#8d8063',.8,zona=5,lana=1);deja('zapato','#3a281b',brillo=.3)
else:deja('pantalon',O['pantalon'],lana=1);deja('zapato','#1e1917',brillo=.5)
deja('casaca',O['casaca'],lana=1);partes[-1]['dens']=1.5
for s in 'ID':deja('puño'+s,O['vueltas'],lana=1);deja('hombrera'+s,O['casaca'],lana=1) if O.get('charreteras') is None and O['corte']=='casaca' else None
def ancho(y_):return np.interp(y_,[1.145,1.20,1.47],[0,.012,.066]) if O['abierta'] else np.zeros_like(np.asarray(y_,float))
if O['abierta']:
    for l in(1,-1):
        # Solapa vuelta: nace en el botón y se abre hacia el hombro.
        def sol(a,t):
            yy=1.150+t*.325;x0=ancho(yy)-.003;an=.066*math.sin(min(1,t*1.25)*math.pi*.5)**.9*(1 if t<.86 else 1-(t-.86)*2.6);q,m=sobreC([l*(x0+a*an),yy-a*.012,.5],[0,0,-1]);return (q+m*(.004+.011*math.sin(a*math.pi*.75)+.002)) if q is not None else np.array([l*(x0+a*an),yy,.1])
        V,G=rejilla(7,16,sol);G=G if l>0 else [q[::-1] for q in G];V,G=cierra(V,G,.004);nueva('solapa',V,G,WT(V),O['casaca'],1.1,zona=31,lana=1)
    V,G=anillo([(1.462,.016,.026),(1.50,.013,.016),(1.523,.014,.008),(1.527,.020,.008),(1.515,.030,.012),(1.487,.040,.022),(1.470,.045,.028)],36,(.62,2*math.pi-.62),cz=-.004);nueva('cuelloVuelto',V,G,h1('cuello')*.35+h1('pecho')*.65,O['vueltas'],1.2,zona=32,lana=1)
else:
    V,G=anillo([(1.456,.0185,.020),(1.478,.0185,.016),(1.505,.0180,.011),(1.532,.0170,.006),(1.534,.0125,.006),(1.49,.0125,.010)],44,(.16,2*math.pi-.16),cz=.0);nueva('cuello',V,G,h1('cuello')*.6+h1('pecho')*.4,O['vueltas'],1.5,zona=33,lana=1)
def sigue(V):
    # Lo de debajo se mueve con el cuello de la casaca y solo arriba acompaña a la garganta: así no lo atraviesa.
    a=.35 if O['abierta'] else .6;k=(a+(.8-a)*np.clip((np.asarray(V)[:,1]-1.515)/.03,0,1))[:,None];return h1('cuello')*k+h1('pecho')*(1-k)
if O['corbata']:
    V,G=anillo(([(1.440,.024,.026),(1.457,.0125,.020)] if O['abierta'] else [])+([(1.475,.0135,.016),(1.497,.0125,.012),(1.518,.0145,.008),(1.539,.0125,.004),(1.549,.006,.002)] if O['abierta'] else [(1.470,.0118,.018),(1.497,.0118,.012),(1.518,.0112,.008),(1.539,.0100,.004),(1.549,.004,.002)]),44);nueva('corbata',V,G,sigue(V),O['corbata'],1.,zona=34)
    if O['abierta']:
        q,m=sobreC([0,1.452,.5],[0,0,-1])
        for l in(1,-1):V,G=tubo([q+[0,.004,.012],q+[l*.010,.006,.017],q+[l*.020,-.008,.013],q+[l*.027,-.030,.007]],[.007,.010,.010,.006],8);nueva('lazo',V,G,h1('pecho'),O['corbata'],.8,zona=34)
        V,G=rejilla(7,7,lambda a,t:(lambda q,m:q+m*(.008+.004*math.sin(a*19)*(1-t)))(*sobreC([(a-.5)*.075*(1-.45*t),1.450-t*.10,.5],[0,0,-1])));nueva('chorrera',V,G[::1],WT(V),O['corbata'],1.,zona=34)
elif O.get('camisa'):
    V,G=anillo([(1.524,.0015,.008),(1.518,.006,.009),(1.511,.013,.010),(1.500,.018,.012),(1.478,.022,.018)],40,(.25,2*math.pi-.25));nueva('cuelloCamisa',V,G,sigue(V),O['camisa'],1.,zona=34)
# Faldones: cortos y abiertos en la casaca, hasta la rodilla en la levita
bvhP=BVHTree.FromPolygons(por['pantalon']['v'].tolist(),por['pantalon']['f'])
largo={'levita':.50,'casaca':.43,'chaqueta':0}[O['corte']]
if largo:
    a0=.20 if O['corte']=='levita' else 1.22;p_=max(0,R.CARAS[ID]['peso'])
    TAB={}
    def crudo(an,yy):
        d=np.array([math.sin(an),0,math.cos(an)]);r=0
        for b_ in(bvh,bvhP):
            h=b_.ray_cast(Vector(np.array([0,yy,-.01])+d*.6),Vector(-d),.6)[0]
            if h:r=max(r,math.hypot(h[0],h[2]+.01))
        return r
    def radio(an,yy):
        # El paño cae recto desde lo más saliente de la cadera.
        k=round(an,2)
        if k not in TAB:
            q=np.array([crudo(k,h) for h in np.linspace(tal+.03,.72,16)]);TAB[k]=np.maximum.accumulate(q)
        return np.interp(-yy,-np.linspace(tal+.03,.72,16),TAB[k])
    for l in(1,-1):
        def fal(a,t):
            an=a0+(math.pi-.03-a0)*a;yy=tal+.034-t*largo;r=radio(l*an,yy);pl=.014*t*math.sin(a*21+l);return np.array([l*math.sin(an)*(r+.006+.012*min(1,t*5)+.030*t+pl),yy,-.01+math.cos(an)*(r+.006+.012*min(1,t*5)+(.040 if an>1.6 else .026)*t+pl)])
        nu=22 if a0<1 else 13;V,G=rejilla(nu,12,fal);G=[q[::-1] for q in G] if l>0 else G;V,G=cierra(V,G,.003);k=np.clip((1.0-V[:,1])/.16,0,1);an=np.abs(np.arctan2(np.abs(V[:,0]),V[:,2]+.01));m_=np.interp(an,[.2,1.3,2.0,3.14],[.95,.92,.45,.12]);w=np.zeros((len(V),20));w[:,13 if l>0 else 16]=k*m_;w[:,0]=1-k*m_;nueva('faldonL',V,G,w,O['casaca'],1.,zona=9,lana=1)
if O.get('fajin'):
    V=[];G=[];n=40;an=[(1.005,.012),(1.012,.021),(1.035,.024),(1.058,.024),(1.078,.021),(1.085,.012)]
    for yy,al in an:
        for i in range(n):
            t=2*math.pi*i/n;d=np.array([math.sin(t),0,math.cos(t)]);q,m=sobreC(np.array([0,yy,-.01]),d);r=np.linalg.norm(q-[0,yy,-.01]) if q is not None else .15;V.append(np.array([0,yy,-.01])+d*(r+al))
    V=np.array(V)
    for j in range(len(an)-1):
        for i in range(n):k=(i+1)%n;G.append([j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i])
    nueva('fajin',V,G,WT(V),O['fajin'],1.2,zona=35)
    q,_=sobreC([.55,1.04,.02],[-1,0,0])
    for dz,L in((.012,.25),(-.018,.20)):V,G=tubo([q+[.020,.0,dz],q+[.034,-.05,dz],q+[.040,-L*.6,dz*1.5],q+[.044,-L,dz*1.6],q+[.044,-L-.05,dz*1.6]],[.014,.017,.015,.017,.022],9);w=np.zeros((len(V),20));k=np.clip((1.02-V[:,1])/.12,0,1);w[:,13]=k*.8;w[:,0]=1-w[:,13];nueva('borla',V,G,w,O['fajin'],.8,zona=35,borla=ORO if O.get('bordado')==ORO else O.get('bordado'))
def botones(xs,ys,r=.0085):
    for x_ in xs:
        for yy in ys:
            for l in((1,-1) if x_ else (1,)):
                q,m=sobreC([l*(x_(yy) if callable(x_) else x_),yy,.5],[0,0,-1])
                if q is None:continue
                u=np.cross(m,[0,1,0]);u/=np.linalg.norm(u);w=np.cross(u,m);V=[q+m*.0075]+[q+(u*math.cos(a)+w*math.sin(a))*r+m*.003 for a in np.linspace(0,2*math.pi,10,endpoint=False)];nueva('boton',V,[[0,i+1,(i+1)%10+1] for i in range(10)],WT(np.array(V)),O['boton'],1.,metal=.9 if O['boton'][1:3]!='6d' else .1,brillo=.6)
if O['corte']=='levita':botones([lambda q:.052],np.linspace(1.04,1.16,3))
elif O['corte']=='chaqueta':botones([lambda q:.088],np.linspace(1.08,1.34,5));botones([0],np.linspace(1.10,1.36,6),.006)
else:botones([lambda q:np.interp(q,[1.08,1.42],[.045,.092])],np.linspace(1.09,1.42,7))
if O.get('banda'):
    n0=len(partes);banda((-.110,1.49,.0),(.170,1.02,.0),.088,.012,'correaje',None,'bandaOrden',44);partes[-1].update(col=O['banda'],zona=36,brillo=.35)
if O.get('placa'):
    q,m=sobreC([.078,1.285,.5],[0,0,-1]);V=[q+m*.013];u=np.cross([0,1,0],m);u/=np.linalg.norm(u);w=np.cross(m,u)
    for i in range(32):a=2*math.pi*i/32;r=(.036 if i%4==0 else .028 if i%2==0 else .023);V.append(q+(u*math.sin(a)+w*math.cos(a))*r+m*.007)
    nueva('estrella',V,[[0,(i+1)%32+1,i+1][::-1] for i in range(32)],h1('pecho'),PLATA,3.,zona=37,metal=.9,brillo=.6)
if O.get('charreteras'):
    for s,l in(('I',1),('D',-1)):
        o=hue('upperarm01'+('.L' if l>0 else '.R'));pw=h1('clav'+s)*.75+h1('brazo'+s)*.25
        def pala(a,t):
            x_=l*(.088+.108*t);an=.030+.022*max(0,(t-.6)/.4)**1.5;q,m=sobre(bvh,[x_,1.75,-.004+(a-.5)*2*an],[0,-1,0],.7);return (q+m*(.011+.004*math.cos((a-.5)*math.pi))) if q is not None else np.array([x_,1.44,0])
        V,G=rejilla(7,9,pala);G=G if l<0 else [q[::-1] for q in G];V,G=cierra(V,G,.008);nueva('charreteraPala',V,G,pw,O['charreteras'],1.6,zona=38,metal=.75,brillo=.45)
        c,_=sobre(bvh,[l*.196,1.75,-.004],[0,-1,0],.7);c=np.array(c if c is not None else o)
        for i,a in enumerate(np.linspace(-1.75,1.75,19)):
            d=np.array([l*math.cos(a),0,math.sin(a)]);p0=c+d*[.026,0,.052]+[0,.006,0];V,G=tubo([p0,p0+d*.014+[0,-.006,0],p0+d*.021+[0,-.034,0],p0+d*.018+[0,-.062,0]],[.0052,.0062,.0062,.0058],6);nueva('fleco',V,G,pw*.5+h1('brazo'+s)*.5,O['charreteras'],.7,zona=39,metal=.75,brillo=.45)
        if O['gorro']!='chaco' or 1:V,G=tubo([c+np.array([l*math.cos(a)*.030,.008,math.sin(a)*.054]) for a in np.linspace(-1.8,1.8,11)],[.0085]*11,8);nueva('canuto',V,G,pw,O['charreteras'],1.,zona=39,metal=.8,brillo=.5)
if O.get('sable'):
    for n,c,k in(('puño_sable',NEGRO,{}),('guarda',ORO,dict(metal=.9,brillo=.6)),('hoja','#a8a8a6',dict(metal=.95,brillo=.75))):deja(n,c,**k,suelta=17)
    # Vaina colgada a la izquierda, con el sable dentro cuando no se empuña
    q=np.array([.200,.98,-.03]);V,G=tubo([q+[0,.02,.03],q+[.010,-.10,-.07],q+[.026,-.36,-.26],q+[.030,-.56,-.36],q+[.030,-.64,-.37]],[.017,.016,.015,.013,.008],8);w=np.zeros((len(V),20));w[:,0]=.7;w[:,13]=.3;nueva('vainaSable',V,G,w,'#8f8d88' if ID!='wellington' else NEGRO,.7,zona=40,metal=.85 if ID!='wellington' else 0,brillo=.6)
    V,G=tubo([q+[0,.03,.035],q+[0,.13,.115]],[.013,.012],8);nueva('empuñadura',V,G,w[:1].repeat(len(V),0),NEGRO,.6,suelta=18);V,G=tubo([q+[-.028,.035,.045],q+[.026,.040,.040],q+[.040,.075,.085],q+[.006,.135,.122]],[.005,.006,.005,.005],6);nueva('guardaVaina',V,G,w[:1].repeat(len(V),0),ORO,.6,suelta=18,metal=.9,brillo=.6)
if ID in('wellington','alava','picton'):
    for a,b_,r0,r1,c,k in((.0,.02,.0135,.0135,ORO,dict(metal=.9,brillo=.6)),(.02,.15,.0125,.0125,ORO,dict(metal=.9,brillo=.65)),(.15,.165,.0165,.0165,ORO,dict(metal=.9,brillo=.6)),(.165,.30,.0155,.0155,ORO,dict(metal=.9,brillo=.65)),(.30,.318,.0215,.0215,ORO,dict(metal=.9,brillo=.6)),(.318,.52,.0205,.0215,'#3a2016',dict(brillo=.45)),(.52,.545,.0235,.0235,ORO,dict(metal=.9,brillo=.6))):
        V,G=tubo([(0,a,0),(0,b_,0)],[r0,r1],14);nueva('catalejo',V,G,h1('arma'),c,.8,suelta=19,**k)
# ---------------------------------------------------------------- Tocado
HCZ=HC
def bicornio(traves,alto=.150,L=.236,gal=None):
    rA,rB=(.0885,.112) if traves else (.112,.0885);nu,nt=41,8;ej=(lambda A,B,y_:[A,y_,HCZ+B]) if traves else (lambda A,B,y_:[B,y_,HCZ+A])
    perf=lambda u:yb+alto*(1-(.70 if traves else .58)*abs(u)**1.9)-(0 if traves else .016*u)
    def pto(u,t,s,al=0):
        A0=math.sin(u*math.pi/2)*rA;B0=math.cos(u*math.pi/2)*rB;y0=yb-.006+.030*abs(u)**3;A=A0+(u*L-A0)*t**1.15;B=B0+(.011-B0)*t**1.7+.008*math.sin(math.pi*t)*(1-abs(u)**3);return np.array(ej(A,s*(B+al),y0+(perf(u)-y0)*t))
    for s in(1,-1):
        V,G=rejilla(nu,nt,lambda a,t:pto(a*2-1,t,s));V,G=cierra(V,G if (s>0)==traves else [q[::-1] for q in G],.004);nueva('bicornio',V,G,h1('cabeza'),O['ngorro'],1.3,zona=41,brillo=.22,lana=1)
        c=gal or '#141314';V,G=rejilla(nu,3,lambda a,t:pto(a*2-1,.80+t*.2,s,.0035 if t<1 else .001));nueva('galonGorro',V,G if (s>0)==traves else [q[::-1] for q in G],h1('cabeza'),c,1.3,zona=42,metal=.75 if gal else 0,brillo=.4)
    # Canto superior, presilla y escarapela
    V,G=tubo([pto(u,1,0)+[0,.001,0] for u in np.linspace(-.99,.99,31)],[.0115]*31,8);nueva('canto',V,G,h1('cabeza'),gal or O['ngorro'],.8,zona=42,metal=.7 if gal else 0,brillo=.35)
    lado=1 if traves else 1;u0=.18 if traves else .10
    c0=pto(u0,.86,lado,.006);V,G=rejilla(2,7,lambda a,t:pto(u0+(a-.5)*.075,.12+t*.76,lado,.006));nueva('presilla',V,G,h1('cabeza'),O['boton'] if gal else '#141314',.8,metal=.8 if gal else 0,brillo=.4)
    for r,k,al in((.031,O['escarapela'],.0065),(.012,O['boton'],.0095)):
        n_=np.array(ej(0,lado,0))-[0,0,HCZ];n_/=np.linalg.norm(n_);u=np.cross([0,1,0],n_);c1=pto(u0,.62,lado,al);V=[c1+n_*.003]+[c1+(u*math.cos(a)+np.array([0,1,0])*math.sin(a))*r for a in np.linspace(0,2*math.pi,16,endpoint=False)];nueva('escarapela',V,[[0,i+1,(i+1)%16+1] for i in range(16)],h1('cabeza'),k,1.,zona=43 if r>.02 else 0,metal=0 if r>.02 else .9,brillo=.3)
    if O.get('plumas'):
        g_=np.random.default_rng(5)
        for j,(dr,al) in enumerate(((0,.012),(-.010,.004),(.010,.004))):
            us=np.linspace(-.9,.9,38);V,G=tubo([pto(u,1,0)+np.array(ej(0,dr,0))-[0,0,HCZ]+[0,al+.004*math.sin(i*1.9+j),0] for i,u in enumerate(us)],[.012+.005*math.sin(i*2.3+j)*1.0 for i in range(38)],8);nueva('plumas',V,G,h1('cabeza'),O['plumas'],1.,zona=14)
if O['gorro'] in('punta','traves'):bicornio(O['gorro']=='traves',.150 if ID=='wellington' else .158,.245,O['galon'])
elif O['gorro']=='chaco':
    for p in TODAS:
        if p['pieza']==Q['chaco']:partes.append({**p,'pieza':0,'dens':1.,'col':{'chacoB':O['ngorro'],'chapa':PLATA,'pluma':'#3b6b3f','cinta':NEGRO}.get(p['n'],NEGRO),'metal':.9 if p['n']=='chapa' else 0,'brillo':.5 if p['n'] in('chapa','visera') else .2})
    V,G=torno([(yb+.118,.0862,.1085,HC),(yb+.130,.0862,.1085,HC)],24);nueva('galonChaco',V,G,h1('cabeza'),PLATA,1.,metal=.7,brillo=.4)
else:
    cp=O['gorro']=='copa';al=.155 if cp else .105;ala=.052 if cp else .098;n=40;V=[];G=[]
    per=[(0,.0865,.110,0),(.002,.0865+ala*.5,.110+ala*.5,.3),(.004,.0865+ala,.110+ala,1),(.009,.0868+ala,.1105+ala,1),(.009,.0865+ala*.5,.110+ala*.5,.3),(.012,.0885,.1115,0),(.05,.0880,.110,0),(al*.75,.090 if cp else .080,.112 if cp else .100,0),(al*.96,.093 if cp else .072,.114 if cp else .090,0),(al,.088 if cp else .060,.108 if cp else .076,0),(al+.002,.03,.04,0)]
    for dy,a,b,k in per:
        for i in range(n):t=2*math.pi*i/n;V.append([math.sin(t)*a,yb-.004+dy+k*((.022 if cp else .012)*math.sin(t)**2-(.008 if cp else .016)*abs(math.cos(t))+(0 if cp else .010*math.sin(3*t+1))),HC+math.cos(t)*b])
    for j in range(len(per)-1):
        for i in range(n):k=(i+1)%n;G.append([j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i])
    G.append([(len(per)-1)*n+i for i in range(n)]);nueva('copa',V,G,h1('cabeza'),O['ngorro'],1.3,zona=41,brillo=.45 if cp else .1);V,G=torno([(yb+.007,.0895,.1125,HC),(yb+.036,.0888,.1112,HC)],32);nueva('cintaCopa',V,G,h1('cabeza'),'#0f0e0f' if cp else '#3a2a1c',1.,brillo=.3)
# Escalona las normales y pliegues grandes también en la malla, para que se vean en la silueta
rel=pin.relieve(hue)
for p in partes:
    if p['n'] in('casaca','pantalon') or p['zona'] in(9,):
        V=p['v'];nn=nor(V,p['f']);p['v']=V+nn*(rel(V,np.full(len(V),p['zona']))*.75-.001)[:,None]
# ---------------------------------------------------------------- Manos: la malla fina, con la piel fotográfica
CUV=[[(i,t) for i,t in q] for q in g['body']]
def suelda(V,f2,w,n,zona,dens,ratio=1):
    u=sorted({i for q in f2 for i,_ in q});m={a:b for b,a in enumerate(u)};partes.append(dict(n=n,v=V[u],f=[[m[i] for i,_ in q] for q in f2],w=w[u]/np.maximum(w[u].sum(1,keepdims=True),1e-6),slot=0,pieza=0,dens=dens,meta=None,zona=zona,col='#c99a78',uvp=[[vt[t] for _,t in q] for q in f2]))
for s,b in(('I','manoI'),('D','manoD')):
    i=B.index(b);suelda(vm,[q for q in CUV if W[[a for a,_ in q]][:,i].mean()>.10],W,'mano'+s,3,1.25)
# ---------------------------------------------------------------- Cabeza, ojos, cejas, pestañas y pelo: van en su propia textura
K=R.CARAS[ID];cab=[]
U0,V0,U1,V1=.636,.140,.9995,.825        # recorte de la piel de MakeHuman, en coordenadas de textura
fc=[q for q in CUV if all(vt[t][0]>U0 and V0<vt[t][1]<V1 for _,t in q) and np.mean([v[i][1] for i,_ in q])>1.47]
vc=v.copy()
def cabe(P,holgura):
    """Bajo el tocado, el cráneo y el pelo no asoman."""
    P=P.copy();k=P[:,1]>yb-.004;enc=1-np.clip((P[k,1]-yb)/.10,0,1)**1.5*.75;a=(.0845-holgura)*enc;b_=(.1075-holgura)*enc;r=np.sqrt((P[k,0]/a)**2+((P[k,2]-HC)/b_)**2);m=np.maximum(1,r);P[k,0]/=m;P[k,2]=HC+(P[k,2]-HC)/m;P[k,1]=np.minimum(P[k,1],yb+.055);return P
vc=cabe(vc,.004)
def cara(P,T_,f2,mat,pad=0):
    u=sorted({i for q in f2 for i,_ in q});m={a:b for b,a in enumerate(u)};V=P[u];G=[[m[i] for i,_ in q] for q in f2];k=np.clip((V[:,1:2]-1.50)/.05,0,1);w=np.tile(h1('cabeza'),(len(V),1))*k+np.tile(h1('cuello'),(len(V),1))*(1-k)+1e-6
    cab.append(dict(v=V,f=G,uv=[[T_[t] for _,t in q] for q in f2],w=w,mat=mat,n=nor(V,G)))
des=lambda P:P*.1-[0,y0/1 if 0 else 0,0]
# Las prendas de MakeHuman se ajustan en sus unidades
v10=(v+[0,y0,0])*10;baja=lambda P:P*.1-[0,y0,0]
cara(vc,np.array([[(a-U0)/(U1-U0)*.72,(b-V0)/(V1-V0)] for a,b in vt]),fc,0)
o_,ot,of=R.lee(R.A+'eyes/low-poly/low-poly.obj');cara(baja(R.ajusta(R.A+'eyes/low-poly/low-poly.mhclo',v10)),np.c_[.73+ot[:,0]*.26,.02+ot[:,1]*.26*(745/.72)/1403],of,1)
PEL={'short02':(0,.5,.5),'short04':(.5,.5,.5)}      # sitio de cada textura de pelo: x, y, lado
d=R.A+f"hair/{K['pelo']}/{K['pelo']}";o_,ot,of=R.lee(d+'.obj');h=baja(R.ajusta(d+'.mhclo',v10));x0_,y0_,l_=PEL[K['pelo']];ot=np.clip(ot,0,1);cara(cabe(h,-.0035),np.c_[x0_+ot[:,0]*l_,y0_+ot[:,1]*l_],of,2)
nc=int(K['ceja'][-3:])-1;d=R.A+f"eyebrows/{K['ceja']}/{K['ceja']}";o_,ot,of=R.lee(d+'.obj');cara(baja(R.ajusta(d+'.mhclo',v10)),np.c_[(nc%6+np.clip(ot[:,0],0,1))/6,.5-(nc//6+1-np.clip(ot[:,1],0,1))/6],of,3)
d=R.A+'eyelashes/eyelashes01/eyelashes01';o_,ot,of=R.lee(d+'.obj');cara(baja(R.ajusta(d+'.mhclo',v10)),np.c_[np.clip(ot[:,0],0,1)/6,np.clip(ot[:,1],0,1)/6],of,4)
print(ID,'prendas',len(partes),sum(len(tris(p['f'])) for p in partes),'cabeza',sum(len(tris(c['f'])) for c in cab))
np.savez(DE+f'/{ID}-m.npz',partes=np.array(partes,dtype=object),cab=np.array(cab,dtype=object),HU=HU,J=J,U=(U0,V0,U1,V1))
