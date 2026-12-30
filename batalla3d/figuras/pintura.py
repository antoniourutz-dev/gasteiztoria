# Pliegues, costuras, botones, galones y piel: todo se calcula a partir de la posición sobre el cuerpo.
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
def azar(i): 
    i=i.astype(np.int64);h=(i[...,0]*374761393+i[...,1]*668265263+i[...,2]*2147483647)&0xffffffff;h=((h^(h>>13))*1274126177)&0xffffffff;return ((h^(h>>16))&0xffff)/65535.
def ruido(p):
    i=np.floor(p);f=p-i;f=f*f*(3-2*f);s=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):s=s+azar(i+[a,b,c])*(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2])
    return s
def fbm(p,n=3):
    s=0;a=.5
    for k in range(n):s=s+a*ruido(p);p=p*2.03+7.1;a*=.5
    return s
cresta=lambda t:(1-np.abs(t*2-1))**1.6
sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def relieve(hue):
    def altura(q,z):
        """Relieve del paño en metros."""
        h=np.zeros(len(q));x,y,w=q.T;ax=np.abs(x)
        # Mangas: arrugas que rodean el brazo, más densas en el codo y la sangría
        el=hue('lowerarm01.L');ho=hue('upperarm01.L');mu=hue('wrist.L');a=np.stack([ax,y,w],1);k=(z==4)&(ax>.20)
        if k.any():
            b=a[k];t=np.where(((b-el)@(mu-el))>0,1,0);d1=(mu-el)/np.linalg.norm(mu-el);d0=(el-ho)/np.linalg.norm(el-ho);s=np.where(t>0,(b-el)@d1,(b-el)@d0);d=np.where(t[:,None]>0,d1,d0);r=(b-el)-s[:,None]*d;r/=np.linalg.norm(r,axis=1,keepdims=True)+1e-9;o=np.sign(x[k])[:,None]*3.7
            am=.0052*np.exp(-(s/.075)**2)+.0030*np.exp(-((s+.20)/.06)**2)+.0022+.002*np.exp(-((s-.15)/.05)**2);h[k]=am*(cresta(ruido(s[:,None]*d*30+r*1.25+o))*1.1+.35*cresta(ruido(s[:,None]*d*62+r*2.2+o)))
        k=(z==4)&(ax<=.22)
        if k.any():
            b=q[k];an=np.arctan2(b[:,0],b[:,2]);am=.0038*sm(1.20,1.06,b[:,1])+.0022*sm(.10,.19,ax[k])+.0008;h[k]=am*cresta(ruido(np.c_[b[:,1]*30+np.abs(an)*2.0,np.cos(an)*1.6,np.sin(an)*1.6]))
        # Pantalón: bolsas en la rodilla, tirones en la ingle, acordeón sobre el zapato
        k=z==5
        if k.any():
            b=q[k];s=np.sign(b[:,0]);yk=.44;cx=np.interp(b[:,1],[.05,.44,.86],[.20,.155,.10]);an=np.arctan2(np.abs(b[:,0])-cx,b[:,2]-.02);yy=b[:,1]
            am=.0050*np.exp(-((yy-yk)/.085)**2)+.0062*np.exp(-((yy-.10)/.075)**2)+.0050*np.exp(-((yy-.80)/.07)**2)+.0016
            h[k]=am*(cresta(ruido(np.c_[yy*24+np.sin(an)*1.1,np.cos(an)*1.3+s*5,np.sin(an)*1.3]))+.35*cresta(ruido(np.c_[yy*52,np.cos(an)*2+s*5,np.sin(an)*2])))
        k=(z==9);h[k]=.003*cresta(ruido(q[k]*[26,3,26]));k=z==12;h[k]=.004*cresta(ruido(q[k]*[70,18,18]));k=z==11;h[k]=.0022*fbm(q[k]*[24,24,24]);k=z==10
        if k.any():an=np.arctan2(x[k],w[k]);h[k]=.006*cresta((an*4.4)%1)
        k=z==16;h[k]=.010*cresta(ruido(q[k]*[150,46,150]));k=z==14;h[k]=.004*cresta(ruido(q[k]*[230,60,230]));k=z==15;h[k]=.0010*fbm(q[k]*40)
        k=z==18;h[k]=.0004*ruido(q[k]*[300,14,300])
        return h
    return altura
