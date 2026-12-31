# Movimientos de la tropa. Piernas y tronco vienen de la Universal Animation Library de Quaternius (CC0);
# brazos y arma se resuelven con cinemática inversa sobre el mosquete.
import sys,math,numpy as np
sys.path[:0]=['.']
from cuerpo import B,PAD
D=np.load('/tmp/fig/partes.npz',allow_pickle=True);J=D['J'].item();HU=D['HU'].item();AG=D['agarre'].item()
U=np.load('/tmp/fig/ual.npy',allow_pickle=True).item();NB=list(U['rest'])
C=np.array([[-1,0,0],[0,0,1],[0,1,0.]])
cab=lambda n,e='head':J[HU[n][e]]
O={'pelvis':cab('spine05'),'espalda':cab('spine04'),'pecho':cab('spine02'),'cuello':cab('neck01'),'cabeza':cab('head')}
for s,e in(('I','.L'),('D','.R')):O.update({'clav'+s:cab('clavicle'+e),'brazo'+s:cab('upperarm01'+e),'ante'+s:cab('lowerarm01'+e),'mano'+s:cab('wrist'+e),'muslo'+s:cab('upperleg01'+e),'pierna'+s:cab('lowerleg01'+e),'pie'+s:cab('foot'+e)})
O['arma']=np.zeros(3);O=np.array([O[b] for b in B])
ual={'pelvis':'pelvis','espalda':'spine_02','pecho':'spine_03','cuello':'neck_01','cabeza':'Head'}
for s,e in(('I','_l'),('D','_r')):ual.update({'clav'+s:'clavicle'+e,'brazo'+s:'upperarm'+e,'ante'+s:'lowerarm'+e,'mano'+s:'hand'+e,'muslo'+s:'thigh'+e,'pierna'+s:'calf'+e,'pie'+s:'foot'+e})
Rr={b:np.array(U['rest'][b])[:3,:3] for b in NB};Rr={b:m/np.linalg.norm(m,axis=0) for b,m in Rr.items()};Pr={b:C@np.array(U['rest'][b])[:3,3] for b in NB}
u=lambda a:np.asarray(a,float)/np.linalg.norm(a)
def rot(e,a):
    e=u(e);K=np.array([[0,-e[2],e[1]],[e[2],0,-e[0]],[-e[1],e[0],0]]);return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
def lleva(a,b):
    a,b=u(a),u(b);c=np.cross(a,b);s=np.linalg.norm(c);return np.eye(3) if s<1e-8 else rot(c,math.atan2(s,a@b))
ix={b:i for i,b in enumerate(B)}
HIJO={'brazo':'ante','ante':'mano','muslo':'pierna','pierna':'pie'}
A={b:np.eye(3) for b in B}
for s,e in(('I','_l'),('D','_r')):
    for a,h in HIJO.items():
        m=O[ix[h+s]]-O[ix[a+s]];q=Pr[ual[h+s]]-Pr[ual[a+s]];A[a+s]=lleva(m,q)
    A['pie'+s]=lleva((cab('foot'+('.L' if s=='I' else '.R'),'tail')-O[ix['pie'+s]])*[1,1,1],Pr['ball'+e]-Pr['foot'+e]);A['mano'+s]=A['ante'+s]
ESC=.865/.828
def base(clip,f):
    """Rotación mundial de cada hueso y posición de la pelvis en el fotograma f (real)."""
    K=U[clip];n=len(K);i=int(math.floor(f));t=f-i;R={};alza=dict(cabeza=-.16,cuello=-.06) if clip!='Death01' else {}
    def m(i,b):return np.array(K[min(max(i,0),n-1)][NB.index(b)])
    for b in B[:-1]:
        k=ual[b];X=(1-t)*m(i,k)+t*m(i+1,k);Q=X[:,:3];q,_,w=np.linalg.svd(Q);Q=q@w;R[b]=rot([1,0,0],alza.get(b,0))@C@Q@Rr[k].T@C.T@A[b]
    X=(1-t)*m(i,'pelvis')+t*m(i+1,'pelvis');p=O[0]+(C@X[:,3]-Pr['pelvis'])*ESC;return R,p
