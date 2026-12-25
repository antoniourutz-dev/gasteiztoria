// El caserío, las murallas y las calles con fecha. Cada parcela de hoy lleva sus casas sucesivas:
// las antiguas son hipotéticas (evidencia 0) y la última es el edificio medido.
import earcut from 'earcut'
import {SIEMPRE,Obra,taller,tono} from './obra.mjs'
import {aMetros,muralla} from './marco.mjs'
import {medir,situar} from './santamaria.mjs'
const {hypot,min,max,floor,abs,round,cos,sin,PI,atan2}=Math
let seed=1
const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[floor(r()*a.length)],entre=(a,b)=>a+(b-a)*r()
export const dentro=(x,z,ring)=>{
  let hit=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit}
  return hit
}
const area=ring=>abs(ring.reduce((s,[a,b],i)=>{const [c,d]=ring[(i+1)%ring.length];return s+a*d-b*c},0))/2
const adobe=[0xc9a877,0xd4b88a,0xbf9a68,0xd9c096],yeso=[0xe6d3ad,0xdcc39a,0xeadcc0,0xd6b98c],paja=[0xa98a4e,0x9d7f45,0xb5975a],teja=[0xb4573a,0xa84f36,0xbd6445,0x9f4d34],hoy=[0xe6d6ba,0xe2c29f,0xd6b49b,0xe9d8bd,0xd7ac8e,0xe6c6a9,0xdfc9ac]

// Volumen sobre una planta cualquiera con cumbrera en la dirección dada.
function volumen(obra,rings,base,h,rise,angle,{muro,techo,huecos=0,plantas=2,flag=0,entramado=false}){
  const nx=cos(angle),nz=sin(angle),project=([x,z])=>nx*x+nz*z,o=rings[0].map(project),lo=min(...o),hi=max(...o),half=(hi-lo)/2||1,mid=(lo+hi)/2
  const dist=v=>project(v)-mid,peak=base+h,top=v=>[v[0],peak-abs(dist(v))*rise/half,v[1]],cross=(a,b)=>a.map((v,i)=>v+(b[i]-v)*dist(a)/(dist(a)-dist(b))),cuts=(a,b)=>rise&&dist(a)*dist(b)<0
  const strip=(a,b)=>{const A=top(a),B=top(b);obra.quad([a[0],base-4,a[1]],[b[0],base-4,b[1]],B,A,muro,flag)}
  for(const ring of rings){
    let turn=0;ring.forEach(([x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];turn+=x*v-u*z})
    const s=(turn<0?-1:1)*(ring===rings[0]?1:-1)
    ring.forEach((a,i)=>{
      const b=ring[(i+1)%ring.length]
      if(cuts(a,b)){const c=cross(a,b);strip(a,c);strip(c,b)}else strip(a,b)
      const dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz)
      if(!huecos||L<3.4||ring!==rings[0]||h-rise<3)return
      const eave=peak-rise,cols=min(9,max(1,floor(L/huecos))),floors=min(7,plantas),step=(h-rise)/floors
      const at=(t,y,d=.07)=>[a[0]+dx*t+s*dz*d/L,y,a[1]+dz*t-s*dx*d/L]
      for(let j=0;j<cols;j++){
        const m=(j+.5)/cols,w=(entramado?.42:.55)/L
        for(let l=0;l<floors;l++){
          const y=eave-.8-l*step,H=entramado?1.05:1.42
          obra.quad(at(m-w,y-H),at(m+w,y-H),at(m+w,y),at(m-w,y),0x57493c,6)
        }
      }
      if(entramado)for(let l=0;l<=floors-1;l++){const y=eave-.12-l*step;obra.quad(at(0,y-.22,.1),at(1,y-.22,.1),at(1,y,.1),at(0,y,.1),0x6d4d33,7)}
    })
  }
  const flat=[],holes=[]
  rings.forEach((ring,i)=>{if(i)holes.push(flat.length/2);ring.forEach(p=>flat.push(...p))})
  const t=earcut(flat,holes)
  for(let i=0;i<t.length;i+=3){
    const p=[0,1,2].map(k=>[flat[t[i+k]*2],flat[t[i+k]*2+1]])
    for(const side of rise?[1,-1]:[1]){
      const poly=[]
      p.forEach((a,k)=>{const b=p[(k+1)%3];if(!rise||dist(a)*side>=0)poly.push(top(a));if(cuts(a,b))poly.push(top(cross(a,b)))})
      for(let k=2;k<poly.length;k++)obra.tri(poly[0],poly[k-1],poly[k],techo,rise?3:7)
    }
  }
}
const ESTILO={
  cabana:()=>({h:entre(3.2,4.2),k:.62,muro:pick(adobe),techo:pick(paja),flag:0}),
  adobe:()=>({h:entre(5,6.8),k:.42,muro:pick(adobe),techo:r()<.55?pick(paja):pick(teja),huecos:4.6,plantas:1}),
  gotica:()=>({h:entre(7.4,9.8),k:.4,muro:pick(yeso),techo:pick(teja),huecos:3.1,plantas:2,entramado:true}),
  moderna:()=>({h:entre(9.6,12.2),k:.36,muro:pick(yeso),techo:pick(teja),huecos:3,plantas:3,entramado:true}),
  ilustrada:()=>({h:entre(11.5,14.6),k:.33,muro:pick(hoy),techo:pick(teja),huecos:3.2,plantas:4})
}
// Sucesión de casas de una parcela hasta el edificio actual.
function vidas(zona,anio){
  const out=[],start={suso:entre(1022,1150),oeste:entre(1203,1246),este:entre(1257,1304)}[zona]
  if(!start)return out
  const reform=entre(1443,1590)
  if(zona==='suso'){out.push([start,1202+entre(0,.6),'adobe']);out.push([entre(1204,1232),reform,'gotica'])}else out.push([start,reform,'gotica'])
  const late=anio>1890?entre(1785,1868):anio
  out.push([reform+1,late,'moderna'])
  if(anio>1890)out.push([late+1,anio-1.6,'ilustrada'])
  const clean=out.filter(([a,b])=>b-a>4&&a<anio-4).map(([a,b,s])=>[a,min(b,anio-1.6),s])
  return clean
}
const ringOf=flat=>{const o=[];for(let i=0;i<flat.length;i+=2)o.push([flat[i]/10,flat[i+1]/10]);return o}

