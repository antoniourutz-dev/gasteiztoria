# Rostros de los personajes: cabeza de MakeHuman (CC0) con rasgos propios, piel fotográfica, ojos, cejas, pestañas y pelo.
import os,numpy as np
S='/tmp/fig/src/';A='/tmp/fig/mhs/'
def par(n,k):
    """Rasgo a los dos lados o de un solo archivo."""
    return [('l-'+n,k),('r-'+n,k)] if os.path.exists(S+'tg/l-'+n+'.target') else [(n,k)]
# Cada rasgo: nombre del archivo de MakeHuman y fuerza. Edad: 0 joven, 1 mayor.
CARAS={
 # Nariz larga y aguileña, barbilla firme, pómulos altos, labios finos.
 'wellington':dict(edad=.38,peso=-.10,r={'nose-hump-incr':.6,'nose-curve-convex':.35,'nose-scale-vert-incr':.3,'nose-scale-depth-incr':.25,'nose-point-down':.25,'nose-width2-decr':.4,'nose-width1-decr':.2,'chin-prominent-incr':.55,'chin-width-incr':.25,'chin-height-incr':.2,'cheek-bones-incr':.5,'cheek-volume-decr':.35,'mouth-upperlip-height-decr':.45,'mouth-lowerlip-height-decr':.3,'head-rectangular':.35,'eye-bag-incr':.2,'eyebrows-trans-down':.25,'forehead-temple-decr':.2},piel='middleage_lightskinned_male_diffuse',tono=(1.0,.93,.88),pelo='short02',cpelo=(.050,.028,.016),cana=.04,ceja='eyebrow006',iris='blue',patilla=.9),
 'alava':dict(edad=.34,peso=-.25,r={'nose-scale-vert-incr':.3,'nose-scale-depth-incr':.25,'nose-hump-incr':.25,'head-oval':.4,'head-scale-vert-incr':.2,'chin-width-decr':.2,'cheek-volume-decr':.3,'mouth-scale-horiz-incr':.15,'eye-scale-incr':.1,'forehead-scale-vert-incr':.25,'nose-width3-decr':.2},piel='middleage_lightskinned_male_diffuse2',tono=(.95,.85,.76),pelo='short04',cpelo=(.030,.018,.012),cana=.08,ceja='eyebrow010',iris='brown',patilla=1.),
 # Rostro redondo y blando, parecido al de su hermano, ojos oscuros, pelo negro con entradas.
 'jose':dict(edad=.32,peso=.45,r={'head-round':.45,'cheek-volume-incr':.35,'neck-double-incr':.35,'nose-greek-incr':.35,'nose-point-width-decr':.2,'nose-scale-vert-incr':.15,'chin-prominent-incr':.3,'chin-cleft-incr':.25,'mouth-cupidsbow-incr':.3,'mouth-scale-horiz-decr':.15,'eye-scale-incr':.15,'forehead-scale-vert-incr':.25,'head-fat-incr':.25},piel='young_lightskinned_male_diffuse3',tono=(1.0,.92,.85),pelo='short04',cpelo=(.022,.014,.010),cana=.05,ceja='eyebrow001',iris='brown',patilla=.35),
 'jourdan':dict(edad=.72,peso=.15,r={'head-rectangular':.3,'nose-scale-horiz-incr':.25,'nose-scale-depth-incr':.35,'nose-point-width-incr':.25,'nose-scale-vert-incr':.2,'eye-bag-incr':.7,'cheek-trans-down':.35,'mouth-angles-down':.4,'chin-width-incr':.25,'neck-double-incr':.3,'eye-eyefold-angle-down':.4,'mouth-laugh-lines-in':.5,'ear-scale-incr':.25},piel='old_lightskinned_male_diffuse',tono=(.98,.90,.84),pelo='short02',cpelo=(.27,.25,.225),cana=.55,ceja='eyebrow009',iris='grey',patilla=.7),
 'morillo':dict(edad=.28,peso=.10,r={'head-square':.45,'chin-width-incr':.4,'chin-prominent-incr':.3,'nose-scale-horiz-incr':.25,'nose-flaring-incr':.3,'nose-compression-compress':.15,'eyebrows-trans-down':.4,'cheek-bones-incr':.4,'neck-scale-horiz-incr':.3,'mouth-lowerlip-volume-incr':.2,'forehead-scale-vert-decr':.2},piel='middleage_lightskinned_male_diffuse2',tono=(.86,.73,.62),pelo='short02',cpelo=(.018,.012,.009),cana=.03,ceja='eyebrow005',iris='brown',patilla=1.),
 'cadogan':dict(edad=.10,peso=-.15,r={'head-oval':.4,'nose-scale-vert-incr':.2,'nose-width2-decr':.25,'nose-point-up':.1,'chin-triangle':.25,'cheek-bones-incr':.3,'mouth-scale-horiz-incr':.1,'eye-scale-incr':.1},piel='young_lightskinned_male_diffuse',tono=(1.05,.96,.90),pelo='short02',cpelo=(.085,.042,.019),cana=0,ceja='eyebrow003',iris='bluegreen',patilla=.9),
 # Corpulento, de cara ancha y encendida, gesto duro.
 'picton':dict(edad=.62,peso=.60,r={'head-square':.45,'head-fat-incr':.35,'cheek-volume-incr':.3,'neck-double-incr':.55,'chin-width-incr':.4,'nose-scale-horiz-incr':.35,'nose-volume-incr':.35,'nose-scale-depth-incr':.2,'eyebrows-angle-down':.4,'eyebrows-trans-down':.4,'mouth-angles-down':.55,'mouth-upperlip-height-decr':.35,'eye-bag-incr':.45,'forehead-scale-vert-incr':.2},piel='old_lightskinned_male_diffuse2',tono=(.92,.90,.92),pelo='short02',cpelo=(.12,.10,.08),cana=.40,ceja='eyebrow011',iris='grey',patilla=.9),
 'zarate':dict(edad=.40,peso=-.20,r={'head-diamond':.3,'nose-scale-vert-incr':.35,'nose-scale-depth-incr':.35,'nose-hump-incr':.35,'ear-scale-incr':.3,'chin-prominent-incr':.3,'chin-height-incr':.2,'cheek-volume-decr':.4,'cheek-bones-incr':.35,'mouth-scale-horiz-incr':.2,'eyebrows-trans-down':.2},piel='middleage_lightskinned_male_diffuse',tono=(.86,.70,.58),pelo='short02',cpelo=(.035,.021,.014),cana=.12,ceja='eyebrow008',iris='brownlight',patilla=.8)}