def fk(R,p):
    P=np.zeros((20,3));P[0]=p
    for i in range(1,19):a=PAD[i];P[i]=P[a]+R[B[a]]@(O[i]-O[a])
    return P
def ik(P0,T,l1,l2,polo):
    d=T-P0;L=min(np.linalg.norm(d),(l1+l2)*.999);d=u(d);L=max(L,abs(l1-l2)+.01);a=(l1*l1-l2*l2+L*L)/(2*L);h=math.sqrt(max(l1*l1-a*a,0));q=polo-d*(polo@d);return P0+d*a+u(q)*h,P0+d*L
FALTA={}
def extremidad(R,P,a,b,c,T,polo,Rm=None):
    """Lleva la muñeca o el tobillo a T doblando hacia «polo»."""
    i,j,k=ix[a],ix[b],ix[c];l1=np.linalg.norm(O[j]-O[i]);l2=np.linalg.norm(O[k]-O[j]);E,F=ik(P[i],np.asarray(T,float),l1,l2,np.asarray(polo,float))
    for h,x,y,o in((a,P[i],E,O[j]-O[i]),(b,E,F,O[k]-O[j])):R[h]=lleva(R[h]@o,y-x)@R[h]
    P[j]=E;P[k]=F;FALTA.setdefault(a,[]).append(np.linalg.norm(F-np.asarray(T,float)))
    if Rm is not None:
        # La muñeca reparte el giro con el antebrazo.
        e=u(F-E);Q=Rm@R[b].T;v=np.array([Q[2,1]-Q[1,2],Q[0,2]-Q[2,0],Q[1,0]-Q[0,1]]);w=math.sqrt(max(0,1+np.trace(Q)))/2 or 1e-6;tw=2*math.atan2(v@e/(4*w),w);tw=(tw+math.pi)%(2*math.pi)-math.pi;R[b]=rot(e,tw*.55)@R[b];R[c]=Rm
def mano(s,centro,eje,dedos):
    """Orientación de la mano cerrada sobre un eje: «eje» hacia el índice, «dedos» de la muñeca a los nudillos."""
    g=AG[s];M0=np.stack([g['trav'],g['ded'],np.cross(g['trav'],g['ded'])],1);e=u(eje);d=np.asarray(dedos,float);d=u(d-e*(d@e));R=np.stack([e,d,np.cross(e,d)],1)@M0.T;return R,centro-R@(g['centro']-g['muñ'])
def interp(ks,t):
    """Claves (t, valor…) con suavizado; admite vectores."""
    i=0
    while i<len(ks)-2 and ks[i+1][0]<=t:i+=1
    a,b=ks[i],ks[i+1];q=min(1,max(0,(t-a[0])/(b[0]-a[0]+1e-9)));q=q*q*(3-2*q);return [np.asarray(x,float)*(1-q)+np.asarray(y,float)*q for x,y in zip(a[1:],b[1:])]
def armaM(o,eje,arriba):
    y=u(eje);z=np.asarray(arriba,float);z=u(z-y*(z@y));return np.stack([np.cross(y,z),y,z],1),np.asarray(o,float)
clips={}
def guarda(n,fr,fps,bucle):clips[n]=(np.array(fr),fps,bucle);print(n,len(fr),{k:round(max(v)*100,1) for k,v in FALTA.items() if max(v)>.004});FALTA.clear()
def matrices(R,P,Ra=None,Pa=None,oculta=False):
    M=np.zeros((20,3,4))
    for i,b in enumerate(B[:-1]):M[i,:,:3]=R[b];M[i,:,3]=P[i]-R[b]@O[i]
    if oculta:M[19,:,:3]=np.eye(3)*0;M[19,:,3]=P[0]
    elif Ra is not None:M[19,:,:3]=Ra;M[19,:,3]=Pa
    return M