export function casco({edificios,calles},altura,lineas){
  const antes=new Obra(1<<17),medido=new Obra(1<<17),lejos=new Obra(1<<16),defensa=new Obra(1<<15),suelo=new Obra(1<<15)
  const fichas=[],rangos={antes:[],medido:[],lejos:[]}
  const nota=(name,obra,row)=>rangos[name].push([obra.n,fichas.push(row)-1])
  const oeste=lineas.west.map(p=>aMetros(...p)),este=lineas.east.map(p=>aMetros(...p))
  // Los ensanches: a cada lado de la muralla, dentro de su propia cerca.
  const zonaDe=(x,z)=>dentro(x,z,muralla)?'suso':dentro(x,z,oeste)&&x<20?'oeste':dentro(x,z,este)&&x>20?'este':null
  const enTemplo=(x,z,m=3)=>{const [u,v]=medir(x,z);return u>-50-m&&u<24+m&&v>-25-m&&v<28+m||u>-10-m&&u<16+m&&v>0&&v<41+m}
  const ocupado=new Map(),celda=(x,z)=>floor(x/12)+','+floor(z/12)
  const plantas=edificios.map(([ref,anio,singular,blocks])=>({ref,anio:singular||anio,singular,blocks:blocks.map(([rings,base,h,rise,angle,mode,nf])=>({rings:rings.map(ringOf),base:base/10,h:h/10,rise:rise/10,angle:angle/1e4,mode,nf}))}))
  for(const e of plantas)for(const b of e.blocks){
    const ring=b.rings[0],xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
    for(let i=floor(min(...xs)/12);i<=floor(max(...xs)/12);i++)for(let j=floor(min(...zs)/12);j<=floor(max(...zs)/12);j++){const k=i+','+j;ocupado.has(k)||ocupado.set(k,[]);ocupado.get(k).push([ring,e])}
  }
  const libre=(x,z,skip)=>!(ocupado.get(celda(x,z))||[]).some(([ring,e])=>e!==skip&&e.anio<2100&&dentro(x,z,ring))
  const puestas=[],solapa=(x,z,R)=>puestas.some(([a,b,q])=>hypot(a-x,b-z)<R+q)
  function casa(x,z,w,d,a,list,zona){
    const c=cos(a),s=sin(a),ring=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([p,q])=>[x+p*c-q*s,z+p*s+q*c]),base=min(...ring.map(p=>altura(...p)))
    for(const [from,to,kind]of list){
      const e=ESTILO[kind](),rise=min(d,w)*.5*e.k*1.5
      antes.fase(from,from+entre(1.2,3),to,0).crece(base-1,base+e.h+.2)
      nota('antes',antes,{tipo:'casa',estilo:kind,desde:from,hasta:to,zona})
      volumen(antes,[ring],base,e.h,rise,a+(w>d?PI/2:0),e)
    }
  }
  // Parcelas de hoy.
  plantas.forEach((e,i)=>{
    seed=i*1009+77
    const main=e.blocks.reduce((a,b)=>area(b.rings[0])>area(a.rings[0])?b:a),ring=main.rings[0]
    const cx=ring.reduce((s,p)=>s+p[0],0)/ring.length,cz=ring.reduce((s,p)=>s+p[1],0)/ring.length
    const zona=zonaDe(cx,cz),total=e.blocks.reduce((s,b)=>s+area(b.rings[0]),0),templo=e.ref.startsWith('0287000')
    if(templo)return
    const cerca=cz<140&&cx>-330&&cx<330,name=cerca?'medido':'lejos',obra=cerca?medido:lejos
    if(zona&&!enTemplo(cx,cz)&&(!e.singular||e.singular>1500)){
      const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),largo=hypot(max(...xs)-min(...xs),max(...zs)-min(...zs))
      if(total<430&&largo<34&&e.anio>1500){
        const list=vidas(zona,e.anio)
        let angle=main.angle
        if(!main.rise){let best=0;ring.forEach((a,k)=>{const b=ring[(k+1)%ring.length],L=hypot(b[0]-a[0],b[1]-a[1]);if(L>best){best=L;angle=atan2(b[0]-a[0],-(b[1]-a[1]))}})}
        for(const [from,to,kind]of list){
          const st=ESTILO[kind]()
          nota('antes',antes,{tipo:'casa',estilo:kind,desde:from,hasta:to,zona,ref:e.ref})
          for(const b of e.blocks){
            if(area(b.rings[0])<22&&b!==main)continue
            const w=b.rings[0].map(p=>cos(angle)*p[0]+sin(angle)*p[1]),half=(max(...w)-min(...w))/2,h=b===main?st.h:st.h*.78
            antes.fase(from,from+entre(1.2,3),to,0).crece(b.base-1,b.base+h+.2)
            volumen(antes,b===main?b.rings.slice(0,1):[b.rings[0]],b.base,h,min(half*st.k*1.3,h*.45),angle,b===main?st:{...st,huecos:0})
          }
        }
      }else{
        // Solares de palacios y edificios públicos: antes hubo varias casas menores.
        for(const b of e.blocks){
          const R=b.rings[0],xs=R.map(p=>p[0]),zs=R.map(p=>p[1]),a=b.angle%(PI/2)
          for(let x=min(...xs)+4;x<max(...xs)-3;x+=9.4)for(let z=min(...zs)+5;z<max(...zs)-4;z+=11.6)if(dentro(x,z,R)&&!solapa(x,z,4)&&r()<.86){
            puestas.push([x,z,4]);casa(x,z,7.4,9.6,a,vidas(zona,e.anio<1700?e.anio:min(e.anio,entre(1560,1800))),zona)
          }
        }
      }
    }
    if(e.singular)return // tiene modelo propio
    const y=e.anio||1900
    nota(name,obra,{tipo:'edificio',ref:e.ref,anio:e.anio,altura:main.h,plantas:main.nf,fuente:main.mode,zona})
    for(const b of e.blocks){
      const roof=b.rise?(y>1960&&!zona?0x7d7d7e:pick(teja)):0xa09a90
      obra.fase(y-1.5,y,SIEMPRE,b.mode==='lidar'?2:1).crece(b.base-1,b.base+b.h+.2)
      if(b.mode==='rasante')continue
      volumen(obra,b.rings,b.base,b.h,b.rise,b.angle,{muro:hoy[(i+(y<1940?0:3))%hoy.length],techo:roof,huecos:cerca&&b.nf>1&&area(b.rings[0])>30?3.6:0,plantas:b.nf})
    }
  })
  // Calles de la cumbre con las primeras hileras de casas, donde hoy hay plazas y jardines.
  seed=991
  const via=(w,p)=>{const m=p[p.length>>1];return zonaDe(...m)}
  for(const [w,p]of calles.vias){
    if(w<3)continue
    for(let i=1;i<p.length;i++){
      const [a,b]=[p[i-1],p[i]],L=hypot(b[0]-a[0],b[1]-a[1]);if(L<9)continue
      const du=(b[0]-a[0])/L,dv=(b[1]-a[1])/L
      if(abs(dv)<.7)continue
      for(let s=4;s<L-3;s+=8.2)for(const side of [-1,1]){
        const x=a[0]+du*s-dv*side*8.6,z=a[1]+dv*s+du*side*8.6
        if(zonaDe(x,z)!=='suso'||enTemplo(x,z)||solapa(x,z,4.2)||!libre(x,z)||!libre(x+4,z)||!libre(x-4,z)||!libre(x,z+4)||!libre(x,z-4)||r()<.12)continue
        if(muralla.slice(1).some((q,k)=>{const o=muralla[k],l=hypot(q[0]-o[0],q[1]-o[1]),t=max(0,min(1,((x-o[0])*(q[0]-o[0])+(z-o[1])*(q[1]-o[1]))/l/l));return hypot(o[0]+(q[0]-o[0])*t-x,o[1]+(q[1]-o[1])*t-z)<7.5}))continue
        puestas.push([x,z,4.2]);casa(x,z,7.2,9.2,atan2(-du*side,dv*side),vidas('suso',entre(1500,1830)).slice(0,3),'suso')
      }
    }
  }
  // Aldea: las casas excavadas con sus medidas; el resto de la cumbre, hipotético.
  const aldea=(x,z,w,d,a,from,to,ev,ficha)=>{
    const base=altura(x,z);antes.fase(from,from+1.5,to,ev).crece(base-1,base+5);nota('antes',antes,{tipo:'aldea',desde:from,hasta:to,...ficha})
    const c=cos(a),s=sin(a);volumen(antes,[[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([p,q])=>[x+p*c-q*s,z+p*s+q*c])],base,ev?4.4:3.6,2.3,a+PI/2,{muro:pick(adobe),techo:pick(paja),flag:0})
  }
  const giro=.33,uv=(u,v)=>{const p=situar(u,v);return [p[0],p[2]]}
  aldea(...uv(-22,6),8.1,3,-giro,720,815,1,{excavada:'fondo8'});aldea(...uv(-30,-3),7,3.5,-giro+.4,735,830,1,{excavada:'fondo7'})
  aldea(...uv(-16,1),18,8.5,-giro,850,948,1,{excavada:'a1'});aldea(...uv(-20,-7),30,7.8,-giro,952,1066,1,{excavada:'a57'})
  seed=4242
  for(let k=0,z=-476;z<-130;z+=entre(10,17),k++)for(const x0 of [-34,-6,24,50]){
    const x=x0+(z+300)*.13+entre(-5,5);if(r()<.34||zonaDe(x,z)!=='suso'||enTemplo(x,z,2))continue
    aldea(x,z,entre(8,15),entre(4.5,7),PI/2-.12+entre(-.3,.3),entre(760,990),entre(1015,1060),0,{})
  }
  // Murallas.
  const D=taller(defensa,(u,v,h=0)=>[u,h,v]),ferrea=0xc3a679
  function lienzo(line,{alto,ancho,desde,hasta,muere,torres,cada,ev}){
    const total=line.slice(1).reduce((s,p,i)=>s+hypot(p[0]-line[i][0],p[1]-line[i][1]),0)
    let run=0,next=cada*.5
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],L=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,round(L/5.5)),g=atan2(b[1]-a[1],b[0]-a[0])
      for(let j=0;j<n;j++){
        const x=a[0]+(b[0]-a[0])*(j+.5)/n,z=a[1]+(b[1]-a[1])*(j+.5)/n,y=altura(x,z),born=desde+(hasta-desde)*run/total,die=muere(x,z)
        run+=L/n
        const tower=run>next
        if(tower)next+=cada
        for(const [from,to,k,e]of die){
          defensa.fase(max(from,born),max(from,born)+4,to,e).crece(y-3,y+torres)
          D.caja(x,z,y-3,y+alto*k,L/n+.3,ancho,tono(ferrea,entre(-10,8)),5,g)
          if(k===1)for(const q of [-1.6,0,1.6])D.caja(x+cos(g)*q-sin(g)*ancho*.35*0,z+sin(g)*q,y+alto,y+alto+.9,.9,ancho,ferrea,5,g)
          if(tower&&k>.7){D.caja(x,z,y-3,y+torres*k,5.6,5.2,tono(ferrea,-6),5,g);for(const [p,q]of [[-2.2,-2],[2.2,-2],[2.2,2],[-2.2,2],[0,-2],[0,2]])D.caja(x+p*cos(g)-q*sin(g),z+p*sin(g)+q*cos(g),y+torres*k,y+torres*k+1.1,1,1,ferrea,5,g)}
        }
      }
    }
  }
  seed=31
  lienzo(muralla,{alto:9.4,ancho:1.9,desde:1062,hasta:1095,torres:14.5,cada:41,ev:1,muere:(x,z)=>
    enTemplo(x,z,1)?[[0,x<12?1262:1210,1,1]]:x<-60&&z>-402&&z<-288?[[0,1560,1,1],[1560,2006,.62,2],[2006,SIEMPRE,.9,2]]:[[0,entre(1470,1640),1,1]]})
  const cerca=(z0,z1)=>()=>[[0,entre(z0,z1),1,0]]
  lienzo(oeste.slice(0,7).concat([[-44,-92]]),{alto:7,ancho:2.2,desde:1205,hasta:1240,torres:10.5,cada:70,muere:cerca(1790,1855)})
  lienzo([oeste[0],este[0],...este.slice(1,8)],{alto:7,ancho:2.2,desde:1258,hasta:1295,torres:10.5,cada:70,muere:cerca(1790,1855)})
  // Edificios desaparecidos y primeras parroquias, con alzado propuesto.
  function iglesia(x,z,g,L,W,H,phase,torre=true){
    const y=altura(x,z),c=cos(g),s=sin(g),Q=taller(defensa,(u,v,h=0)=>[x+u*c-v*s,y+h,z+u*s+v*c]),wall=0xcdb288
    defensa.fase(...phase).crece(y-3,y+H*2)
    Q.muro([-L/2,-W/2],[L/2,-W/2],-3,H,1.2,[-.3,0,.3].map(k=>({c:L*(.5+k),w:1.3,y0:H*.45,y1:H*.68,vidrio:true})),wall)
    Q.muro([-L/2,W/2],[L/2,W/2],-3,H,1.2,[-.3,0,.3].map(k=>({c:L*(.5+k),w:1.3,y0:H*.45,y1:H*.68,vidrio:true})),wall)
    Q.muro([-L/2,-W/2],[-L/2,W/2],-3,H,1.2,[{c:W/2,w:2.2,y0:0,y1:2.6}],wall);Q.cubierta([-L/2-.4,0],[L/2,0],W+1,H,H+W*.33,0xae5037,3,{testero:wall})
    Q.fuste(L/2,0,-3,H*.94,W*.46,W*.46,8,wall,5);Q.fuste(L/2,0,H*.94,H+W*.22,W*.52,0,8,0xae5037,3)
    if(torre){Q.caja(-L/2-2,W/2-1,-3,H*1.6,5,5,wall,5);Q.fuste(-L/2-2,W/2-1,H*1.6,H*1.6+3,3.9,0,4,0xae5037,3)}
  }
  const claustro=(x,z,g,R,H,phase)=>{
    const y=altura(x,z),c=cos(g),s=sin(g),Q=taller(defensa,(u,v,h=0)=>[x+u*c-v*s,y+h,z+u*s+v*c])
    defensa.fase(...phase).crece(y-3,y+H+5)
    for(const [a,b]of [[[-R,-R],[R,-R]],[[R,-R],[R,R]],[[R,R],[-R,R]],[[-R,R],[-R,-R]]]){Q.muro(a,b,-3,H,7,[],0xdcc7a0,{flag:0});Q.cubierta(a,b,7.6,H,H+2.4,0xae5037,3,{testero:0xdcc7a0})}
  }
  iglesia(-20,-122,.12,24,9,7,[1165,1172,1378,0]);iglesia(-181,-221,-.13,24,9,7,[1245,1256,1322,0],false)
  const sf=aMetros(155,232),sd=aMetros(-155,-322)
  iglesia(...sf,.08,44,13,13,[1232,1262,1930,1]);claustro(sf[0]+4,sf[1]+30,.08,15,8,[1262,1290,1930,1])
  iglesia(...sd,.42,36,12,11,[1240,1270,1868,0]);claustro(sd[0]-4,sd[1]-27,.42,13,7.5,[1270,1290,1868,0])
  // Castillo en el solar de San Vicente.
  {const [x,z]=[96,-152],y=altura(x,z)
   defensa.fase(1181,1192,1484,0).crece(y-4,y+22)
   for(const [a,b]of [[[-15,-13],[15,-13]],[[15,-13],[15,13]],[[15,13],[-15,13]],[[-15,13],[-15,-13]]])taller(defensa,(u,v,h=0)=>[x+u,y+h,z+v]).muro(a,b,-4,10,2,[],0xbda17a)
   for(const [u,v]of [[-15,-13],[15,-13],[15,13],[-15,13]])D.caja(x+u,z+v,y-4,y+13.5,6,6,0xc3a679,5)
   D.caja(x-3,z,y-3,y+20,10,10,0xb89b74,5);D.caja(x-3,z,y+20,y+21.2,11,11,0xc9ad82,5)}
  // Calles y caminos sobre el terreno.
  function traza(points,width,rgb,rise){
    let last
    for(let j=1;j<points.length;j++){
      const [x,z]=points[j-1],[u,v]=points[j],L=hypot(u-x,v-z);if(L<.1)continue
      const n=max(1,round(L/6))
      for(let i=0;i<=n;i++){
        const p=[-1,1].map(s=>{const k=s*width/2/L,a=x+(u-x)*i/n-k*(v-z),b=z+(v-z)*i/n+k*(u-x);return [a,altura(a,b)+rise,b]})
        if(last&&i>0)suelo.quad(last[0],last[1],p[1],p[0],rgb,2)
        last=p
      }
    }
  }
  for(const [w,p]of calles.vias){
    const zona=via(w,p),[x,z]=p[p.length>>1]
    if(enTemplo(x,z,-3))continue
    const y={suso:1022,oeste:1203,este:1257}[zona]||(z>-90?1866:x<-200?1880:1900)
    suelo.fase(y,y+6,SIEMPRE,zona?1:2).crece(-20,60);traza(p,zona?max(3,w*.8):w,zona?0xcdb58c:0xc4bba6,.3)
  }
  const rio=lineas.rio.map(p=>aMetros(...p))
  suelo.fase(1,1,1865,0).crece(-20,60);traza(rio,11,0x7e9356,.3);traza(rio,6,0x5f8f93,.42)
  return {antes,medido,lejos,defensa,suelo,fichas,rangos,zonaDe,enTemplo}
}