def lee(o):
    """OBJ: vértices, coordenadas de textura y caras con sus dos índices."""
    v=[];vt=[];f=[]
    for l in open(o,errors='ignore'):
        q=l.split()
        if not q:continue
        if q[0]=='v':v.append([float(x) for x in q[1:4]])
        elif q[0]=='vt':vt.append([float(x) for x in q[1:3]])
        elif q[0]=='f':f.append([tuple(int(t)-1 for t in x.split('/')[:2]) for x in q[1:]])
    return np.array(v),np.array(vt),f
def _t(n):
    p=S+n+'.target';p=p if os.path.exists(p) else S+'tg/'+n+'.target';i=[];d=[]
    for l in open(p):
        if l[0]!='#' and l.strip():q=l.split();i.append(int(q[0]));d.append([float(x) for x in q[1:4]])
    return np.array(i,int),np.array(d,float).reshape(-1,3)
CUELLO=(14.05,15.0)  # altura, en unidades de MakeHuman, donde el cuerpo común pasa a la cabeza propia (se calcula al cargar)
def cuerpo_con(cara,base,juntas):
    """Vértices de MakeHuman (dm) del cuerpo común con la cabeza de cada uno; «base» son los del soldado."""
    c=CARAS[cara];v0,_,_=lee(S+'base.obj');e=c['edad'];v=v0.copy()
    def pon(n,k):
        i,d=_t(n);v[i]+=k*d
    pon('caucasian-male-young',1-e);pon('caucasian-male-old',e);pon('universal-male-young-averagemuscle-averageweight',(1-e)*.6);pon('universal-male-old-averagemuscle-averageweight',e*.8)
    p=c['peso']
    if p>0:pon('universal-male-old-averagemuscle-maxweight',p*.35)
    if p<0:pon('universal-male-old-averagemuscle-minweight',-p*.35)
    for n,k in c['r'].items():
        for m,q in par(n,k):pon(m,q)
    # Se encaja sobre el cuello común: misma altura de la base del cráneo y mismo eje.
    j=lambda V,n:V[juntas[n+'____head']].mean(0)
    v=v-j(v,'neck03')+j(base,'neck03');y=base[:,1];y0=j(base,'neck01')[1];y1=j(base,'neck03')[1]
    k=np.clip((y-y0)/(y1-y0),0,1);k=k*k*(3-2*k)
    return base+(v-base)*k[:,None]
def ajusta(mhclo,v):
    """Coloca una prenda de MakeHuman sobre un cuerpo dado."""
    esc=[1,1,1];P=[];lee_=False
    for l in open(mhclo,errors='ignore'):
        q=l.split()
        if not q or l[0]=='#':continue
        if q[0] in('x_scale','y_scale','z_scale'):a='xyz'.index(q[0][0]);esc[a]=abs(v[int(q[1])][a]-v[int(q[2])][a])/float(q[3]);continue
        if q[0]=='verts':lee_=True;continue
        if not lee_:continue
        if not q[0].lstrip('-').isdigit():
            if q[0] in('delete_verts','weights'):lee_=False
            continue
        if len(q)==1:P.append(v[int(q[0])])
        else:i=[int(x) for x in q[:3]];b=[float(x) for x in q[3:6]];o=[float(x) for x in q[6:9]] if len(q)>8 else [0,0,0];P.append(sum(v[a]*k for a,k in zip(i,b))+np.array(o)*esc)
    return np.array(P)
