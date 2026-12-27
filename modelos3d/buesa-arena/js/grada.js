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
    const count=[0,5,max===2?16:14,epoch.capacity===9018?10:12,13][tier];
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
          lo=i-1+j;hi=lo+1;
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
          const aisle=tier===4?(j?1.85:.18):tier===3&&split&&j?.25:1.04;
          const gate=(tier===2&&n>=count-4&&i%3===0)||(tier===4&&n<4&&j===1);
          const margin=aisle+(gate?1.65:0);
          const weight=press?0:Math.max(.5,width-margin-.14);
          const row={a,b,c,d,angle,n,s,margin,width,gate,rise,weight,places:[]};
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
function buildStands(m,epoch,layout){
  const {levels,rows,seats}=layout;
  for(const level of levels){
    const {tier,edge,count}=level;
    if(tier===3)m.ring(34,8.15,27,8.15,0x252636);
    if(tier===4)m.ring(42,16.35,37,16.35,0x262b35);
    for(const s of level.pieces){
      const first=s.rows[0],last=s.rows[count-1], {a,b,angle,width}=first;
      const fascia=tier===1?.26:tier===2?.48:1.4;
      const mid=between(a,b,.5), mark=site(mid,0,-fascia/2,.055,angle);
      m.panel(mid,width,fascia,.14,angle,0x243245,-fascia/2);
      if(tier>1){
        const copy=tier===2?'BASKONIA':s.press?t('PRENSA','PRENTSA'):s.code.toUpperCase();
        m.sign(mark,Math.min(width-.14,tier===2?3.5:2.55),fascia*.92,angle,copy,'#f8f6df',tier===2?'#142942':'#162238');
        if(tier>=3){
          if(tier===3){
            for(let x=.5;x<width;x+=1.25){
              const glass=site(a,x,-1.92,-.42,angle);
              m.panel(glass,1.14,1.25,.1,angle,x%3>1?0x6a655b:0x998365);
              m.panel(site(glass,0,.4,.06,angle),.92,.1,.05,angle,0xffdea6);
              m.panel(site(glass,0,-.27,.06,angle),1.1,.22,.05,angle,0x424044);
            }
          }
          const band=epoch.year===2019?'VITORIA-GASTEIZ   2019':epoch.year<2012?'TAU   CERÁMICA':'B A S K O N I A';
          for(const k of [-1,1])if(width>5.5)m.sign(site(mark,k*(width+2.6)/4,0,.01,angle),(width-2.85)/2,.72,angle,band,'#f7ecdb',s.index%3?'#1e4581':'#c0223e');
          m.rod(site(a,0,.69,0),site(b,0,.69,0),.044,0xb7c5c6);
          for(let x=0;x<width;x+=1.55){const p=between(a,b,x/width);m.rod(p,site(p,0,.69),.031,0x899da8)}
        }
      }
      m.quad(last.c,last.d,site(last.d,0,-last.d[1]),site(last.c,0,-last.c[1]),0x454954);
      if(tier===levels.length&&tier>1){
        const offset=tier===4?1.7:tier===3&&levels.length===4?1.6:2.6;
        const top=between(last.c,last.d,.5);
        m.panel(top,length(last.c,last.d)+.1,offset,.32,angle,0x313e4e,offset/2);
        m.panel(top,length(last.c,last.d)+.1,.16,.55,angle,0x879099,offset-.15);
      }
    }
  }
  for(const r of rows){
    const {a,b,c,d,angle,rise,gate,width,margin,n,s}=r;
    const u=site(c,0,-rise),v=site(d,0,-rise);
    const color=(s.tier===1?0x4d4d56:s.tier===4?0x303743:0x394252);
    m.quad(a,b,v,u,color);m.quad(u,v,d,c,0x222836);
    const f=margin/width;
    m.quad(site(a,0,.012),site(between(a,b,f),0,.012),site(between(u,v,f),0,.012),site(u,0,.012),0x868884);
    if(margin>1){
      if(n%3===1){
        const post=site(a,.12,.02,-.48,angle);
        m.rod(post,site(post,0,.8),.048,0xc0c6c6);
        m.rod(site(post,0,.64,.34,angle),site(post,0,1,-.38,angle),.056,0xe3dddd);
      }
      m.panel(site(a,.52,rise*.23,-.58,angle),.96,rise*.53,.39,angle,0xa7a49b);
      m.panel(site(a,.52,rise*.51,-.4,angle),.94,.035,.045,angle,0xe3c362);
    }
    if(gate&&(s.tier===2?n===s.rows.length-4:n===0)){
      const p=site(a,1.7,1.18,-.25,angle);
      m.panel(p,1.95,2.4,.15,angle,0x101523);
      m.sign(site(p,0,1.04,.10,angle),.86,.27,angle,'↗  '+s.code,'#edffee','#14604c');
      for(const k of [-1,1])m.panel(site(p,k*1.04,0,-1.12,angle),.15,2.55,2.45,angle,0x717887);
    }
    if(s.press)m.panel(site(between(a,b,.5),0,.68,-.33,angle),width-.4,.11,.45,angle,0x9a8b7b);
  }
  if(!seats.length)return;
  // Color y sombras por butaca. Cuatro mallas instanciadas en lugar de miles de llamadas.
  const back=m.instances('back',seats.length),pad=m.instances('box',seats.length);
  const fans=m.instances('body',seats.length,true),heads=m.instances('head',seats.length,true);
  const clothes=[0x304c85,0xb83248,0xb42b43,0x20345e,0x304871,0x132344,0x303643,0xb5b7ba,0x929699];
  for(const seat of seats){
    const {p,angle,row:r,id}=seat;
    const red=(r.s.tier===1||r.s.tier===2&&r.n<4||r.s.tier>=3&&(r.n%6===0||r.s.index%6===0));
    const col=epoch.year<1998?(r.s.index%3?0x38729c:0xc85336):red?0xb92f42:0x345285;
    const brightness=(1.03-r.s.tier*.061)*(.86+.20*m.rand());
    const w=clamp((r.width-r.margin-.10)/r.places.length-.042,.31,.485);
    m.put(back,id,site(p,0,.675,-.15,angle),[w,.51,.096],angle,col,brightness,-.115);
    m.put(pad,id,site(p,0,.44,.03,angle),[w,.115,.39],angle,col,brightness*.8);
    const h=.95+.2*m.rand(),shirt=clothes[Math.floor(m.rand()*clothes.length)];
    m.put(fans,id,site(p,0,.77,.055,angle),[w*.96,.61*h,.32],angle,shirt,brightness);
    m.put(heads,id,site(p,0,1.184*h,.073,angle),[.207,.26,.23],angle,[0xb88564,0xd7ac89,0x654130,0x403631][id%4],brightness);
  }
}