# Mosquete respecto al pecho en reposo; se arrastra con él.
def sigue(R,P,o,e,z,k=1.):
    i=ix['pecho'];Rc=R['pecho'];c=lambda q:P[i]+Rc@(np.asarray(q,float)-O[i]);return Rc@armaM(o,e,z)[0],c(o)
def sujeta(R,P,s,Ra,Pa,y,dedos,polo,lado=1,dz=0.,signo=1):
    c=Pa+Ra@np.array([0,y,dz]);Rm,mu=mano(s,c,Ra[:,1]*signo,dedos);extremidad(R,P,'brazo'+s,'ante'+s,'mano'+s,mu,polo,Rm)
def gira(R,P,yaw,cab_=0.,tr=0.,desde='espalda'):
    """Gira el tronco (yaw) e inclina (tr) dejando la cabeza al frente."""
    q=rot([0,1,0],yaw)@rot([1,0,0],tr);h=rot([0,1,0],yaw*.55)@rot([1,0,0],tr*.6)
    for b in B[1:13]:R[b]=(h if b=='espalda' else q)@R[b]
    R['cabeza']=rot([0,1,0],cab_-yaw)@R['cabeza'];R['cuello']=rot([0,1,0],-yaw*.4)@R['cuello'];P[:]=fk(R,P[0])
HOMBRO=dict(o=(.190,1.10,.125),e=(-.02,1,-.055),z=(.45,0,1))
def pose_hombro(R,P):
    Ra,Pa=sigue(R,P,HOMBRO['o'],HOMBRO['e'],HOMBRO['z']);
    # La mano izquierda sostiene la culata por debajo.
    sujeta(R,P,'I',Ra,Pa,-.245,(-.25,-.55,.8),(.55,-.3,-1.),dz=-.03,signo=1);return Ra,Pa
def pose_colgada(R,P):
    Ra,Pa=sigue(R,P,(-.115,1.345,.205),(-.05,.62,-.80),(0,.8,.6));sujeta(R,P,'D',Ra,Pa,-.20,(.1,.45,.9),(-.9,-1,-.2),dz=-.02);return Ra,Pa
def pose_carga(R,P,sub=0.,pit=.14,yI=.24):
    _,Pa=sigue(R,P,(-.165,1.115+sub,.10),(.20,.17,.96),(0,1,-.17));Ra,_=armaM(Pa,(.06,pit,1),(0,1,-pit));sujeta(R,P,'D',Ra,Pa,-.055,(.35,-.75,.45),(-.9,-.1,-.8),dz=-.01);sujeta(R,P,'I',Ra,Pa,yI,(-.75,.35,.35),(.8,-1,-.1),dz=-.0);return Ra,Pa
def ciclo(clip,n,f,ini=0,fin=None,**k):
    K=len(U[clip])-1;fin=fin or K;return [f(*(lambda R,p:(R,fk(R,p)))(*base(clip,ini+(fin-ini)*i/n)),i/n) for i in range(n)]
# ---- Clips
guarda('hombro',ciclo('Idle_Loop',36,lambda R,P,t:matrices(R,P,*pose_hombro(R,P))),15,1)
def desc(R,P,t):
    Ra,Pa=armaM((-.275,.345,.10),(.03,1,-.03),(-1,0,.3));sujeta(R,P,'D',Ra,Pa,.66,(.2,.2,1),(-.8,-.6,-1),dz=0);return matrices(R,P,Ra,Pa)