def pinta(p,n,z,pid,PT,D):
    J=D['J'].item();HU=D['HU'].item();hue=lambda k,e='head':J[HU[k][e]];altura=relieve(hue)
    h=altura(p,z);e=.0016;g=np.stack([altura(p+np.eye(3)[i]*e,z)-h for i in range(3)],1)/e;g-=n*(g*n).sum(1,keepdims=True);n2=n-g*np.clip(.9/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-6),0,1.15);n2/=np.linalg.norm(n2,axis=1,keepdims=True)
    # La cara toma el relieve de la malla completa
    k=np.where(z==1)[0];CV,CF=D['cab'];CV=np.asarray(CV,float);cn=np.zeros_like(CV)
    for q in CF:
        a=np.cross(CV[q[2]]-CV[q[0]],CV[q[3%len(q)]]-CV[q[1]]);
        for i in q:cn[i]+=a
    cn/=np.linalg.norm(cn,axis=1,keepdims=True)+1e-12
    T=[t for q in CF for t in([q[0],q[1],q[2]],[q[0],q[2],q[3%len(q)]])];bv=BVHTree.FromPolygons(CV.tolist(),T)
    for i in k:
        loc,_,ti,_=bv.find_nearest(Vector(p[i]));a,b,c=T[ti];loc=np.array(loc);A,B,C=CV[a],CV[b],CV[c];d=np.cross(B-A,C-A);s=d@d+1e-18;u=np.cross(B-loc,C-loc)@d/s;v=np.cross(C-loc,A-loc)@d/s;m=u*cn[a]+v*cn[b]+(1-u-v)*cn[c];n2[i]=m/np.linalg.norm(m)
    x,y,w=p.T;ax=np.abs(x);N=len(p);amp=np.where(np.isin(z,(4,5)),.006,.004)
    lum=np.clip(.80+.42*np.clip(h/amp,0,1),0,1.35);lum[np.isin(z,(0,1,2,3))]=1.;lum*=.93+.14*fbm(p*38);br=np.full(N,.12);uso=np.zeros(N)
    m1=np.zeros((N,3));m2=np.zeros((N,3))      # R metal, G vueltas, B galón o solapa
    fr=w>.02
    # --- Casaca
    k=(z==4)&fr&(ax<.16);fil=(y-1.062)/.0425;ce=np.abs(fil-np.round(fil))*.0425;val=(np.round(fil)>=0)&(np.round(fil)<=9)
    lazo=k&val&(ce<.0062)&(ax<.045+.030*sm(1.06,1.42,y));m1[lazo,2]=1;b=k&val&(np.hypot(x,(fil-np.round(fil))*.0425)<.0088);m1[b]=[1,0,0]
    cos=k&(ax<.0022)&~b;lum[cos]*=.55
    an=.048+.072*sm(1.05,1.36,y)-.03*sm(1.40,1.47,y);pl=k&(ax<an)&(y>1.045);m2[pl,2]=1;vivo=k&(np.abs(ax-an)<.0042)&(y>1.04);m2[vivo]=[0,1,0]
    f2=(y-1.075)/.054;c2=(f2-np.round(f2))*.054;bb=k&(np.hypot(ax-(an-.016),c2)<.0085)&(y>1.05)&(y<1.45);m2[bb]=[1,0,0]
    # Costuras de la manga y del hombro
    ho=hue('upperarm01.L');k=(z==4)&(np.abs((np.stack([ax,y,w],1)-ho)@np.array([.86,-.5,0])+.012)<.0022);lum[k]*=.72
    # Cuello
    k=z==6;bor=k&((y>1.513)|((ax<.030)&fr));m1[bor,2]=1;m2[k&(y>1.517)]=[0,0,1]
    # Puños: cuatro botones con su ojal por fuera
    k=z==7;mu=hue('wrist.L');el=hue('lowerarm01.L');d=(mu-el)/np.linalg.norm(mu-el);a=np.stack([ax,y,w],1);s=(a-el)@d;r=(a-el)-s[:,None]*d;u=np.cross(d,[0,0,1]);u/=np.linalg.norm(u);u2=np.cross(d,u);an=np.arctan2(r@u2,r@u);L=np.linalg.norm(mu-el)
    for j in(-.75,-.25,.25,.75):
        q=k&(np.abs(an-j+0)<.075);m1[q&(s<L-.03)&(s>L-.092),2]=1;m1[k&(np.hypot((an-j)*.045,s-(L-.082))<.0075)]=[1,0,0]
    m2[k&(s<L-.098)]=[0,0,1]
    # Hombreras y faldones
    k=z==8;m1[k]=[0,1,0];q=k&((np.abs(np.abs(w)-.024)<.006));m1[q]=[0,0,1];m2[q]=[0,1,0]
    k=z==9;q=k&((ax<.030+.02*sm(1.0,.75,y))|(y<.735));m1[q]=[0,0,1];m2[q]=[0,0,1];m2[k&~q&((ax<.038+.02*sm(1.,.75,y))|(y<.742))]=[0,1,0]
    # Falda de cuadros
    k=z==10;an=np.arctan2(x,w)*.21;ln=lambda v,s,g:(np.abs(((v/s)%1)-.5)<g).astype(float);q=ln(an,.062,.20)*.5+ln(y,.062,.20)*.5;m1[k,1]=0;lum[k]*=(1.25-.62*q[k]);q=(ln(an,.062,.03)+ln(y,.062,.03))>0;m1[k&q,2]=.55;m2[k]=m1[k]
    # Cinta de dados
    k=z==17;an=np.arctan2(x,w-.051)*.10;q=((np.floor(an/.0165)+np.floor(y/.0145))%2)>0;m1[k&q]=[0,1,0];m2[k]=m1[k]
    # --- Piel
    k=z==1;ey=1.640
    lab=np.exp(-(x/.023)**4-((y-1.5735)/.0085)**2)*(w>.10);mej=np.exp(-((ax-.042)/.018)**2-((y-1.603)/.018)**2)*(w>.08)*.38+np.exp(-(x/.014)**2-((y-1.612)/.012)**2)*(w>.15)*.35;oreja=((ax>.074)&(y>1.585)&(y<1.665))*.35
    m1[k,1]=np.clip(lab+mej+oreja,0,1)[k]
    ceja=np.exp(-((y-(1.6605+.1*(ax-.03)*(ax<.035)-.25*np.maximum(ax-.038,0)))/.0042)**2)*sm(.010,.016,ax)*sm(.056,.046,ax)*(w>.08)
    nap=((w<.052-.22*np.maximum(1.60-y,0))|(y>1.695))&(y>1.548)&~((ax>.0735)&(w>.0)&(y>1.575)&(y<1.675));pat=(w<.075)&(w>.03)&(ax>.058)&(y>1.590)&(y<1.70);pelo=np.maximum(ceja*.9,(nap|pat)*(.72+.4*fbm(p*[240,30,240])));m1[k,0]=np.clip(pelo,0,1)[k]
    barba=sm(1.607,1.590,y)*sm(1.500,1.535,y)*sm(.035,.075,w)*(1-lab);m1[k,2]=np.clip(barba*.55,0,1)[k];br[k]=.30;lum[k]=(.94+.12*fbm(p[k]*90));cu=k&(np.abs(ax-.031)<.018)&(np.abs(y-1.648)<.006);lum[cu]*=.84;m2[k]=m1[k]
    # --- Ojos: iris y pupila
    k=z==2;c=np.array([.0293,1.6403,0]);d=np.hypot(ax-c[0]-.0,y-c[1]);fz=w>.128;m1[k&fz&(d<.0062)]=[.75,0,0];m1[k&fz&(d<.0028)]=[1,0,0];lum[k]=.80;br[k]=.95;m2[k]=m1[k]
    k=z==3;lum[k]=.92+.16*fbm(p[k]*70);m1[k,1]=.12+.25*fbm(p*30)[k]*0;br[k]=.25
    # Brillos y uso
    br[z==15]=.35;br[z==13]=.55;br[z==11]=.30;br[z==18]=.5;k=z==0;br[k]=.45;uso=sm(.45,.05,y)*(z==5)+.35*sm(.85,.6,y)*(z==9)+.5*(y<.16)*(z==0);uso=np.clip(uso*(.55+.9*fbm(p*16)),0,1)
    k=z==13;lum[k]*=1.0;k=z==16;lum[k]=.55+.9*np.clip(h[k]/.010,0,1);k=z==14;lum[k]=.75+.45*np.clip(h[k]/.004,0,1)
    return n2,lum,br,uso,m1,m2
