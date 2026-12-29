# Cuerpo base de MakeHuman (CC0): malla, grupos, articulaciones y pesos reducidos a los huesos de la tropa.
import json,numpy as np
S='/tmp/fig/src/'
def carga(targets):
    v=[];vt=[];g={};cur=None
    for l in open(S+'base.obj'):
        if l.startswith('v '): v.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): vt.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): cur=g.setdefault(l.split()[1],[])
        elif l.startswith('f '): cur.append([tuple(int(q or 1)-1 for q in x.split('/')[:2]) for x in l.split()[1:]])
    v=np.array(v)
    for t,k in targets:
        for l in open(S+t+'.target'):
            if l.startswith('#') or not l.strip(): continue
            i,x,y,z=l.split();v[int(i)]+=k*np.array([float(x),float(y),float(z)])
    return v*.1,np.array(vt),g
B=['pelvis','espalda','pecho','cuello','cabeza','clavI','brazoI','anteI','manoI','clavD','brazoD','anteD','manoD','musloI','piernaI','pieI','musloD','piernaD','pieD','arma']
PAD=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,0,16,17,12]
def mapa():
    sk=json.load(open(S+'default.mhskel'))['bones'];m={}
    r={'root':0,'spine05':0,'spine04':1,'spine03':1,'spine02':2,'spine01':2,'neck01':3,'neck02':3,'neck03':3,'head':4}
    for s,a in (('.L',5),('.R',9)): r.update({'clavicle'+s:a,'shoulder01'+s:a,'upperarm01'+s:a+1,'upperarm02'+s:a+1,'lowerarm01'+s:a+2,'lowerarm02'+s:a+2,'wrist'+s:a+3,'breast'+s:2})
    for s,a in (('.L',13),('.R',16)): r.update({'pelvis'+s:0,'upperleg01'+s:a,'upperleg02'+s:a,'lowerleg01'+s:a+1,'lowerleg02'+s:a+1,'foot'+s:a+2})
    def f(b):
        while b not in r: b=sk[b]['parent']
        return r[b]
    return {b:f(b) for b in sk},sk
def articula(v):
    j=json.load(open(S+'default.mhskel'));J={k:v[i].mean(0) for k,i in j['joints'].items()};return j['bones'],J
def pesos(n):
    m,_=mapa();w=np.zeros((n,20),np.float32)
    for b,l in json.load(open(S+'default_weights.mhw'))['weights'].items():
        for i,k in l: w[i,m[b]]+=k
    return w
if __name__=='__main__':
    v,vt,g=carga([('caucasian-male-young',1),('male-young-averagemuscle-averageweight-idealproportions',.3)])
    print({k:(len(f),len(set(i for q in f for i,_ in q))) for k,f in g.items() if not k.startswith('joint')})
    w=pesos(len(v));print('sin peso',{k:int(sum(w[i].sum()<.1 for i in set(i for q in f for i,_ in q))) for k,f in g.items() if not k.startswith('joint')})
    print(v.min(0),v.max(0));b,J=articula(v)
    for n in ['root','spine05','spine03','spine01','neck01','head','clavicle.L','shoulder01.L','upperarm01.L','lowerarm01.L','wrist.L','upperleg01.L','lowerleg01.L','foot.L','toe1-1.L','finger3-1.L']: print(n,np.round(J[b[n]['head']],3),np.round(J[b[n]['tail']],3))