guarda('descanso',ciclo('Idle_Loop',36,desc),15,1)
guarda('marcha',ciclo('Walk_Formal_Loop',24,lambda R,P,t:matrices(R,P,*pose_hombro(R,P))),24,1)
guarda('marcha2',ciclo('Walk_Loop',24,lambda R,P,t:matrices(R,P,*pose_colgada(R,P))),24,1)
def av(R,P,t):gira(R,P,-.62,.0,.05);return matrices(R,P,*pose_carga(R,P))
guarda('avance',ciclo('Walk_Loop',24,av),24,1)
def ca(R,P,t):gira(R,P,-.58,.0,.04);R['cabeza']=rot([1,0,0],-.2)@R['cabeza'];return matrices(R,P,*pose_carga(R,P,.03+.015*math.sin(t*4*math.pi),.20))
guarda('carga',ciclo('Jog_Fwd_Loop',20,ca),24,1)
guarda('huida',ciclo('Sprint_Loop',18,lambda R,P,t:matrices(R,P,oculta=True)),24,1)
# Fuego: apunta, dispara, ceba, carga, ataca la baqueta y vuelve a encarar. 16 segundos.
APU=((-.105,1.425,.335),(.10,.0,1),(0,1,0));CEB=((-.135,1.13,.235),(.42,.42,.80),(-.3,.85,-.4));PIE=((.115,.355,.285),(-.06,1,.06),(-.3,0,1));LIS=((-.10,1.20,.20),(.18,.93,.30),(0,-.3,1))
ARMA=[(0,*APU),(1.0,*APU),(1.05,(-.105,1.44,.300),(.09,.055,1),(0,1,0)),(1.45,*APU),(2.0,*APU),(2.9,*CEB),(6.0,*CEB),(7.0,*PIE),(11.6,*PIE),(12.6,*LIS),(14.4,*LIS),(15.2,*APU),(16,*APU)]
# Mano derecha: (t, sobre el arma 1/0, posición libre o altura en el arma)
libre={'cart':(-.205,1.02,-.08),'boca':(-.015,1.545,.165)}
DER=[(0,1,-.03),(5.99,1,-.03)]
def fuego(R,P,s,rod=False):
    i=ix['pecho'];ap=interp([(0,1.),(2.0,1.),(2.9,.35),(6,.3),(7,.05),(11.6,.05),(12.6,.3),(14.4,.4),(15.2,1.),(16,1.)],s)[0];gira(R,P,-.62*ap,-.10*ap,.03+.05*(1-ap)*(6<s<12))
    if s>6.6 and s<11.8:R['cabeza']=rot([1,0,0],.20)@R['cabeza']
    if ap>.8:R['cabeza']=rot([0,0,1],-.16*(ap-.8)/.2)@rot([1,0,0],.10)@R['cabeza']
    k=[(a[0],*a[1:]) for a in ARMA];o,e,z=interp(k,s);baja=P[i][1]-O[i][1]
    Ra,Pa=armaM(o+[0,baja if s<6.4 or s>12.2 else baja*0,0],e,z)
    if 0:pass
    # Izquierda: en la caña, y cerca de la boca cuando el arma está en pie.
    yi=interp([(0,.20),(2,.20),(2.9,.26),(6,.26),(7,.74),(11.6,.74),(12.6,.20),(16,.20)],s)[0];ve=interp([(0,0.),(6.,0.),(6.9,1.),(11.8,1.),(12.6,.2),(14.4,.2),(15.2,0.),(16,0.)],s)[0]
    if rod:yi=min(yi,.62)
    sujeta(R,P,'I',Ra,Pa,yi,(-.5-.4*ve,.55*(1-ve)+.05,.35+.3*ve),(.5,-1,-.1))
    # Derecha: agarra, busca el cartucho, muerde, ceba, vierte y empuja la baqueta.
    g=Pa+Ra@[0,-.045,-.005];b=Pa+Ra@[0,1.17,0];caz=Pa+Ra@[-.02,.09,.05];f=lambda q:P[i]+R['pecho']@(np.array(q)-O[i])
    c1,c2=f(libre['cart']),f(libre['boca']);al=lambda q:b+Ra@[0,q,0]
    ks=[(0,g),(2.9,g),(3.6,c1),(3.9,c1),(4.5,c2),(4.9,c2),(5.4,caz),(5.9,caz),(7.0,al(.05)),(7.7,al(.06)),(8.1,al(-.22)),(8.8,al(.24)),(9.3,al(-.02)),(9.6,al(.23)),(10.0,al(-.02)),(10.3,al(.21)),(10.7,al(-.02)),(11.4,al(-.20)),(12.4,g),(13.6,g),(16,g)]
    if rod:ks=[(t,q-[0,.0,0]) for t,q in ks]
    c=interp(ks,s)[0];enArma=interp([(0,1.),(2.9,1.),(3.3,0.),(12.0,0.),(12.5,1.),(16,1.)],s)[0]
    ej=u(Ra[:,1]*enArma+np.array([.15,1,.15])*(1-enArma)+[0,1e-3,0]);de=np.array([.45,.12,.75])*enArma+np.array([.65,.25,.6])*(1-enArma);Rm,mu=mano('D',c,ej,de);extremidad(R,P,'brazoD','anteD','manoD',mu,(-1.,-.35-.4*(1-ap),-.25),Rm);return Ra,Pa
