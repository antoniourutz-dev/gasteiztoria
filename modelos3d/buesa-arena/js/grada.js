// Coordenadas en metros. +Z es la banda del palco y de los banquillos.
// Los contornos interiores siguen los chaflanes del plano de abonados.
// La numeración de las filas y la separación de las butacas son orientativas.
const TAU=Math.PI*2, sin=Math.sin, cos=Math.cos, atan=Math.atan2;
const mix=(a,b,k)=>a+(b-a)*k;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const between=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
const polar=(r,a,y=0)=>[-r*sin(a),y,r*cos(a)];
const length=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const site=(p,x=0,y=0,z=0,a=0)=>[p[0]+x*cos(a)+z*sin(a),p[1]+y,p[2]+z*cos(a)-x*sin(a)];
const layouts=new Map();
function makeLayout(epoch){
  if(layouts.has(epoch.capacity)) return layouts.get(epoch.capacity);
  const levels=[], seats=[], sections=[], rows=[];
  const max=epoch.capacity===15504?4:epoch.capacity>=9018?3:epoch.capacity?2:0;
  let total=0;
  for(let tier=1;tier<=max;tier++){
    const count=[0,5,max===2?16:14,epoch.capacity===9018?10:12,17][tier];
    const start=[0,0.12,1.94,9.85,17.35][tier], rise=[0,.29,max===2?.315:.415,.48,.54][tier];
    const edge=(n,i)=>{
      const h=start+rise*n, a=i*TAU/24;
      if(tier===4) return polar(39.8+.805*n,a,h);
      if(tier===3){
        const r=.8*n;
        return [-(31.9+r)*sin(a),h,(29.1+r)*cos(a)];
      }
      const d=(tier===1?n:5.7+n)*.795,x=17.85+d,z=11.65+d;
      const endX=9.6+.24*d, endZ=5.1+.2*d;
      // Doce sectores de recta y doce en los cuatro chaflanes.
      const q=(((i+12)%24)+24)%24-12, v=Math.abs(q), j=v>6?12-v:v;
      let p=j<=1.5?[endX*j/1.5,h,z]:j>=4.5?[x,h,endZ*(6-j)/1.5]:
        between([endX,h,z],[x,h,endZ],(j-1.5)/3);
      p[0]*=q>0?-1:1;p[2]*=v<=6?1:-1;return p;
    };
    const pieces=[];
    for(let i=0;i<24;i++){
      const corner=i%6>=2&&i%6<=4;
      if(tier===1&&corner) continue;
      const split=tier===3&&i%2===1&&i!==23;
      if(tier===4&&i%2)continue;
      for(let j=0;j<(split?2:tier===4?2:1);j++){
        let lo=i-.5,hi=i+.5,code=String(tier*100+((i+1)%24)+1);
        if(split){lo+=j*.5;hi=lo+.5;code+=j?'b':'a'}
        if(tier===4){
          // Cada vano queda entre dos torres; el pasillo lo parte por la mitad.
          lo=j?i:i-.76;hi=lo+.76;
          code=String(400+((i+(j?2:0))%24)+1)+(j?'a':'b');
        }
        const press=tier===3&&i===23;
        if(press)code='P';
        const s={tier,code,lo,hi,press,rows:[],index:i,corner};
        pieces.push(s);
        if(!press)sections.push(s);
        for(let n=0;n<count;n++){
          const a=edge(n,lo),b=edge(n,hi),c=edge(n+1,lo),d=edge(n+1,hi);
          const width=length(a,b), angle=atan(a[2]-b[2],b[0]-a[0]);
          const aisle=tier===4?(j?1.5:.18):tier===3&&split&&j?.25:1.04;
          const gate=(tier===2&&n>=count-4&&i%3===0)||(tier===4&&n<4&&j===1);
          const margin=aisle+(gate?1.65:0);
          // Filas que faltan detrás de las sillas de pista y de los banquillos, sobre el túnel de jugadores y ante la sala VIP.
          const hueco=epoch.capacity===15504&&(tier===1&&[0,1,11,12,13,23].includes(i)&&n<2||tier===2&&i===3&&n<2||tier===3&&i<=3&&n<5);
          const weight=press||hueco?0:Math.max(.5,width-margin-.14);
          const row={a,b,c,d,angle,n,s,margin,width,gate,rise,weight,hueco,places:[]};
          rows.push(row);s.rows.push(row);total+=weight;
        }
      }
    }
    levels.push({tier,pieces,start,rise,count,edge});
  }
  // Distribución por longitud útil acumulada. Conserva el aforo de cada ampliación.
  let running=0;
  for(const row of rows){
    running+=row.weight;
    const count=Math.round(epoch.capacity*running/total)-seats.length;
    const {a,b,c,d,margin,width,angle}=row, left=between(a,c,.55),right=between(b,d,.55);
    left[1]=right[1]=a[1];
    for(let j=0;j<count;j++){
      const k=mix(margin/width,1-.10/width,(j+.5)/count);
      const p=between(left,right,k);
      const seat={p,angle,number:j+1,row,id:seats.length};
      seats.push(seat);row.places.push(seat);
    }
  }
  const layout={seats,levels,sections,rows};
  layouts.set(epoch.capacity,layout);
  return layout;
}
/* Butaca: carcasa moldeada con grosor, canto redondeado y soportes. Origen en el suelo de la fila y +z hacia la pista.
   nivel 2, de cerca; 1, a media distancia; 0, una lámina para el fondo de la sala. */
