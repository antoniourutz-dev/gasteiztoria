// Nombres de calle y de barrio sobre la vista aérea. Los de calle van a lo largo de cada eje. Son los nombres actuales de OpenStreetMap;
// en cada época solo aparecen las calles que ya existían, según plano.py.
import * as T from 'three'
import {aAtlas} from './marco.mjs'

const {abs,atan2,cos,hypot,max,min,PI,sin}=Math
export function rotulos(datos,suelo){
  const barrios=datos.barrios.map(([es,eu,x,z,anio])=>({es,eu:eu||es,anio,...punto(x,z)}))
  const calles=datos.calles.map(([es,eu,rango,anio,ejes])=>({es,eu:eu||es,rango,anio,ejes:ejes.map(d=>{
    const p=[];let x=0,z=0
    for(let i=0;i<d.length;i+=2){x+=d[i];z+=d[i+1];const n=p.at(-1),L=n?hypot(x-n.m[0],z-n.m[1]):0,k=Math.ceil(L/60)
      // Un punto cada 60 m como mucho, para que el rótulo siga el relieve.
      for(let q=1;q<=k-1;q++){const a=n.m[0]+(x-n.m[0])*q/k,b=n.m[1]+(z-n.m[1])*q/k;p.push(punto(a,b))}
      p.push(punto(x,z))}
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of p){x0=min(x0,q.x);x1=max(x1,q.x);z0=min(z0,q.z);z1=max(z1,q.z)}
    return {p,caja:[(x0+x1)/2,(z0+z1)/2,hypot(x1-x0,z1-z0)/2],fijo:-1}
  })}))
  function punto(a,b){const [x,z]=aAtlas(a,b);return {m:[a,b],x,z,y:suelo(x,z)+1.5}}
  const v=new T.Vector3(),anchos=new Map()
  return function dibujar(lienzo,camera,{w,h,span,x:cx,z:cz,anio,lang,evitar=[],omitir=[],dpr}){
    const g=lienzo.getContext('2d'),W=Math.round(w*dpr),H=Math.round(h*dpr)
    if(lienzo.width!==W||lienzo.height!==H){lienzo.width=W;lienzo.height=H}
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h)
    // Cuanto más cerca, más calles: primero las avenidas y al final las plazas y los callejones.
    const tope=span>5200?-1:span>3400?0:span>2500?1:span>1700?2:span>620?3:4,puestas=[],nombres=new Map()
    g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
    const libre=(x,y)=>x>14&&x<w-14&&y>12&&y<h-12&&!evitar.some(r=>x>r.left-6&&x<r.right+6&&y>r.top-6&&y<r.bottom+6)
    let n=0
    // Los barrios se leen desde lejos; de cerca dejan sitio a las calles.
    if(span>1500){
      const alto=span>9000?11.5:13.5
      g.font=`700 ${alto}px "DM Sans",system-ui,sans-serif`;if('letterSpacing' in g)g.letterSpacing='1.1px'
      for(const b of barrios){
        if(b.anio>anio||omitir.includes(b[lang]||b.es))continue
        v.set(b.x,b.y+12,b.z).project(camera)
        if(v.z>1)continue
        const x=(v.x+1)*w/2,y=(1-v.y)*h/2,t=(b[lang]||b.es).toLocaleUpperCase(lang),r=g.measureText(t).width/2,marcas=[-1,-.5,0,.5,1].map(q=>[x+r*q,y,r])
        if(!marcas.every(([p,q])=>libre(p,q))||puestas.some(p=>p.some(q=>abs(q[1]-y)<30&&marcas.some(m=>abs(m[0]-q[0])<max(26,min(r,q[2])*.6)))))continue
        puestas.push(marcas)
        g.lineWidth=4;g.strokeStyle='rgba(16,30,27,.82)';g.strokeText(t,x,y);g.fillStyle='#fff';g.fillText(t,x,y);n++
      }
      if('letterSpacing' in g)g.letterSpacing='0px'
    }
    for(const c of calles){
      if(c.rango>tope||c.anio>anio)continue
      const t=c[lang]||c.es,cuerpo=c.rango<1?13.5:c.rango<3?12.5:11.5,fuente=`600 ${cuerpo}px "DM Sans",system-ui,sans-serif`,id=t+cuerpo
      g.font=fuente
      if(!anchos.has(id))anchos.set(id,g.measureText(t).width)
      const ancho=anchos.get(id)
      for(const e of c.ejes){
        if(hypot(e.caja[0]-cx,e.caja[1]-cz)>span*1.6+e.caja[2])continue
        const s=e.p.map(q=>{v.set(q.x,q.y,q.z).project(camera);return v.z<1?[(v.x+1)*w/2,(1-v.y)*h/2]:null})
        let mejor=null
        for(let i=0;i<s.length-1;i++){
          if(!s[i]||!s[i+1])continue
          // Tramo recto en pantalla en el que cabe el nombre, a partir de este punto.
          let j=i,L=0;while(j<s.length-1&&s[j+1]&&L<ancho+10){L+=hypot(s[j+1][0]-s[j][0],s[j+1][1]-s[j][1]);j++}
          const a=s[i],b=s[j],recta=hypot(b[0]-a[0],b[1]-a[1])
          if(recta<ancho+4||recta<L*.965)continue
          const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2
          if(!libre(x,y))continue
          const nota=hypot(x-w*.54,(y-h*.46)*1.3)-(e.fijo===i?170:0)
          if(!mejor||nota<mejor.nota)mejor={nota,x,y,i,a:atan2(b[1]-a[1],b[0]-a[0])}
        }
        if(!mejor)continue
        let {x,y,a}=mejor;if(a>PI/2)a-=PI;if(a<-PI/2)a+=PI
        const cosa=cos(a),seno=sin(a),r=ancho/2,marcas=[-1,-.5,0,.5,1].map(q=>[x+cosa*r*q,y+seno*r*q])
        if(!marcas.every(([p,q])=>libre(p,q)))continue
        if((nombres.get(t)||[]).some(q=>hypot(q[0]-x,q[1]-y)<560))continue
        if(puestas.some(p=>p.some(q=>marcas.some(m=>hypot(m[0]-q[0],m[1]-q[1])<max(19,min(r,q[2])*.55)))))continue
        puestas.push(marcas.map(m=>[...m,r]));nombres.set(t,[...(nombres.get(t)||[]),[x,y]]);e.fijo=mejor.i
        g.save();g.translate(x,y);g.rotate(a)
        g.lineWidth=3.6;g.strokeStyle='rgba(16,30,27,.86)';g.strokeText(t,0,0);g.fillStyle=c.rango<1?'#fff3cf':'#fffdf6';g.fillText(t,0,0)
        g.restore();n++
        if(n>=(w<760?26:64))return n
      }
    }
    return n
  }
}