def pies(R,P,I,Dd,ri=0.,rd=0.,polo=(0,0,1)):
    for s,T,g in(('I',I,ri),('D',Dd,rd)):
        Rf=rot([0,1,0],g)@A['pie'+s];extremidad(R,P,'muslo'+s,'pierna'+s,'pie'+s,T,np.array(polo)+[(.25 if s=='I' else -.35),0,0]);R['pie'+s]=Rf
yp=O[ix['pieI']][1]
NF=192;fr=[]
for k in range(NF):
    s=16*k/NF;R,p=base('Idle_Loop',(s*7.5)%75);p=p+[0,-.025,0];R['pelvis']=rot([0,1,0],-.30)@R['pelvis'];P=fk(R,p);pies(R,P,(.10,yp,.15),(-.13,yp,-.17),.10,-.75);Ra,Pa=fuego(R,P,s);fr.append(matrices(R,P,Ra,Pa))
guarda('fuego',fr,12,1);fr=[]
for k in range(NF):
    s=16*k/NF;R,p=base('Idle_Loop',(s*7.5)%75);p=np.array([0,.545,-.05]);R['pelvis']=rot([0,1,0],-.25)@R['pelvis'];P=fk(R,p)
    pies(R,P,(.11,yp,.30),(-.15,.10,-.42),.05,-.2,(0,.2,1));R['pieD']=rot([1,0,0],1.15)@R['pieD'];
    save=ARMA;ARMA=[(t,o,e,z) if not(6<t<12) else (t,(.06,.35,.66),(-.03,.76,-.42),(-.3,.3,1)) for t,o,e,z in save];Ra,Pa=fuego(R,P,s,True);ARMA=save;fr.append(matrices(R,P,Ra,Pa))
guarda('rodilla',fr,12,1)
fr=[]
for k in range(37):
    R,p=base('Death01',2*k);P=fk(R,p);t=k/36;Ra,Pa=sigue(R,P,(-.165,1.115,.10),(.20,.17,.96),(0,1,-.17));q=min(1,max(0,(k-5)/9.));q=q*q
    Rt,Pt=armaM((-.45,.04,.35),(.55,0.02,.8),(1,0,-.6));X=Ra*(1-q)+Rt*q;s_,_,w_=np.linalg.svd(X);fr.append(matrices(R,P,s_@w_,Pa*(1-q)+Pt*q))