MENUDO={'ojol','ojor','cordon','placa','correaManta','correaMochila','bigote','presilla','charreteraI','charreteraD','guarda','puño_sable','barbuquejo','corbatin','galonF','cinta','cintaF','cintaS','pompon','placa'}
def _n0(p): return 1
def _n1(p):
    n=p['n'];t=sum(len(q)-2 for q in p['f'])
    if n in('ojol','ojor','correaManta','puño_sable') :return 0
    if n.startswith('mosq_') and n!='mosq_Mosquete':return .3 if n in('mosq_Martillo','mosq_Guarbamontes') else 0
    return {'casaca':.20,'pantalon':.20,'cabeza':.22,'manoI':.10,'manoD':.10,'zapato':.17,'falda':.4,'mosq_Mosquete':.35}.get(n,1 if t<90 or 'andolera' in n or 'cinta' in n else .55)
def _n2(p):
    n=p['n'];t=sum(len(q)-2 for q in p['f'])
    if n in MENUDO or n.startswith('mosq_') and n!='mosq_Mosquete' or n in('correaMorral','solapaMochila','tiranteI','tiranteD','hombreraI','hombreraD','cubo','vaina','corbatin'):return 0
    return {'casaca':.045,'pantalon':.045,'cabeza':.045,'manoI':.02,'manoD':.02,'zapato':.045,'falda':.12,'mosq_Mosquete':.09}.get(n,1 if t<20 else .5 if 'andolera' in n else .3)
def _n3(p):
    n=p['n'];r=_n2(p)
    if not r or n in('corbatin','cubo','puñoI','puñoD','cuello','falda') and n!='falda' and not n.startswith('puño'):return 0
    return {'casaca':.018,'pantalon':.02,'cabeza':.018,'manoI':.008,'manoD':.008,'zapato':.016,'falda':.05,'mosq_Mosquete':.04}.get(n,.5 if n in('bandolera1','bandolera2') and 0 else .16 if n not in('faldon','bayoneta') else .3)
NIVELES=(_n0,_n1,_n2,_n3)