function butaca(nivel){
  // [z, y, ancho] de la cara que se usa, del borde delantero a lo alto del respaldo.
  const todo=[[.236,.404,.84],[.23,.424,.92],[.205,.438,.965],[.12,.436,1],[.0,.426,1],[-.1,.424,1],[-.158,.442,1],[-.19,.49,.995],[-.21,.575,.985],[-.23,.675,.98],[-.246,.76,.965],[-.255,.806,.925],[-.262,.836,.84],[-.27,.846,.72]];
  const perfil=nivel===2?todo:nivel?[0,2,4,6,8,10,13].map(i=>todo[i]):[1,4,6,11].map(i=>todo[i]),W=[1,3,8][nivel],pos=[],col=[],idx=[];
  const caras=nivel?2:1,N=caras*(W+1);
  perfil.forEach(([z,y,w],j)=>{
    const a=perfil[Math.max(0,j-1)],b=perfil[Math.min(perfil.length-1,j+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nz=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l;
    const sube=clamp((y-.43)/.09,0,1),borde=j===0||j===perfil.length-1;
    for(let c=0;c<caras;c++)for(let k=0;k<=W;k++){
      const i=c?W-k:k,u=W>3?-Math.cos(Math.PI*i/W)/2:i/W-.5,e=4*u*u,g=c?(borde?.012:.026)*(1-.35*e):0;
      // Los lados se levantan en el asiento y abrazan en el respaldo.
      pos.push(u*w*(c?.985:1),y+(1-sube)*.02*e-ny*g*(nivel?1:0),z+sube*.045*e-nz*g);
      const luz=c?mix(.42,.8,sube*clamp((y-.45)/.35,0,1)):mix(.74,1,sube>0?clamp((y-.44)/.22,0,1):clamp((z+.12)/.2,0,1));col.push(luz,luz,luz);
    }
  });
  for(let j=0;j<perfil.length-1;j++)for(let i=0;i<(nivel?N:W);i++){const a=j*N+i,b=j*N+(i+1)%N,c=a+N,d=b+N;idx.push(a,b,c,c,b,d)}
  if(nivel===2){
    // Soporte de acero negro bajo el asiento.
    const caja=(x0,x1,y0,y1,z0,z1)=>{for(const f of [[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]]]){const o=pos.length/3;for(const v of f){pos.push(...v);col.push(.09,.09,.1)}idx.push(o,o+1,o+2,o,o+2,o+3)}};
    for(const x of [-.27,.27]){caja(x-.035,x+.035,0,.4,-.13,-.07);caja(x-.035,x+.035,.36,.4,-.13,.13)}
    caja(-.5,.5,.33,.38,-.125,-.085);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
let butacas;
function buildStands(m,epoch,layout){
  const {levels,rows,seats}=layout,year=epoch.year,modern=year>=2012,final=year===2019,riel=modern?0x8b95a1:0xd3d8d9;
  m.target(m.inner,'grada');
  for(const level of levels){
    const {tier,edge,count}=level;
    if(tier===3)for(const s of levels[1].pieces){
      // Pasillo tras la última fila del segundo nivel, siguiendo su contorno.
      const {c,d}=s.rows.at(-1),out=p=>{const r=34/Math.hypot(p[0],p[2]);return[p[0]*r,8.15,p[2]*r]},up=p=>[p[0],8.15,p[2]];
      m.quad(up(c),up(d),out(d),out(c),0x9a958b);m.quad(c,d,up(d),up(c),0x9a958b);
    }
    if(tier===4)m.ring(43,16.4,37,16.4,0x9a958b);
    for(const s of level.pieces){
      const first=s.rows.find(r=>!r.hueco),last=s.rows[count-1],{a,b,angle,width}=first,boca=first.n>0;
      const fascia=boca&&tier===2?.16:tier===1?(boca?a[1]+.02:.26):tier===2?1.1:1.4,mid=between(a,b,.5),mark=site(mid,0,-fascia/2,.09,angle);
      m.panel(mid,width+.02,fascia,.14,angle,tier===1&&boca?0xbdb9b1:tier===2?0x1a2740:0x2a3038,-fascia/2);if(tier===1&&boca)m.rail(site(a,.1,.02),site(b,-.1,.02),.92,2,0x75808e);
      if(tier===2){
        // Lona del foso, con el nombre de cada época.
        const drop=Math.min(first.a[1]-.05,1.9);
        if(boca);else if(s.corner||s.index%6===0||drop>1){
          const copy=final?'#F4GLORY':year<1998?'TAUGRES':year<2010?'TAU CERÁMICA':'BASKONIA',alt='VITORIA-GASTEIZ';
          if(modern&&!final){
            // Muro de hormigón claro y, junto a las salidas, paneles negros con el escudo.
            m.panel(site(mid,0,-drop/2,.09,angle),width+.02,drop,.04,angle,0xc4c0b7);
            if(s.corner)m.sign(site(mid,0,-drop/2,.125,angle),width-.3,drop-.16,angle,'foso'+s.index%2,'#fff','#18171a',0,(g,w,h)=>{g.fillStyle='#1b1a1d';g.fillRect(0,0,w,h);if(s.index%2)escudo(g,w/2,h*.47,h*.3);else{g.fillStyle='#4a5878';g.textAlign='center';g.textBaseline='middle';letra(g,h*.42,900);g.fillText('BASKONIA',w/2,h*.53,w*.9)}});
          }else m.sign(site(mid,0,-drop/2,.1,angle),width-.05,drop,angle,s.index%2?copy:alt,'#f8f4e6',final?(s.index%2?'#d9482b':'#6d1a24'):s.index%2?'#a61f38':'#17315f');
        }
        m.rail(site(a,0,.02),site(b,0,.02),.62,2,riel);
      }
      if(tier>=3){
        if(tier===3&&year>=1998&&!boca){
          // Palcos entre el segundo y el tercer nivel: madera clara, luz cálida y barra corrida.
          for(let x=.62;x<width-.3;x+=1.25){
            const g=site(a,x,-1.62,-1.7,angle);
            m.solid(site(g,0,-.95),1.24,2.1,.12,angle,x%5>3.6?0x24477c:0xc08a4d,'madera');
            m.panel(site(g,0,.93,.3,angle),1.06,.05,.12,angle,0xffe3b0);m.glow.push(site(g,0,.8,.5,angle));
            if(x%2.5<1.25)m.panel(site(g,0,-.3,1.05,angle),1.2,.06,.42,angle,0xe0d9ca,0,'madera');
          }
          m.quad(site(a,0,-1.42,.02,angle),site(b,0,-1.42,.02,angle),site(b,0,-1.42,-1.7,angle),site(a,0,-1.42,-1.7,angle),0x7d7a74);
        }
        if(s.press)m.sign(mark,2.5,.9,angle,t('PRENSA','PRENTSA'),'#f8f6df','#162238');
        else m.sign(site(mid,-width/2+.62,-fascia/2,.095,angle),1,.62,angle,s.code.toUpperCase(),'#f8f6df','#162238');
        // Faja de led o de lona.
        const led=modern,copy=final?['VITORIA-GASTEIZ 2019','FINAL FOUR']:year<2012?['TAU CERÁMICA','BASKONIA']:['BASKONIA','VITORIA-GASTEIZ'];
        const w=width-1.5,line=copy[s.index%4<2?0:1];
        if(w>1.6&&!s.press)m.sign(site(mid,.6,-fascia/2,.095,angle),w,.82,angle,line,'#fff6e6',final?'#d1431f':modern?(s.index%4<2?'#8d1830':'#10295e'):s.index%4<2?'#b01c38':'#173a86',led?.95:0);
        m.rod(site(a,0,.98),site(b,0,.98),.05,0xc6cdd0);
        for(let x=0;x<=width;x+=1.55){const p=between(a,b,x/width);m.rod(p,site(p,0,.98),.036,0xaab3b7)}
        m.quad(site(a,0,.06,.02,angle),site(b,0,.06,.02,angle),site(b,0,.88,.02,angle),site(a,0,.88,.02,angle),0x9fc0cc,1,'cristal');
      }
      const base=modern?[0,0,3.7,8.15,16.4][tier]:0;
      m.quad(last.c,last.d,site(last.d,0,base-last.d[1]),site(last.c,0,base-last.c[1]),0x75726b);
      // Paredes laterales de cada bloque.
      if(tier===1||tier===4)for(const k of [0,1])for(const r of s.rows){
        if(r.hueco)continue;
        const p=k?r.b:r.a,q=k?r.d:r.c,y=Math.max(0,p[1]-(tier===4?2.2:1.3));m.quad([p[0],y,p[2]],[q[0],y,q[2]],[q[0],p[1],q[2]],p,0xb7b3aa,1,'grada');
      }
      if(tier===levels.length&&tier>1&&tier<4){
        const top=between(last.c,last.d,.5),w=length(last.c,last.d)+.12;
        m.solid(top,w,tier===3?2.7:1.5,.24,angle,0x9da6aa,'chapa');m.panel(top,w,.12,.5,angle,0xc6cbcc,tier===3?2.75:1.55);
      }
    }
  }
  if(modern)vanos(m,epoch,levels[3]);
  for(const r of rows){
    if(r.hueco)continue;
    const {a,b,c,d,angle,rise,gate,width,margin,n,s}=r,u=site(c,0,-rise),v=site(d,0,-rise),shade=.8+.13*((s.index*7+n*3)%5)/5;
    m.quad(a,b,v,u,0xbab6ad,shade);m.quad(u,v,d,c,0xa9a59c,shade);
    if(margin>.9){
      // Peldaños intermedios con canto antideslizante.
      const x=margin/2,w=margin-.06,h=rise/2;
      m.panel(site(a,x,h*.5,-.56,angle),w,h,.4,angle,0xc6c2b8);
      for(const [y,z] of [[h+.004,-.375],[.004,.0]])m.panel(site(a,x,y,z,angle),w,.012,.045,angle,modern?0x8d8a82:0xd8bb5c);
      if(n%3===1&&s.rows[n+2]){
        const e=s.rows[n+2].a,p=site(a,x,0,-.05,angle),q=site(e,x,0,-.05,angle);
        for(const z of [p,q])m.rod(z,site(z,0,.92),.045,riel);
        m.rod(site(p,0,.92),site(q,0,.92),.048,riel);m.rod(site(p,0,.5),site(q,0,.5),.03,riel);
      }
    }
    if(gate&&(s.tier===2?n===s.rows.length-4:n===0)){
      const p=site(a,1.86,0,-.35,angle);
      for(const k of [-1,1])m.solid(site(p,k*1.02,0,-.9,angle),.14,2.5,2.1,angle,0xaaa79e,'hormigon');
      m.solid(site(p,0,2.42,-.9,angle),2.2,.2,2.1,angle,0xaaa79e,'hormigon');m.panel(site(p,0,1.2,-1.8,angle),1.95,2.4,.08,angle,0x15181d);
      m.panel(site(p,0,2.38,-1,angle),.9,.04,.5,angle,0xfff2d8);m.glow.push(site(p,0,2.2,-.6,angle));
      m.sign(site(p,0,2.62,.17,angle),1.5,.34,angle,s.code.toUpperCase()+'  →',"#eafff0",'#0d6b4a',.8);
    }
    if(s.press){m.panel(site(between(a,b,.5),0,.72,.1,angle),width-.4,.05,.5,angle,0xa9835a,0,'madera');for(let x=1;x<width-.6;x+=1.1)m.panel(site(a,x,.86,.05,angle),.5,.3,.03,angle,0x101318)}
  }
  if(!seats.length)return;
  /* Butacas y público por zonas: cada zona cambia de detalle según la distancia. */
  butacas||(butacas={ultra:butaca(2),high:butaca(1),low:butaca(0)});
  const people=espectador(),mat=materia('butaca'),zones=new Map(),home=[0x23407f,0xa82038,0xa82038,0x16264a,0x23407f,0xc5c7c9];
  const wear=[0x1b2436,0x2b2d33,0x565b63,0xa9adb0,0x6d2530,0x31456b,0x4a3b32,0xcfc9bd,0x3e5142,0x111316];
  for(const seat of seats){
    const key=seat.row.s.tier+'/'+(seat.row.s.index>>1);
    if(!zones.has(key))zones.set(key,[]);zones.get(key).push(seat);
  }
  const c=new THREE.Color();
  for(const list of zones.values()){
    const mid=list.reduce((s,v)=>s.map((q,i)=>q+v.p[i]/list.length),[0,0,0]);
    const shell=m.instances(butacas.low,mat,list.length);let here=[];
    list.forEach((seat,i)=>{
      const {p,angle,row:r}=seat,{tier,index:q}=r.s,red=tier===4?q%6===0:q%3===0,lado=tier===1&&(q<3||q>21||Math.abs(q-12)<3);
      // Colores por sectores, como en el visor de localidades del club: uno rojo de cada tres y los retráctiles en azul claro y carmesí.
      const col=year<1998?(q%3?0x2f7099:0xc24c2d):lado?(red?0xb3273c:0x3f86b4):red?(tier===1?0x9a2029:0xcc4a34):0x34509f;
      const w=clamp((r.width-r.margin-.10)/r.places.length-.03,.31,.47);
      m.put(shell,i,site(p,0,.0,.0,angle),[w,1,1],angle,col,.93+.12*m.rand());
      if(m.rand()<.94)here.push([seat,w]);
    });
    const crowd=m.instances(people.low,people.mat,here.length,m.public),trait=new Float32Array(here.length*2);
    here.forEach(([{p,angle,row:r},w],i)=>{
      const h=.93+.14*m.rand(),fan=m.rand()<(r.s.tier===1?.35:.58),tones=fan?home:wear;
      m.put(crowd,i,site(p,(m.rand()-.5)*.05,.0,.02+(m.rand()-.5)*.05,angle),[h*Math.min(1,w/.43),h,h],angle+(m.rand()-.5)*.34,tones[Math.floor(m.rand()*tones.length)],.75+.45*m.rand());
      trait[i*2]=m.rand();trait[i*2+1]=m.rand();
    });
    const rasgo=new THREE.InstancedBufferAttribute(trait,2);
    m.lods.push({mesh:shell,sitios:list,at:new THREE.Vector3(...mid),ultra:butacas.ultra,high:butacas.high,low:butacas.low});
    const pair={};for(const k of ['high','low','lejos']){const g=people[k].clone();g.setAttribute('rasgo',rasgo);m.assets.add(g);pair[k]=g}
    crowd.geometry=pair.low;m.lods.push({mesh:crowd,gente:true,at:new THREE.Vector3(...mid),...pair});
  }
}
/* Cuarto nivel: vanos entre las torres, con paredes azules, lonas y los pilares de corten a la vista. */
function vanos(m,epoch,level){
  const year=epoch.year,half=.76*TAU/24;
  for(let i=0;i<12;i++){
    const mid=i*TAU/12;m.target(m.inner,'panel');
    for(const s of [-1,1]){
      const a=mid+s*(half+.016);
      m.quad(polar(46,a,17),polar(56.2,a,17),polar(56.2,a,31),polar(46,a,28.4),0x41708f,.95);
      // Antepecho de hormigón con su línea de luz.
      for(let k=0;k<7;k++){const u=39.6+k*1.75,y=17.6+k*1.17;m.solid(polar(u+.8,a,y-1),.24,1.75,1.8,-a,0xaaa59a,'hormigon')}
      m.panel(polar(42.6,a+s*.006,18.2),.06,.07,3.4,-a,0xfff1d2);m.glow.push(polar(42.6,a+s*.01,18.2));
    }
    m.ring(56.2,24,56.2,31,0x3a6582,8,1,'panel',false,mid-half-.02,mid+half+.02);
    m.ring(53.4,26.55,56.2,26.55,0x8d8a82,8,1,'hormigon',false,mid-half,mid+half);
    const top=polar(54.2,mid,26.55);m.rod(top,site(top,0,4.4),.5,0xc9c5ba,'hormigon');
    for(const k of [-.6,.6]){const p=polar(53.6,mid+k*half,26.55);m.rail(site(p,-4,0,0,-mid-k*half),site(p,4,0,0,-mid-k*half),.95,2)}
    m.flush();
  }
  TORRES.forEach((a,i)=>{
    const face=Math.PI-a;m.target(m.inner,'corten');
    m.fin([[47,17.4],[46.6,21],[51.6,31],[56.5,31],[56.5,17.4]],a,()=>4.3,0x7d5042,'corten',.85);
    m.target(m.inner,'hormigon');
    for(const s of [-2.75,2.75])m.solid(site(polar(45.6,a),s,16.2,0,-a),.5,5.4,7.4,-a,0xb5b0a4);
    m.solid(site(polar(42.2,a),0,16.2,0,-a),5.6,1.4,.3,-a,0xb5b0a4);
    m.quad(site(polar(46.4,a),-2.5,16.6,0,-a),site(polar(46.4,a),2.5,16.6,0,-a),site(polar(46.4,a),2.5,19.3,0,-a),site(polar(46.4,a),-2.5,19.3,0,-a),0xd8c7a4,1,'liso');
    for(const s of [-1.1,1.1])m.panel(site(polar(46.35,a),s,17.7,0,-a),1.5,2.2,.1,face,0x2c3238);
    m.panel(polar(45.4,a,19.5),4.4,.12,.3,-a,0xfff0cf);m.glow.push(polar(45,a,19.3));
    const flag=polar(45.9,a,22.4),final=year===2019,copy=final?['FINAL\nFOUR','2019']:['BKN','1959'];
    m.sign(flag,3.5,4,face,copy[i%2],'#f9f2dc',final?(i%2?'#7a1c22':'#dc4d2a'):i%2?'#a51f39':'#17336b');
    m.rod(site(flag,-1.9,2.05,0,face),site(flag,1.9,2.05,0,face),.07,0x2a2c2e);
    m.flush();
  });
}