guarda('cae',fr,16,0)
guarda('suelto',ciclo('Idle_Loop',36,lambda R,P,t:matrices(R,P,oculta=True)),15,1)
guarda('anda',ciclo('Walk_Loop',24,lambda R,P,t:matrices(R,P,oculta=True)),24,1)
def ataca(R,P,t):
    k=.5-.5*math.cos(t*2*math.pi);gira(R,P,-.5,.2,.10+.32*k);y=1.12;z0=.30+.30*k;Ra,Pa=armaM((0,y,z0),(.05,0,1),(0,1,0))
    sujeta(R,P,'D',Ra,Pa,-.10,(.6,-.5,.2),(-1,-.4,-.5));sujeta(R,P,'I',Ra,Pa,.16,(-.6,-.5,.2),(1,-.6,-.2));return matrices(R,P,oculta=True)
fr=[]
for k in range(40):
    R,p=base('Idle_Loop',k*1.8);t=k/40;q=.5-.5*math.cos(t*2*math.pi);p=p+[0,-.10-.05*q,.02+.16*q];P=fk(R,p);pies(R,P,(.16,yp,.38),(-.16,yp,-.25),.1,-.6);fr.append(ataca(R,P,t))
guarda('ataca',fr,14,1)
# A caballo: la pelvis sigue a la silla del caballo, fotograma a fotograma.
CB=np.load('/tmp/fig/cabclips.npz');ASI=1.505+O[0][1]-.875
def monta(R,M,t,modo):
    b=dict(q=(.02,.02),p=(.03,.04),g=(.09,.34))[modo];an=2*math.pi*t;q=lambda x,y,z:M[0][:,:3]@np.array([x,y,z])+M[0][:,3];p=q(0,ASI,-.03);cab=math.atan2(M[0][2,1],M[0][1,1])
    R['pelvis']=rot([1,0,0],cab*.6-.05);
    for x in('espalda','pecho'):R[x]=rot([1,0,0],b[1]+cab*.15+b[0]*.5*math.sin(an+1.8))
    for x in('cuello','cabeza'):R[x]=rot([1,0,0],b[1]*.35-.04)
    for s in'ID':R['clav'+s]=R['pecho']
    P=fk(R,p)
    for s,l in(('I',1),('D',-1)):extremidad(R,P,'muslo'+s,'pierna'+s,'pie'+s,q(l*.36,.775,.06 if modo!='g' else .10),(l*.62,.15,1));R['pie'+s]=rot([0,1,0],l*.28)@rot([1,0,0],-.16)@A['pie'+s]
    Rm,mu=mano('I',q(.03,1.62,.27),(.1,1,.1),(-.55,-.1,1));extremidad(R,P,'brazoI','anteI','manoI',mu,(1,-1,-.4),Rm)
    if modo=='g':Ra,Pa=armaM(p+[-.30,.72+.02*math.sin(an),.42],(.10,.60,.78),(0,.8,-.6));de=(.0,.7,.4);po=(-1,-.4,-.2)
    else:Ra,Pa=armaM(q(-.245,1.70,.17),(.05,1,-.08),(0,0,1));de=(.2,-.15,1);po=(-.6,-1,-.7)
    Rm,mu=mano('D',Pa,Ra[:,1],de);extremidad(R,P,'brazoD','anteD','manoD',mu,po,Rm);return matrices(R,P,Ra,Pa)
for n,c,m in(('jinete','quieto','q'),('jinetePaso','paso','p'),('jineteGalope','galope','g')):
    K=CB[c];k=len(K);guarda(n,[monta(base('Idle_Loop',i*70/k)[0],K[i],i/k,m) for i in range(k)],int(CB['fps'][list(CB['orden']).index(c)]),1)
# ---- Gestos de los personajes
def catalejo(R,P,Ra,Pa):return matrices(R,P,Ra,Pa)
def manda(R,M,t,gesto):
    monta(R,M,t,'q');an=2*math.pi*t;q=lambda x,y,z:M[0][:,:3]@np.array([x,y,z])+M[0][:,3];p=q(0,ASI,-.03)
    R['cabeza']=rot([0,1,0],.10*math.sin(an)+.05*math.sin(2*an+1))@rot([1,0,0],.02*math.sin(an+.5))@R['cabeza'];P=fk(R,p)
    # monta() dobla brazos y piernas sobre R; aquí se rehacen con el tronco ya puesto.
    for s,l in(('I',1),('D',-1)):extremidad(R,P,'muslo'+s,'pierna'+s,'pie'+s,q(l*.36,.775,.06),(l*.62,.15,1));R['pie'+s]=rot([0,1,0],l*.28)@rot([1,0,0],-.16)@A['pie'+s]
    if gesto=='catalejo':
        ojo=P[ix['cabeza']]+R['cabeza']@(np.array([-.031,1.640,.145])-O[ix['cabeza']]);d=u([-.05+.05*math.sin(an),-.03+.008*math.sin(2*an),1]);Ra,Pa=armaM(ojo+d*.012,d,(0,1,0))
        Rm,mu=mano('D',Pa+Ra@[0,.12,0],Ra[:,1],(.35,.75,.2));extremidad(R,P,'brazoD','anteD','manoD',mu,(-1,-.75,.1),Rm)
        Rm,mu=mano('I',Pa+Ra@[0,.30,0],Ra[:,1],(-.45,.80,.1));extremidad(R,P,'brazoI','anteI','manoI',mu,(1,-.8,.1),Rm);return matrices(R,P,Ra,Pa)
    Rm,mu=mano('I',q(.03,1.62,.27),(.1,1,.1),(-.55,-.1,1));extremidad(R,P,'brazoI','anteI','manoI',mu,(1,-1,-.4),Rm)
    if gesto=='senala':
        k=.5-.5*math.cos(an);k=k*k*(3-2*k);h=P[ix['brazoD']];d=u([-.30+.25*k,-.10+.10*k,1]);c=(1-k)*(p+[-.20,.16,.26])+k*(h+d*.46);e=u((1-k)*np.array([.1,.45,.9])+k*d);Ra,Pa=armaM(c,e,(0,1,-.2));Rm,mu=mano('D',Pa+Ra@[0,.04,0],Ra[:,1],(.5,.45,.5));extremidad(R,P,'brazoD','anteD','manoD',mu,(-1,-.8,-.4),Rm);return matrices(R,P,Ra,Pa)
    Rm,mu=mano('D',p+[-.185,.100,.235],(1,.10,.35),(.35,-.55,.8));extremidad(R,P,'brazoD','anteD','manoD',mu,(-1,-.15,-.5),Rm);return matrices(R,P,oculta=True)
K=CB['quieto'];k=len(K);n2=k*3
for g in('mando','catalejo','senala'):guarda(g,[manda(base('Idle_Loop',(i*70/k)%70)[0],K[i%k],i/n2,g) for i in range(0,n2)],int(CB['fps'][list(CB['orden']).index('quieto')]),1)
def mandoAnda(R,M,t,modo):
    """Mando sin sable en la mano: al paso con la mano en el muslo; al galope, con las dos en las riendas."""
    monta(R,M,t,modo);P=np.zeros((20,3));an=2*math.pi*t;q=lambda x,y,z:M[0][:,:3]@np.array([x,y,z])+M[0][:,3];p=q(0,ASI,-.03);P=fk(R,p)
    for s,l in(('I',1),('D',-1)):extremidad(R,P,'muslo'+s,'pierna'+s,'pie'+s,q(l*.36,.775,.06 if modo!='g' else .10),(l*.62,.15,1));R['pie'+s]=rot([0,1,0],l*.28)@rot([1,0,0],-.16)@A['pie'+s]
    Rm,mu=mano('I',q(.03,1.62,.27),(.1,1,.1),(-.55,-.1,1));extremidad(R,P,'brazoI','anteI','manoI',mu,(1,-1,-.4),Rm)
    if modo=='g':Rm,mu=mano('D',q(-.10,1.60+.02*math.sin(an),.24),(-.1,1,.1),(.45,-.2,1));po=(-1,-1,-.5)
    else:Rm,mu=mano('D',p+[-.185,.100,.235],(1,.10,.35),(.35,-.55,.8));po=(-1,-.15,-.5)
    extremidad(R,P,'brazoD','anteD','manoD',mu,po,Rm);return matrices(R,P,oculta=True)
for n,c,m in(('mandoPaso','paso','p'),('mandoGalope','galope','g')):
    K=CB[c];k=len(K);guarda(n,[mandoAnda(base('Idle_Loop',i*70/k)[0],K[i],i/k,m) for i in range(k)],int(CB['fps'][list(CB['orden']).index(c)]),1)
def guia(R,P,t):
    # Al frente de los suyos, sable en alto
    gira(R,P,-.18,.05,.06);Ra,Pa=armaM(P[ix['brazoD']]+[-.10+.02*math.sin(t*2*math.pi),.10+.03*math.sin(t*4*math.pi),.42],(.12,.80,.62),(0,.7,-.7));Rm,mu=mano('D',Pa,Ra[:,1],(.1,.55,.5));extremidad(R,P,'brazoD','anteD','manoD',mu,(-1,-.7,-.2),Rm);return matrices(R,P,Ra,Pa)
guarda('guia',ciclo('Walk_Loop',24,guia),24,1)
def arenga(R,P,t):
    # De pie entre los suyos: alza el sable, lo agita y se vuelve a un lado y a otro
    an=2*math.pi*t;k=.5-.5*math.cos(an);gira(R,P,-.16+.22*math.sin(an),.10*math.sin(an+.6),.04);R['cabeza']=rot([1,0,0],-.10)@R['cabeza'];P[:]=fk(R,P[0])
    Ra,Pa=armaM(P[ix['brazoD']]+[-.14+.03*math.sin(2*an),.16+.10*k,.34],(.05-.25*k,.92,.38-.25*k),(0,.4,-.9));Rm,mu=mano('D',Pa,Ra[:,1],(.1,.55,.5));extremidad(R,P,'brazoD','anteD','manoD',mu,(-1,-.7,-.2),Rm);return matrices(R,P,Ra,Pa)
guarda('arenga',ciclo('Idle_Loop',72,arenga,0,70),15,1)
def cuenta(R,P,t):
    # Explica el camino: señala, baja el brazo y vuelve a señalar
    an=2*math.pi*t;k=.5-.5*math.cos(2*an);k=k*k*(3-2*k);h=P[ix['brazoD']].copy();gira(R,P,-.10-.10*k,.05*math.sin(an),.05);R['cabeza']=rot([1,0,0],-.16+.05*math.sin(3*an))@R['cabeza'];P[:]=fk(R,P[0]);h=P[ix['brazoD']]
    c=(1-k)*(h+[-.02,-.30,.26])+k*(h+[-.34,.02+.03*math.sin(4*an),.38]);d=u(c-h);Rm,mu=mano('D',c,(1-k)*np.array([.2,.9,.3])+k*np.array([.55,.75,-.2]),d);extremidad(R,P,'brazoD','anteD','manoD',mu,(-.6,-1,-.5),Rm)
    c=P[ix['brazoI']]+[-.10,-.36,.24];Rm,mu=mano('I',c,(-1,.15,.1),(-.3,.3,1));extremidad(R,P,'brazoI','anteI','manoI',mu,(1,-.8,-.5),Rm);return matrices(R,P,oculta=True)
guarda('cuenta',ciclo('Idle_Loop',72,cuenta,0,70),15,1)
np.savez('/tmp/fig/clips.npz',**{k:v[0].astype('f') for k,v in clips.items()},orden=np.array(list(clips)),fps=np.array([v[1] for v in clips.values()]),bucle=np.array([v[2] for v in clips.values()]),O=O)
