/* Local axes in metres, +X towards Cervantes and +Z towards Preferente.
 * ENE corner fillets follow the footprint of the 2026 geoEuskadi crop.
 * Grading, risers, tunnels and details are visual estimates, not CAD. */
function estadioActual({hd,add,mat,seats,solids,co,si,roof,crowd,pick,rand,local,pt,face,plane,panel,box,beam,tint,finish,label,west}){
  const zinc=0xb3c0c7,steel=0x80939f,navy=0x112645,ink=0x263244,white=0xf5f8fa,cement=0xb5b2ab,blue=0x1644a2,alum=0xdae0e2;
  const uv=[.003,.003,.997,.997],R=.817,H=.442;
  const quad=(p,q,r,s,c)=>face(p,q,r,s,c);
  const tie=(a,b,r,c)=>beam(...a,...b,r,c);
  const rail=(x,u,y,z,h=.95)=>mat(3,()=>{
    for(let n=0;n<3;n++)beam(x,y+h-n*.31,z,u,y+h-n*.31,z,n?.017:.029,zinc);
    const count=Math.ceil((u-x)/1.77);
    for(let j=0;j<=count;j++)box(mix(x,u,j/count),y+h/2,z,.05,h,.051,steel)
  });
  // White seats form two distinct lines in Preferente. Each block below
  // is a seating pattern, not a surface with text pasted over it.
  const letters={
    D:'11110/10001/10001/10001/10001/10001/11110',E:'11111/10000/10000/11110/10000/10000/11111',
    P:'11110/10001/10001/11110/10000/10000/10000',O:'01110/10001/10001/10001/10001/10001/01110',
    R:'11110/10001/10001/11110/10100/10010/10001',T:'11111/11111/00100/00100/00100/00100/00100',
    I:'11111/00100/00100/00100/00100/00100/11111',V:'10001/10001/10001/10001/01010/01010/00100',
    A:'00100/01110/01010/10001/11111/10001/10001',L:'10000/10000/10000/10000/10000/10000/11111',
    S:'01111/11000/11000/01110/00011/00011/11110',
    1:'00110/01110/10110/00110/00110/00110/00110',9:'01110/11011/11011/01111/00011/00011/01110',
    2:'01110/10011/00011/00110/01100/11000/11111'
  };
  for(let l in letters)letters[l]=letters[l].split('/');
  function glyph(word,x,w,row){
    const c=Math.floor(x/w+word.length/2),px=Math.floor(((x/w+word.length/2-c)-.181)*7.84);
    return c>=0&&c<word.length&&px>=0&&px<5&&letters[word[c]][row]?.[px]==='1'
  }
  function isWhite(i,x,j){
    if(i===0&&j>=16&&j<=25)return glyph('DEPORTIVO',-x,10.05,Math.floor((25-j)*.7));
    if(i===0&&j<8)return glyph('ALAVES',-x,10.6,Math.floor((7-j)*.875));
    if(i===3&&j<8)return glyph('1921',-x,10.15,Math.floor((7-j)*.875));
    return false
  }
  function chair(x,y,z,a,pale){
    const c=pale?pick([0xf2f4f5,0xeceff1,0xf6f7f8]):pick([0x2a64d6,0x2d69dc,0x275fcd,0x316fe2,0x2b66d8,0x3673e4]);
    seats.push(x,y,z,a,c);if(hd)return;
    local(a,x,z);finish(15,()=>face(pt(.23,y+.77,.26),pt(.24,y+.26,.13),pt(-.24,y+.26,.13),pt(-.23,y+.77,.26),c,uv));local()
  }
  let facingYaw=0;
  function seat(x,y,z,pale,top){
    if(hd){const p=pt(x,y,z);chair(p[0],p[1],p[2],facingYaw,pale);return}
    let paint=pale?0xfffffc:pick([0x2864c5,0x2965cb,0x265ebe,0x2363c1,0x265ec1,0x336ccb]);
    paint=tint(paint,top?1.245-Math.max(0,y-6)*.05:1.22);
    // Moulded seat, lip and inclined back with a rounded alpha silhouette.
    finish(15,()=>face(pt(x+.238,y+.771,z+.263),pt(x+.243,y+.265,z+.137),pt(x-.243,y+.265,z+.137),pt(x-.238,y+.771,z+.263),paint,uv));
    finish(16,()=>face(pt(x+.242,y+.313,z+.148),pt(x+.242,y+.284,z-.264),pt(x-.242,y+.284,z-.264),pt(x-.242,y+.313,z+.148),paint,uv,1.08));
    panel(x,y+.258,z-.252,.435,.062,tint(paint,.66),null,-1);
  }
  // ---- Envelope, after photographs of each façade -------------------------
  const BLO=12.86,BHI=18.72,SHI=20.35;
  const alu=0xb9bcbf,frame=0xd3d8da,beige=0xcfc6b4,blueCol=0x3f8fc9,door=0x9aa6b1;
  const facing=(x0,x1,y0,y1,z,c,k)=>mat(k,()=>quad(pt(x0,y1,z),pt(x0,y0,z),pt(x1,y0,z),pt(x1,y1,z),c));
  const slab=(k,x,y,z,w,h,d,c)=>mat(k,()=>box(x,y,z,w,h,d,c));
  // Corrugated cladding with folded capping, corner trims and panel joints.
  function clad(x0,x1,y0,y1,z,depth=.34){
    const m=(x0+x1)/2,w=x1-x0;
    facing(x0,x1,y0,y1,z,alu,1);facing(x0,x1,y0,y1,z-depth,0x7c8387,0);
    slab(3,m,y1+.045,z-depth/2,w,.09,depth+.09,frame);slab(3,m,y0-.03,z-depth/2,w,.06,depth+.05,0x9aa0a4);
    for(const s of [-1,1])mat(1,()=>quad(pt(s<0?x0:x1,y0,z),pt(s<0?x0:x1,y1,z),pt(s<0?x0:x1,y1,z-depth),pt(s<0?x0:x1,y0,z-depth),alu));
    const n=Math.max(1,Math.round(w/6));
    for(let i=1;i<n;i++)slab(3,x0+i*w/n,(y0+y1)/2,z+.012,.032,y1-y0,.02,0x8d9396);
  }
  // Ribbon windows: deep lacquered frame, sill and one pane per bay.
  function ribbon(x0,x1,y0,y1,z,n,pane=0x6f8d99){
    const w=(x1-x0)/n;
    slab(3,(x0+x1)/2,y0-.05,z+.05,x1-x0+.12,.1,.2,frame);slab(3,(x0+x1)/2,y1+.05,z+.05,x1-x0+.12,.1,.2,frame);
    facing(x0,x1,y0,y1,z-.13,pane,2);
    for(let i=0;i<=n;i++)slab(3,x0+i*w,(y0+y1)/2,z,.13,y1-y0,.22,frame)
  }
  let openings=[];
  // Sloping precast beam below the terrace, with its column and nose.
  function raker(x,F,B,top=true,pipe=false,color=beige,corto=false){
    const free=openings.some(k=>Math.abs(k-x)<2.4),from=free?15.1:9.4;
    const lo=F+from*R,yo=.79+from*H-.62,hi=corto?F+17.4:B+.72,yh=yo+(hi-lo)*H/R;
    const pts=[[lo,yo],[hi,yh],[hi,yh-.62],[hi-.55,yh-1.52],[lo,yo-1.12]],t=.21;
    mat(4,()=>{
      for(const s of [-1,1]){const q=pts.map(([z,y])=>pt(x+s*t,y,z));quad(q[0],q[1],q[2],q[3],color);quad(q[0],q[3],q[4],null,color)}
      for(let i=1;i<5;i++){const a=pts[i],b=pts[(i+1)%5];quad(pt(x-t,a[1],a[0]),pt(x-t,b[1],b[0]),pt(x+t,b[1],b[0]),pt(x+t,a[1],a[0]),color)}
      const cz=B-.62,cy=corto?10.1:yo+(cz-lo)*H/R-1;
      if(corto)box(x,9.75,F+21,.42,.6,7.2,color);
      box(x,cy/2,cz,.52,cy,.62,color);
      if(!free)box(x,2.4,F+13.2*R,.46,4.8,.5,color)
    });
    if(pipe){beam(x+.12,13.25,B+.5,x+.12,11.35,B-.16,.085,0xcfd3d4);beam(x+.12,11.35,B-.16,x+.12,4.2,B-.16,.085,0xcfd3d4)}
  }
  function gallery(x0,x1,F,B){
    // Concourse beneath the seats: slab, rear wall, doors and wayfinding.
    const m=(x0+x1)/2,w=x1-x0,z=F+15.4*R;
    mat(4,()=>{plane(m,.1,(z+B)/2+.6,w,B-z+1.6,0x8f8f8b);box(m,3.55,z,w,6.9,.24,0xb9b3a6);box(m,8.85,B-.6,w,.48,.28,beige)});
    for(let x=x0+3;x<x1-1;x+=7.4){
      slab(3,x,1.25,z+.15,1.9,2.3,.08,0x3a4653);slab(3,x,2.85,z+.17,2.3,.42,.06,0x1b3a86);
      if(x+3.5<x1){slab(3,x+3.5,1.6,z+.15,2.7,1.7,.08,0x59646e);slab(3,x+3.5,2.52,z+.3,2.9,.1,.42,frame)}
      slab(5,x+1.7,6.1,B-.95,1.25,.09,.16,0xfff3d8)
    }
  }
  function signal(x,y,z,w,h,key,bg,lines,fg='#ffffff',dir=1){
    const px=Math.min(640,Math.round(w*110)),py=Math.max(24,Math.round(px*h/w));
    const uv=letrero(key+bg+px,px,py,(g,W,D)=>{
      g.fillStyle=bg;g.fillRect(-4,-4,W+8,D+8);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
      const n=lines.length;lines.forEach((t,i)=>{
        let s=D/n*.74;g.font='800 '+s+'px "Barlow",Arial,sans-serif';const m=g.measureText(t).width;
        if(m>W*.9)g.font='800 '+s*W*.9/m+'px "Barlow",Arial,sans-serif';
        g.fillText(t,W/2,D*(i+.54)/n)})
    });
    panel(x,y,z,w,h,white,uv,dir)
  }
  // Abstract painted panels in the club colours. The real murals portray
  // people and are signed works, so only their palette is suggested here.
  function mural(x,y,z,w,h,seed){
    seed%=12;const uv=letrero('mural'+seed+(w/h).toFixed(1),Math.round(88*w),Math.round(88*h),(g,W,D)=>{
      const tones=['#0f2d6e','#1b4fae','#2f86cc','#6cb7e4','#dfe6ea','#76838f','#0b1c44'];
      g.fillStyle=tones[seed%3];g.fillRect(0,0,W,D);
      let q=seed*7919+13;const r=()=>(q=(q*48271)%2147483647)/2147483647;
      for(let i=0;i<9;i++){g.fillStyle=tones[Math.floor(r()*7)];g.fillRect(r()*W-40,r()*D-20,60+r()*130,30+r()*80)}
      g.lineWidth=D*.07;g.strokeStyle='#eef3f6';g.beginPath();g.arc(W*(.3+.4*r()),D*(.6+.5*r()),D*(.5+.35*r()),0,7);g.stroke();
      for(let i=0;i<3;i++){g.fillStyle=i%2?'#ffffff':'#1746a0';const X=W*(.1+.7*r());g.beginPath();g.moveTo(X,D);g.lineTo(X+30,D);g.lineTo(X+130,0);g.lineTo(X+100,0);g.fill()}
      if(seed%3===0){g.fillStyle='#fff';g.font='800 '+D*.42+'px "Barlow",Arial';g.textAlign='center';g.fillText(['ALAVÉS','GLORIOSO','1921','MENDI'][seed/3%4|0],W/2,D*.66)}
    });
    panel(x,y,z,w,h,white,uv)
  }
  // Raised lacquered letters, built from strokes in a 4 x 6 grid.
  const strokes={M:[[0,0,0,6],[0,6,2,2.4],[2,2.4,4,6],[4,6,4,0]],E:[[0,0,0,6],[0,6,3.4,6],[0,3.1,3,3.1],[0,0,3.4,0]],N:[[0,0,0,6],[0,6,3.8,0],[3.8,0,3.8,6]],
    D:[[0,0,0,6],[0,6,2,6],[2,6,3.5,4.6],[3.5,4.6,3.5,1.4],[3.5,1.4,2,0],[2,0,0,0]],I:[[1.4,0,1.4,6]],Z:[[0,6,3.6,6],[3.6,6,0,0],[0,0,3.6,0]],
    O:[[1.2,0,0,1.4],[0,1.4,0,4.6],[0,4.6,1.2,6],[1.2,6,2.8,6],[2.8,6,4,4.6],[4,4.6,4,1.4],[4,1.4,2.8,0],[2.8,0,1.2,0]],
    R:[[0,0,0,6],[0,6,2.3,6],[2.3,6,3.4,5.2],[3.4,5.2,3.4,3.9],[3.4,3.9,2.3,3.1],[2.3,3.1,0,3.1],[1.7,3.1,3.6,0]],T:[[0,6,4,6],[2,6,2,0]],A:[[0,0,2,6],[2,6,4,0],[.75,2,3.25,2]]};
  function raised(word,x,y,z,size,c){
    const k=size/6;let u=x-(word.length*5.35-1.2)*k/2;
    for(const ch of word){
      for(const [a,b,d,e] of strokes[ch]){
        const X=d-a,Y=e-b,l=Math.hypot(X,Y),nx=-Y/l*.36,ny=X/l*.36,ex=X/l*.33,ey=Y/l*.33;
        const p=(s,t,h)=>pt(u+((s?d+ex:a-ex)+t*nx)*k,y+((s?e+ey:b-ey)+t*ny)*k,z+h);
        mat(3,()=>{quad(p(0,1,.16),p(0,-1,.16),p(1,-1,.16),p(1,1,.16),c);
          for(const t of [-1,1])quad(p(0,t,0),p(0,t,.16),p(1,t,.16),p(1,t,0),tint(c,.8));
          for(const s of [0,1])quad(p(s,1,0),p(s,1,.16),p(s,-1,.16),p(s,-1,0),tint(c,.8))})
      }
      u+=(ch==='I'?3.4:5.35)*k
    }
  }
  function office(x0,x1,B){
    // Curved-corner offices continue a few metres into the straight side.
    const z=B+1.05,n=Math.round((x1-x0)/2.05),m=(x0+x1)/2,w=x1-x0;
    clad(x0,x1,3.95,5.7,z);clad(x0,x1,7.35,8.95,z);clad(x0,x1,10.6,11.7,z);
    ribbon(x0+.12,x1-.5,5.75,7.3,z,n);ribbon(x0+.12,x1-.5,9,10.55,z,n);
    mat(4,()=>box(m,11.72,z-1.6,w,.16,3.2,0x9b9d9d));
    for(const x of [x0,x1])facing(x,x,0,0,z,alu,1);
    mat(1,()=>{for(const x of [x0,x1])quad(pt(x,11.7,z),pt(x,3.95,z),pt(x,3.95,z-6),pt(x,11.7,z-6),alu)});
    slab(0,m,3.9,z-2.2,w,.1,4.4,0xc9c6bd)
  }
  function fence(x0,x1,z,n){
    const w=(x1-x0)/n;
    for(let i=0;i<n;i++){
      const x=x0+(i+.5)*w;slab(3,x,1.76,z,w-.03,3.5,.1,tint(door,.95+rand()*.09));
      for(const h of [.6,2.9])slab(3,x-w/2+.06,h,z+.07,.07,.2,.05,0x55606a)
    }
    slab(3,(x0+x1)/2,3.55,z,x1-x0+.1,.13,.26,0xb7c0c6)
  }
  function cabin(x,w,z,d,paint=-1){
    // Steel kiosks and gates in front of Cervantes.
    slab(3,x,1.76,z-d/2,w,3.52,d,tint(door,1.03));slab(3,x,3.58,z-d/2,w+.14,.12,d+.14,0xc3cacf);
    const n=Math.round(w/1.4);
    for(let i=1;i<n;i++)slab(3,x-w/2+i*w/n,1.74,z+.01,.025,3.4,.03,0x6d7781);
    if(paint>=0)mural(x,1.72,z+.045,w-.3,3.3,paint);
    solidAt(x,z-d/2,w/2,d/2)
  }
  function solidAt(x,z,w,d){const p=pt(x,0,z);solids.push([p[0],p[2],w+.45,d+.45,Math.round(co()),Math.round(si())])}
  function bars(x0,x1,z,h=2.3,y=0){
    slab(3,(x0+x1)/2,y+h,z,x1-x0,.06,.06,0x6b7780);slab(3,(x0+x1)/2,y+.14,z,x1-x0,.05,.05,0x6b7780);
    for(let x=x0;x<=x1;x+=.2)mat(3,()=>panel(x,y+h/2,z,.05,h,0x7a868f))
  }
  function band(x0,x1,z,lo=BLO,hi=BHI){clad(x0,x1,lo,hi,z);
    // Gutter and flashing between parapet and roof sheet.
    slab(3,(x0+x1)/2,hi-.52,z-.62,x1-x0,.08,.9,0x7f8b92)}
  function shell(i,W,B){
    const F=i%2?58:39,z=B+1.05;
    if(i!==2)band(-W/2,W/2,z);
    if(i===1){
      // Cervantes: open colonnade, kiosks and folding steel gates.
      for(let j=0;j<=15;j++){const x=-W/2+j*W/15;raker(x,F,B,true,j%3===1)}
      gallery(-29,W/2,F,B);office(-W/2,-28.4,B);
      signal(-32,4.62,z+.1,6.4,.84,'tienda','#2450ad',['TIENDA OFICIAL · DENDA OFIZIALA']);
      mat(4,()=>box(-32.7,1.95,B-1.5,8.6,3.9,.2,0xd8d5cb));
      for(let j=0;j<4;j++){const x=-35.6+j*2;slab(3,x,1.45,B-1.36,1.75,2.7,.08,0x5a2c22);facing(x-.76,x+.76,.25,2.68,B-1.3,j%2?0x35464a:0x4c6a70,2)}
      for(const x of [-36.6,-32.8,-28.9])slab(4,x,1.95,z-.35,.26,3.9,.26,0xd5d3cc);
      const g=B+6.6;
      cabin(-24.5,3.4,g+1.4,3.6);cabin(-19.6,3.8,g+1.2,3.4);
      fence(-17.5,-13.4,g,4);
      slab(3,-11.3,3.2,g+.05,4.2,.9,.3,0x1f4fa8);signal(-11.3,3.2,g+.22,4.1,.86,'p1','#1f4fa8',['1  ATEA · PUERTA']);bars(-13.4,-9.2,g,2.7);
      cabin(-6.2,5.6,g+1.6,4.2,1);fence(-3.2,6.4,g,8);cabin(9.4,6,g+1.1,3.6,3);fence(12.4,20.6,g,7);
      slab(3,22.8,3.2,g+.05,4.2,.9,.3,0x1f4fa8);signal(22.8,3.2,g+.22,4.1,.86,'p2','#1f4fa8',['2  ATEA · PUERTA']);bars(20.6,25,g,2.7);
      cabin(29,8,g+1.3,3.4,6);
      signal(29,4.05,g+1.24,3.8,.76,'vip','#1f4fa8',['PALCOS · VIP · PRENSA','PALKOAK · VIP · PRENTSA']);
      fence(33,38,g,4);solidAt(2,g,36,.25)
    }else if(i===0){
      // Preferente: two storeys of curtain walling above folding doors.
      const n=18,s=W/n;
      for(let j=0;j<=n;j++)raker(j*s-W/2,F,B,true,j%4===2);
      gallery(-W/2,W/2,F,B);
      for(let j=0;j<n;j++){
        const x=(j+.5)*s-W/2;
        mat(4,()=>{box(x-s/2,1.95,B+.55,.42,3.9,.62,beige);box(x,3.82,B+.6,s,.34,1.5,beige)});
        for(let k=0;k<6;k++)slab(3,x+(k-2.5)*(s-.5)/6,1.8,B+.28,(s-.5)/6-.03,3.55,.09,tint(0xc3c7c9,.95+.07*rand()));
        if(j%4===1){slab(3,x,3.42,B+.38,2.5,.55,.08,0x17377f);signal(x,3.42,B+.43,2.4,.5,'ap'+j,'#17377f',[(3+(j-1)/4)+'  ATEA · PUERTA'])}
      }
      const X=W/2-3.2,zg=B+1.75;
      slab(3,0,4.28,zg-.75,2*X,.16,1.6,frame);slab(3,0,11.02,zg-.75,2*X,.16,1.6,frame);
      for(const a of [-1,1])mat(3,()=>quad(pt(a*X,4.3,zg),pt(a*X,11,zg),pt(a*X,11,B-.3),pt(a*X,4.3,B-.3),frame));
      const N=36,w=2*X/N;
      facing(-X,X,4.35,10.95,zg-.09,0x86a6a4,2);
      for(let j=0;j<N;j++){
        const x=-X+(j+.5)*w,narrow=j%3===2;
        slab(3,x-w/2,7.66,zg,.075,6.64,.13,frame);
        if(narrow)slab(3,x+.32,9.45,zg,.06,3,.1,frame);
        // Alternating lacquered spandrels at floor level.
        slab(3,x,j%2?7.42:4.68,zg-.03,w-.08,.58,.1,0x343f95);
        slab(3,x,j%2?4.95:7.74,zg,w,.055,.1,frame);slab(3,x,7.1,zg,w,.055,.1,frame)
      }
      slab(3,X,7.66,zg,.075,6.64,.13,frame);
      raised('MENDIZORROTZA',4,14.72,z+.02,2.2,0x26389a);
      // Simplified club flag beside the name.
      const b=-14.6;mat(3,()=>{box(b,15.7,z+.1,.12,3,.12,0x26389a);
        for(let k=0;k<3;k++)quad(pt(b+.1,17-k*.5,z+.12),pt(b+.1,16.5-k*.5,z+.12),pt(b+2.5-Math.abs(k-1)*.28,16.18-k*.18,z+.12),pt(b+2.5-Math.abs(k-1)*.28,16.52-k*.18,z+.12),k===1?0xf5f7f8:0x26389a)});
    }else if(i===3){
      // Polideportivo: braced glazing, travertine core and painted base.
      for(let j=0;j<=15;j++)raker(j*W/15-W/2,F,B,true,j%3===2);
      gallery(-W/2,27,F,B);office(28.4,W/2,B);
      const glass=(x0,x1,n)=>{
        const zg=B+1.35,w=(x1-x0)/n;
        slab(3,(x0+x1)/2,4.12,zg-.8,x1-x0,.2,1.7,frame);slab(3,(x0+x1)/2,11.3,zg-.8,x1-x0,.16,1.7,frame);slab(3,(x0+x1)/2,7.7,zg,x1-x0,.13,.12,frame);
        facing(x0,x1,4.2,11.25,zg-.04,0x86abb2,2);
        for(let k=0;k<=n;k++)slab(3,x0+k*w,7.7,zg+.02,k%3?.035:.1,7.1,.07,frame);
        for(let k=0;k<n;k+=3)for(const y of [4.3,7.75])for(const s of [0,1])
          beam(x0+(k+s*1.5)*w,s?y+3.35:y,zg-.2,x0+(k+1.5+s*1.5)*w,s?y:y+3.35,zg-.2,.055,0x5a6a72);
      };
      glass(-W/2+.4,-15.2,21);glass(-6.4,27.4,33);
      mat(4,()=>{box(-10.8,5.85,B+.9,8.4,11.7,4.4,0xd9d2c5);for(let y=.9;y<11.6;y+=.9)box(-10.8,y,B+3.11,8.42,.025,.03,0xa69f93)});
      slab(3,-8.9,1.2,B+3.12,1.3,2.4,.08,0x707c84);
      const zo=B+1.62;mat(3,()=>{quad(pt(-2.6,11.9,zo),pt(-2.6,4.2,zo),pt(3.4,4.2,zo),pt(.6,11.9,zo),0xd98a1e);quad(pt(1.6,11.4,zo),pt(4.2,6.6,zo),pt(4.6,7.6,zo),pt(2.9,11.4,zo),0xd98a1e)});
      for(let j=0;j<13;j++){
        const x=-W/2+j*5;if(x>27||x>-15.4&&x<-6.2)continue;
        slab(3,x+.25,2.05,B+.9,.62,4.1,.7,blueCol);mural(x+2.7,1.95,B+.46,4.2,3.3,j+2)
      }
      signal(-33.9,3.72,B+1.3,4.2,.62,'p8','#1f4fa8',['8  ATEA · PUERTA'])
    }else{
      // Principal: taller parapet with a continuous strip of press windows.
      clad(-W/2,W/2,BLO-.7,16.75,z);clad(-W/2,W/2,18.25,SHI,z);ribbon(-W/2,W/2,16.8,18.2,z,86,0x5f7d8a);
      slab(3,0,SHI-.6,z-.62,W,.08,.9,0x7f8b92);
      const n=20,s=W/n;
      for(let j=0;j<=n;j++)raker(j*s-W/2,F,B,true,j%4===1,beige,Math.abs(j*s-W/2)<17.9);
      gallery(-W/2,W/2,F,B);
      mat(4,()=>box(0,4.2,B+.3,W,.42,1.7,0xc8c2b5));
      for(let j=0;j<n;j++){
        const x=(j+.5)*s-W/2;
        if(j%5===2)for(let k=0;k<8;k++)slab(3,x+(k-3.5)*.62,1.95,B+.2,.045,3.8,.05,0x7f8c95);
        else for(let k=0;k<5;k++)slab(3,x+(k-2)*(s-.6)/5,1.95,B+.2,(s-.6)/5-.03,3.85,.1,tint(0xaeb8bf,.94+.08*rand()));
        facing(x-s/2+.2,x+s/2-.2,4.6,7.9,B-.1,0x7598a0,2);slab(3,x,6.2,B,.07,3.3,.1,frame);slab(3,x,7.95,B,s,.12,.2,frame)
      }
      // Fourteen private boxes above the seats, open to the pitch.
      const y0=13.72,y1=16.92,f0=B-5.95,f1=B-.42;
      slab(4,0,17.1,B-3.2,W,.36,6.2,0xb7b6b0);slab(3,0,13.4,B-3.2,W,.62,6.2,0x565e63);
      mat(12,()=>plane(0,y0,(f0+f1)/2,W,f1-f0,0x7d6b5c));mat(0,()=>plane(0,y1-.01,(f0+f1)/2,W,f1-f0,0x3a3c42));
      mat(24,()=>panel(0,(y0+y1)/2,f1,W,y1-y0,0x8d7f8a,null,-1));
      for(let k=0;k<=14;k++){const x=k*8-W/2;
        slab(3,x,(y0+y1)/2,f0,.14,y1-y0,.2,0x3b3d47);
        if(k<14||true)slab(3,x,(y0+y1)/2,(f0+f1)/2,.09,y1-y0,f1-f0,0xd9dee4);
        if(k===14)break;const c=x+4;
        slab(3,c,y1-.12,f0,8,.22,.16,0x3b3d47);slab(3,c,y0+1.08,f0,7.9,.06,.12,0xc6cbd0);
        mat(20,()=>panel(c,y0+.55,f0,7.8,1.0,0xbfe0e2,null,-1));
        // Bar table with three stools, sideboard, door and lounge chairs.
        slab(3,c,y0+1.02,f0+1.05,4,.05,.46,0x2e3038);for(const s of [-1.9,1.9])slab(3,c+s,y0+.5,f0+1.05,.07,1,.42,0x2e3038);
        for(const s of [-1.25,0,1.25]){slab(22,c+s,y0+.78,f0+1.62,.44,.09,.42,0xe9eaee);slab(22,c+s,y0+1.13,f0+1.85,.44,.62,.07,0xe9eaee);for(const q of [-1,1])for(const r of [-1,1])slab(3,c+s+q*.17,y0+.37,f0+1.62+r*.17,.03,.74,.03,0x2b2c33)}
        slab(3,x+7.55,y0+.42,f0+3.1,.62,.84,3.4,0xf0f0f2);slab(3,x+7.55,y0+.86,f0+3.1,.66,.04,3.44,0xd9dadf);
        slab(3,x+1.1,y0+1.1,f1-.04,1.0,2.2,.05,0xcdd2d8);
        for(const q of [0,1]){slab(22,x+3.1+q*1.5,y0+.32,f1-1,.78,.3,.74,0x2a3d6e);slab(22,x+3.1+q*1.5,y0+.68,f1-.68,.78,.55,.16,0x2a3d6e)}
        signal(c+.4,y0+2.35,f1-.06,2.6,.3,'palco'+k,'#23326b',['PALCO '+(k+1)],'#ffffff',-1);
        for(const q of [2,4,6])mat(5,()=>plane(x+q,y1-.02,f0+2.4,.16,.16,0xfff0d8))
      }
      // Directors' seats, three carpeted levels with upholstered chairs.
      const d0=F+17.85,rows=[[10.2,d0+.72],[10.42,d0+2.12],[10.64,d0+3.5]];
      for(const [y,z] of rows){mat(13,()=>{plane(0,y,z,36,1.44,0x24365f);panel(0,y-.11,z-.71,36,.22,0x1b2a4c,null,-1)});
        for(let k=0;k<54;k++){const x=(k+.5)*.655-17.7;if(Math.abs(x)<1||Math.abs(Math.abs(x)-9.2)<.7)continue;
          slab(22,x,y+.43,z+.02,.5,.13,.5,0x2b3f78);slab(22,x,y+.8,z+.3,.5,.72,.11,0x2b3f78);slab(3,x-.29,y+.42,z+.06,.06,.5,.46,0x16181f);slab(3,x,y+.18,z+.08,.1,.36,.3,0x16181f)}}
      mat(24,()=>panel(0,11.75,d0+4.3,36,2.6,0x5d4a55,null,-1));mat(24,()=>plane(0,12.98,d0+2.1,36,4.4,0x54506a));
      for(let k=-8;k<=8;k++)mat(5,()=>plane(k*2.1,12.965,d0+2.6,.14,.14,0xfff0d8));
      for(const s of [-1,1]){slab(4,s*18.05,11.6,d0+2.1,.2,2.9,4.4,0x4a4d58);mat(3,()=>cyl(s*6.1,10.2,d0+3.9,.42,2.8,0x1f2230,26))}
      signal(0,12.3,d0+4.26,9,.6,'honor','#4a3f55',['DEPORTIVO  ALAVÉS'],'#e9edf2',-1);
      slab(3,0,12.96,B-6.3,W,1.0,.21,0x2a62c4);
      for(let k=-2;k<=2;k++)signal(k*21,12.98,B-6.42,11,1.05,k%2?'gl':'da','#2a62c4',[k%2?'EL GLORIOSO':'DEPORTIVO ALAVÉS'],'#ffffff',-1)
    }
  }
  // Stairs, exits and the central concourse are cut out of the seat rows.
  function straight(i){
    const main=i===2,end=i%2,W=end?74:112,F=end?58:39,B=F+29*R;
    const steps=i===0?10:end?7:10,unit=W/steps;
    const access=i===0?[-45.2,-35.2,-15.08,15.08,35.2,45.2]:end?[-20.3,0,20.3]:[-44.8,-22.4,0,22.4,44.8];
    const stairs=i===3?[-30.45,-20.3,-10.15,0,10.15,20.3,30.45]:i===0?[-45.2,-35.2,-25.13,-15.08,-5.025,5.025,15.08,25.13,35.2,45.2]:
      Array.from({length:steps-1},(_,k)=>(k+1)*unit-W/2);
    local(i*PI/2);facingYaw=i*PI/2;
    for(let j=0;j<29;j++){
      let h=.79+j*H,z=F+(j+.5)*R;
      {
        // The six rows above the cross-aisle are cut at every entrance.
        if(main&&j>=22){mat(4,()=>{for(const q of [-1,1]){plane(q*37,h,z,38,R+.003,0x9b9a96);panel(q*37,h-.23,z-R/2,38,.46,0x787a7c,null,-1)}});continue}
        const holes=j>=9&&j<15?access:[],edges=[-W/2,...holes.flatMap(k=>[k-1.98,k+1.98]),W/2];
        mat(4,()=>{for(let q=0;q<edges.length;q+=2){const l=edges[q],r=edges[q+1];
          plane((l+r)/2,h,z,r-l,R+.003,j===8?0x8f918f:0x9b9a96);panel((l+r)/2,h-.23,z-R/2,r-l,.46,j===8?0x7f8386:0x787a7c,null,-1)}})
      }
      if(j!==8&&!(main&&j>=22)){
        let count=Math.floor(W/.517);
        for(let l=0;l<count;l++){
          const x=(l+.5)*W/count-W*.5;
          if((j>=8||i!==0)&&stairs.some(k=>Math.abs(k-x)<.735)||i===0&&j<8&&[0,10.6,21.2,31.8,42.4].some(k=>Math.abs(k-Math.abs(x))<.61)||j>=9&&j<15&&access.some(a=>Math.abs(a-x)<2.13)||main&&j<8&&Math.abs(x)<1.92||i===0&&j<8&&Math.abs(x)>51)continue;
          seat(x,h,z,isWhite(i,x,j),j>8)
        }
      }
      if(main&&j>=22)continue;
      for(let k of (j<8&&i===0?[-42.4,-31.8,-21.2,-10.6,0,10.6,21.2,31.8,42.4]:stairs)){
        if(j>=9&&j<15&&access.some(a=>Math.abs(k-a)<2.1))continue;
        mat(3,()=>{plane(k,h+.01,z+.186,1.35,.416,0x2d55a3);
        panel(k,h-.1,z-.405,1.366,.213,0x203d80,null,-1);
        plane(k,h-.193,z-.61,1.35,.413,0x3f5785);
        panel(k,h-.326,z-.816,1.35,.235,0x233d78,null,-1);
        plane(k,h+.018,z-.39,1.35,.065,0xcacfd2);
        plane(k,h-.188,z-.789,1.35,.05,0x949fa7);
        for(const q of [-1,1])plane(k+q*.66,h+.021,z+.186,.05,.416,0xd9c23c)})
      }
    }
    if(main){
      // Media and hospitality glazing sits behind a shorter upper tier.
      mat(4,()=>{for(const s of [-1,1])box(s*37,11.68,F+20.1,38,2.6,4.4,0x9c9b98);plane(0,10.17,F+20,36,4.6,0x8f8e8a)});
      for(const s of [-1,1])for(let a=0;a<3;a++)panel(s*(24.4+a*12.7),11.88,F+17.85,12.6,1.44,blue,null,-1);
      rail(-55.9,55.9,10.26,F+17.6,.89)
    }
    for(let k of access){
      const z=F+9*R;
      mat(4,()=>{for(const q of [-1,1])box(k+q*1.98,5.85,z+1.93,.2,2.73,3.86,0xa3a19b);box(k,7.12,z+1.93,4.13,.2,3.86,0xa3a19b)});
      mat(4,()=>plane(k,4.77,z+1.95,3.96,3.9,0x8f8e8a));mat(0,()=>{panel(k,5.9,z+3.8,3.8,2.6,0x1b1f25,null,-1);panel(k,5.75,z+3.77,2.3,2.2,0x3a4048,null,-1)});slab(5,k,6.95,z+1.4,1.3,.05,.12,0xf4f7ff);
      box(k,7.25,z+2,4.54,.22,4.21,0xc2c0ba);
      slab(3,k,7.41,z-.13,4.47,.79,.19,0x2459b8);
      box(k,7.81,z-.16,4.61,.083,.32,alum);
      signal(k,7.41,z-.235,3.1,.5,'vom','#2459b8',['IRTEERA · SALIDA'],'#ffffff',-1);
      box(k,4.67,z-.345,4.12,.21,.56,zinc);
      for(let d of [-1,1]){
        box(k+d*1.98,5.83,z-.21,.19,2.48,.46,cement);
        box(k+d*1.87,5.57,z-.362,.045,1.34,.04,alum)
      }
      for(let a of [-1,1]){
        beam(k+2.03*a,5.39,z-.43,k+2.03*a,8.06,z+4,.032,alum);
        box(k+2.03*a,5.02,z-.4,.058,.86,.06,zinc)
      }
    }
    openings=access;const span=main?W/2-1.9:W/2;
    for(let a of [-1,1]){
      box(a*(W/2-span/2),.65,F-.22,span,1.18,.27,0x7b838a);
      if(main)rail(a<0?-W/2:1.9,a<0?-1.9:W/2,1.19,F-.28,.61)
    }
    slab(3,0,4.22,F+8*R-.027,W,.84,.098,0xeef1f4);{const n=Math.round(W/7);for(let q=0;q<n;q++)signal((q-(n-1)/2)*W/n,4.24,F+8*R-.085,4.6,.5,q%2?'aup':'dep','#eef1f4',[q%2?'AUPA ALAVÉS':'DEPORTIVO ALAVÉS'],'#1f4fa8',-1)}
    box(0,4.72,F+8*R-.102,W,.108,.13,alum);
    for(let k of [-1,1])box(k*(W/2-.138),9.36,B-.42,.27,14.4,.61,steel);
    for(let x=-W/2;x<W/2-1;x+=8)rail(x,Math.min(x+8,W/2),4.54,F+8*R-.111,.69);
    shell(i,W,B);
    if(i===0)for(let a of [-1,1]){
      box(53.43*a,2.2,F-1,5.2,4.31,2,0xaaa79f);
      panel(53.43*a,2.11,F-2.022,4.58,3.87,0x13181e,null,-1);
      box(53.43*a,4.06,F-2.04,5.28,.88,.18,blue)
    }
    local()
  }
  // Inner opening about 114 x 77 m. Three sides carry pale blue steel sheet
  // over dark lattice girders. Principal has a translucent roof hung from
  // external masts. The end roofs lift only around the video boards.
  const fascia=0xdfe1e0,skin=0x86b3d2,deck=0x59636b,lattice=0x39444d;
  const sheet=(a,b,c,d,col,k,pa,pb,pc,pd)=>{
    // Two triangles with the rib coordinate carried in the paint slot.
    const r=((col>>16)&255),s=((col>>8)&255),t=col&255,u=q=>-2-(q+200);
    add(a,u(pa),-1-k,r,s,t);add(b,u(pb),-1-k,r,s,t);add(c,u(pc),-1-k,r,s,t);
    if(d){add(a,u(pa),-1-k,r,s,t);add(c,u(pc),-1-k,r,s,t);add(d,u(pd),-1-k,r,s,t)}
  };
  function straightRoof(i){
    const end=i%2,main=i===2,W=end?74:112,F=end?57.15:38.55,B=end?82.2:63.3;
    const arc=x=>{if(!end)return 0;const t=clamp((Math.abs(x)-6.4)/19,0,1);return 3.75*(.5+.5*cos(PI*t))};
    const height=(x,z)=>{const t=(z-F)/(B-F);return mix(main?18.72:17.2,main?19.55:18.3,t)+arc(x)*Math.pow(1-t,1.35)};
    const top=(x,z,h=0)=>pt(x,height(x,z)+h,z);
    const frame=(a,b,r,c)=>{local();mat(3,()=>tie(a,b,r,c));local(i*PI/2)};
    local(i*PI/2);
    const count=end?48:56,deep=end?8:2;
    for(let k=0;k<count;k++){
      const a=k*W/count-W/2,b=(k+1)*W/count-W/2;
      for(let j=0;j<deep;j++){
        const cut=main?[F,B-4.9,B]:Array.from({length:deep+1},(_,q)=>mix(F,B,q/deep));
        const A=cut[j],E=cut[j+1],white=main&&!j;
        const c=white?0xe6e6e0:tint(skin,.975+.05*rand());
        sheet(top(a,A),top(a,E),top(b,E),top(b,A),c,white?6:7,a,a,b,b);
        sheet(top(a,A,-.16),top(a,E,-.16),top(b,E,-.16),top(b,A,-.16),white?0xe9ebe8:deck,white?6:7,a,a,b,b)
      }
      mat(3,()=>{
        quad(top(a,F),top(b,F),top(b,F,-.3),top(a,F,-.3),end?fascia:0xb9c6cd);
        if(end){quad(top(a,F,-.23),top(b,F,-.23),pt(b,16.6,F),pt(a,16.6,F),fascia);quad(top(a,F+.3,-.23),top(b,F+.3,-.23),pt(b,16.6,F+.3),pt(a,16.6,F+.3),0x7d868b)}
      });
      if(main)for(let j=1;j<=9;j++){
        const z=F+j*(B-F)/10;mat(3,()=>quad(top(a,z,-.18),top(b,z,-.18),top(b,z,-.4),top(a,z,-.4),0x323a40))
      }else for(let j=1;j<=7;j++){
        const z=F+j*(B-F)/8;mat(3,()=>quad(top(a,z,-.18),top(b,z,-.18),top(b,z,-.44),top(a,z,-.44),lattice))
      }
      if(main)frame(top(a,F,-.26),top(a,B,-.26),.05,0x394248)
    }
    // Expansion joints and roof hatches, as seen from the air.
    if(!main)for(let j=1;j<(end?5:9);j++){const x=j*W/(end?5:9)-W/2;for(let q=0;q<8;q++)frame(top(x,mix(F+.4,B-.6,q/8),.03),top(x,mix(F+.4,B-.6,(q+1)/8),.03),.045,0x8fb4cb)}
    const n=main?14:end?6:12;
    for(let j=0;j<=n;j++){
      const x=j*W/n-W/2,girder=main?0x4c565d:lattice;
      for(let q=0;q<8;q++)frame(top(x,mix(F,B,q/8),-.26),top(x,mix(F,B,(q+1)/8),-.26),.12,girder);
      if(!main){
        const drop=t=>.62+1.05*sin(PI*clamp(t*.9+.1,0,1));
        for(let l=0;l<12;l++){
          const a=mix(F,B,l/12),b=mix(F,B,(l+1)/12);
          frame(top(x,a,-drop(l/12)),top(x,b,-drop((l+1)/12)),.085,girder);
          frame(top(x,a,l%2?-.3:-drop(l/12)),top(x,b,l%2?-drop((l+1)/12):-.3),.045,girder)
        }
        if(j<n){
          const w=W/n;
          for(const z of [mix(F,B,.34),mix(F,B,.67)])for(let l=0;l<6;l++){
            const a=x+l*w/6,b=x+(l+1)*w/6;
            frame(top(a,z,-1.2),top(b,z,-1.2),.055,girder);frame(top(a,z,l%2?-.3:-1.2),top(b,z,l%2?-1.2:-.3),.038,girder)
          }
        }
        if(j>0&&j<n&&j%2===0){
          // Slender posts stand behind the cross-aisle.
          const z=F+8.08,h=height(x,z)-.9;
          mat(3,()=>{cyl(x,4,z,.115,h-4,0xb9c1c5,12)});
          for(const d of [-3.4,3.4])frame(pt(x,h-1.9,z),top(x,z+d,-1.05),.055,0x8b969c)
        }
      }else{
        // External tubular masts: three-legged frames over every bay.
        const tube=0xa9b0b4,A=top(x,F,.14),C=top(x,B-6,4.15),D=top(x,B,.12);
        frame(A,C,.115,tube);frame(C,D,.13,tube);frame(top(x,F,.42),top(x,B-1,.42),.075,tube);
        for(let k=0;k<9;k++){
          const lo=k/9,hi=(k+1)/9,p=t=>pt(x,mix(A[1],C[1],t),mix(F,B-6,t)),q=t=>top(x,mix(F,B-6,t),.42);
          frame(k%2?p(lo):q(lo),k%2?q(hi):p(hi),.05,tube)
        }
        if(j<n){
          const w=W/n;
          frame(C,top(x+w,B-6,4.15),.085,tube);frame(C,top(x+w,B,.12),.055,tube);frame(C,top(x+w,F+4,.3),.045,tube);
          frame(top(x,F,.9),top(x+w,F,.9),.06,tube);frame(top(x,F,.15),top(x+w,F,.9),.04,tube)
        }
      }
    }
    if(end){
      slab(3,0,18.86,F-.2,12.3,4.0,.5,0x161c24);
      const live=letrero(crowd?'marcador':'pantalla',1024,340,(g,w,h)=>{
        const s=g.createLinearGradient(0,0,w,0);s.addColorStop(0,'#0c3fae');s.addColorStop(.5,'#2a7be0');s.addColorStop(1,'#0c3fae');g.fillStyle=s;g.fillRect(-4,-4,w+8,h+8);
        g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='800 150px "Barlow",Arial';g.fillText(crowd?'0  –  0':'1921',w/2,h*.42);
        g.font='800 62px "Barlow",Arial';g.fillText('MENDIZORROTZA',w/2,h*.82)});
      panel(0,18.86,F-.47,11.7,3.75,0xffff00,live,-1);
      for(let s of [-1,1]){
        slab(3,s*8.1,18.86,F-.16,3.7,4,.34,0x2459b8);
        signal(s*8.1,19.6,F-.35,3.3,1,'ps'+s,'#2459b8',[s<0?'1921':'ALAVÉS'],'#ffffff',-1);
        signal(s*8.1,18,F-.35,3.3,.62,'pi'+s,'#2459b8',['VITORIA-GASTEIZ'],'#ffffff',-1)
      }
      for(const s of [-1,1])for(let k=0;k<8;k++){
        const x=s*(14+k*1.35);slab(3,x,16.75,F-.5,.62,.5,.42,0x343c43);mat(5,()=>panel(x,16.72,F-.73,.52,.38,0xf4f7ff,null,-1))
      }
    }else{
      const y=main?18.8:17.25;
      slab(3,0,y+.03,F-.42,W,.07,1.1,0x4a545b);rail(-56,56,y+.09,F-.9,1.0);
      for(let j=0;j<56;j++){
        const x=(j+.5)*2-56;if(!main&&j%3===2)continue;
        // Asymmetric projectors in tilted housings.
        const tilt=(yy,zz)=>[y+.62+yy*.92+zz*.3,F-1+zz*.92-yy*.32];
        const at=(dx,yy,zz)=>{const [Y,Z]=tilt(yy,zz);return pt(x+dx,Y,Z)};
        mat(3,()=>{const s=.42,h=.36,d=.2,c=0x4b5358;
          quad(at(-s,h,d),at(-s,h,-d),at(s,h,-d),at(s,h,d),c);quad(at(-s,-h,d),at(s,-h,d),at(s,-h,-d),at(-s,-h,-d),c);quad(at(-s,h,d),at(s,h,d),at(s*.7,-h,d),at(-s*.7,-h,d),c);
          for(const q of [-1,1])quad(at(q*s,h,d),at(q*s,-h,d),at(q*s,-h,-d),at(q*s,h,-d),c)});
        mat(5,()=>quad(at(-.37,.31,-.21),at(-.37,-.31,-.21),at(.37,-.31,-.21),at(.37,.31,-.21),0xf3f7ff));
        beam(x-.45,y+.1,F-.85,x-.45,y+.75,F-.95,.022,0x7b868c);beam(x+.45,y+.1,F-.85,x+.45,y+.75,F-.95,.022,0x7b868c)
      }
    }
    if(main){
      const level=15.92;
      slab(3,0,level,F+.74,W,.1,1.52,0x59646b);
      for(let l of [0,.5,1.1])slab(3,0,level+.13+l,F+1.47,W,.045,.05,0x8b979e);
      for(let x=-54;x<=54;x+=4){
        slab(3,x,17.09,F+1.46,.08,2.36,.09,0x59646b);slab(3,x,17.07,F+.07,.1,2.34,.1,0x59646b);
        mat(3,()=>beam(x,level+.09,F+1.49,x,18.43,F+.09,.045,0x59646b));
        if(x%8===2||x%8===-6){slab(3,x+1.8,16.65,F+.75,.6,.95,.46,0x23282c);for(let l=-1;l<=1;l++)slab(3,x+1.8,16.65+.27*l,F+1,.5,.2,.05,0x3b4247)}
      }
    }else{
      // Navy valance along the front line of posts.
      slab(3,0,16.05,F+.3,W,1.02,.12,0x152a55);
      // White and blue panels alternate along it, as in the club's seat viewer.
      const n=end?11:17,w=W/n;
      for(let k=0;k<n;k++)signal((k-(n-1)/2)*w,16.05,F+.23,w-.05,.94,'faja'+k%4,k%2?'#1b3f96':'#eef1f4',[k%4===3?'MENDIZORROTZA':'DEPORTIVO ALAVÉS'],k%2?'#ffffff':'#1b3f96',-1);
      slab(3,0,16.62,F+.25,W,.1,.22,0x8fa0aa)
    }
    local()
  }
  function corner(sx,sz){
    const north=sz===1,N=24;
    const outer=t=>{
      let a=t*PI/2;
      return north?[56+26*sin(a),37+26.09*cos(a)]:[56+26*Math.min(1,2*t),37+26.09*Math.min(1,2-2*t)]
    };
    const position=(t,d,y,eave=false)=>{
      let a=t*PI/2,[x,z]=outer(t);
      return [sx*mix(56+(eave?1.15:2)*sin(a),x,d),y,sz*mix(37+(eave?1.55:2)*cos(a),z,d)]
    };
    const M=(k,l=0)=>(k+l)/N;
    for(let k=0;k<N;k++){
      const t=k/N,v=(k+1)/N,flight=k%6===0;
      for(let j=0;j<29;j++){
        const y=.79+j*H,s=j/29,e=(j+1)/29,P=(t,d,h=0)=>position(t,d,y+h);
        mat(4,()=>{quad(P(t,s),P(t,e),P(v,e),P(v,s),0x9b9a96);quad(P(t,s,-H),P(t,s),P(v,s),P(v,s,-H),0x74777a)});
        if(j===8||j<2)continue;
        if(j>=9&&j<15&&k>=9&&k<15)continue;
        const a=P(t,e),b=P(v,e),w=Math.hypot(a[0]-b[0],a[2]-b[2]);
        if(flight&&j>8){
          // One radial stair at the start of each quarter of the fan.
          const q=Math.min(.95,1.25/Math.max(w,.01)),u=(z,f)=>P(mix(t,v,z*q),mix(s,e,f),.0);
          mat(3,()=>{for(let g=0;g<2;g++){const h=g*.21+.012,A=u(0,g*.5),B=u(0,g*.5+.5),C=u(1,g*.5+.5),D=u(1,g*.5);quad([A[0],A[1]+h-.19,A[2]],[B[0],B[1]+h-.19,B[2]],[C[0],C[1]+h-.19,C[2]],[D[0],D[1]+h-.19,D[2]],0x2f58a8)}})
        }
        const lead=flight&&j>8?1.3:0,n=Math.floor((w-lead)/.52);
        const yaw=Math.atan2(sx*(b[2]-a[2])*sx,-(b[0]-a[0]))||0;
        for(let l=0;l<n;l++){
          const f=(lead+(l+.5)*(w-lead)/n)/w,p=P(mix(t,v,f),mix(s,e,.52)),o=P(mix(t,v,f),mix(s,e,.9));
          chair(p[0],p[1],p[2],Math.atan2(o[0]-p[0],o[2]-p[2]),false,j>8)
        }
      }
    }
    // Parapet of the lower tier and the cross-aisle rail.
    for(let k=0;k<N;k++){
      const t=M(k),v=M(k,1),f=(q,y)=>position(q,8/29,y);
      mat(3,()=>{quad(f(t,4.62),f(v,4.62),f(v,3.86),f(t,3.86),0xeef1f4);for(const h of [4.7,5.0,5.3])tie(f(t,h),f(v,h),.022,0xc4ccd0);tie(f(t,4.6),f(t,5.3),.022,0xc4ccd0)});
      mat(4,()=>quad(position(t,0,1.35),position(v,0,1.35),position(v,0,.1),position(t,0,.1),0x4d545b))
    }
    if(north){
      // Rounded offices with two strips of windows and a recessed base.
      const S=48,z=1.05/26,wall=(k,lo,hi,p,c,kind)=>mat(kind,()=>quad(position(k/S,p,hi),position(k/S,p,lo),position((k+1)/S,p,lo),position((k+1)/S,p,hi),c));
      const O=1+z;
      for(let k=0;k<S;k++){
        for(const [a,b] of [[3.95,5.7],[7.35,8.95],[10.6,BHI]])wall(k,a,b,O,alu,1);
        for(const [a,b] of [[5.7,7.35],[9,10.6]]){
          wall(k,a,b,O-.006,0x6f8d99,2);
          const p=(q,h,d=0)=>position(q/S,O+d,h);
          mat(3,()=>{tie(p(k,a+.05),p(k+1,a+.05),.055,frame);tie(p(k,b-.05),p(k+1,b-.05),.055,frame);if(k%2===0)tie(p(k,a),p(k,b),.07,frame)})
        }
        wall(k,.02,3.95,.925,k%8<6?0x203a7a:0x8a4a3a,k%8<6?3:4);
        if(k%8===0||k%8===3){
          const a=position(k/S,.928,0),b=position((k+3)/S,.928,0),yaw=Math.atan2(sx*(k+1)/S*0+a[0]+b[0]-112*sx,a[2]+b[2]-74*sz);
          local(yaw,(a[0]+b[0])/2,(a[2]+b[2])/2);mural(0,1.95,.03,Math.hypot(a[0]-b[0],a[2]-b[2])-.08,3.5,(k>>1)+(sx>0?31:55));local()
        }
        if(k%6===3){const a=position(k/S,.995,0);local(Math.atan2(a[0]-56*sx,a[2]-37*sz),a[0],a[2]);slab(3,0,1.98,0,.62,3.96,.62,sx<0?blueCol:0xd5d3cc);local()}
        mat(0,()=>quad(position(k/S,.92,3.95),position(k/S,O,3.95),position((k+1)/S,O,3.95),position((k+1)/S,.92,3.95),0xc7c4ba));
        mat(3,()=>quad(position(k/S,O,BHI+.05),position((k+1)/S,O,BHI+.05),position((k+1)/S,.965,BHI+.05),position(k/S,.965,BHI+.05),frame));
        mat(0,()=>quad(position(k/S,.965,BHI),position((k+1)/S,.965,BHI),position((k+1)/S,.965,BHI-1.2),position(k/S,.965,BHI-1.2),0x7c8387));
        if(k%12===6){const p=(h,d)=>position(k/S,O+d,h);mat(3,()=>tie(p(BHI,.004),p(3.6,.004),.12,0xd9dcdd))}
      }
    }else{
      // Square, taller corners: an open porch on round columns.
      for(const side of [0,1]){
        // side 0 faces Cervantes or Polideportivo, side 1 faces the pools.
        const a=side?PI:sx*PI/2,z=side?63.09+1.05:82+1.05;
        const lo=side?56:36.6,hi=side?83.05:64.14,flip=side?-sx:-sz*sx;
        local(a);
        const X=(p,q)=>flip>0?[p,q]:[-q,-p];
        const [x0,x1]=X(lo,hi),y0=side?BLO-.7:12.1;
        const [w0,w1]=X(lo+(side?1:7),hi-(side?4:5.4));
        clad(x0,x1,y0,16.75,z);clad(x0,x1,18.25,SHI,z);clad(x0,w0,16.75,18.25,z);clad(w1,x1,16.75,18.25,z);
        ribbon(w0,w1,16.8,18.2,z,Math.round((w1-w0)/1.3),0x5f7d8a);
        slab(3,(x0+x1)/2,SHI-.6,z-.7,x1-x0,.08,1.2,0x7f8b92);
        // Solid stair core at the outer edge, louvred gates between columns.
        const [c0,c1]=X(hi-5.2,hi);clad(c0,c1,0,y0,z-.02);
        if(!side){
          const [g0,g1]=X(lo,hi-5.2);bars(g0,g1,z-1.1,2.4,.35);mat(4,()=>box((g0+g1)/2,.2,z-1.1,g1-g0,.4,.5,0xb3afa5));
          const px=(flip>0?1:-1)*(lo+7.6);cylAt(px,z-.9,.36,y0,0xc9b45a,'8  PUERTA')
        }else{const [g0,g1]=X(lo,hi-5.2);fence(g0,g1,z-1,Math.round((g1-g0)/1.5))}
        local()
      }
      mat(4,()=>{
        for(const [x,z] of [[78.4,42.5],[78.4,50.5],[70,58.6],[62.4,58.6],[70.6,50.4],[64.5,45]]){cyl(sx*x,0,sz*z,.46,Math.min(11.6,.79+H/R*(Math.max(x-58,(z-39))*.96)),0xd2cabb,18)}
        quad([sx*56,.09,sz*37],[sx*56,.09,sz*63.5],[sx*82.6,.09,sz*63.5],[sx*82.6,.09,sz*37],0x8f8f8b)
      });
      for(const h of [0,1]){const p=(t,d,y)=>position(t,d,y);for(const t of [.12,.38,.62,.88])mat(4,()=>{const a=p(t,.32,3.6),b=p(t,.97,12.1);beam(...a,...b,.36,beige)})}
    }
    if(!roof)return end();
    for(let k=0;k<N;k++){
      const t=k/N,v=(k+1)/N,P=(u,d,h=0)=>position(u,d,mix(north?17.2:18.72,north?18.3:19.55,d)+h,true);
      for(let [a,b] of [[0,.79],[.79,north?1.01:1.012]]){
        const clear=!north&&!a,c=clear?0xe6e6e0:tint(skin,.985+.03*(k%2)),d=clear?0xe9ebe8:deck;
        const u=position(t,b,0),w=position(v,b,0),l=Math.hypot(u[0]-w[0],u[2]-w[2]);
        sheet(P(t,a),P(t,b),P(v,b),P(v,a),c,clear?6:7,k*l,k*l,k*l+l*.999,k*l+l*.999*.2);
        sheet(P(t,a,-.18),P(t,b,-.18),P(v,b,-.18),P(v,a,-.18),d,clear?6:7,k*l,k*l,k*l+l,k*l+l)
      }
      mat(3,()=>{
        quad(P(t,0),P(v,0),P(v,0,-.45),P(t,0,-.45),north?0xb9c6cd:0x8b979e);
        if(north)quad(P(t,.012,-.6),P(v,.012,-.6),P(v,.012,-1.55),P(t,.012,-1.55),0x152a55);
        if(k%2===0)tie(P(t,0,-.31),P(t,1,-.6),north?.12:.1,north?lattice:0x4c565d);
        for(let j=1;j<8;j++)tie(P(t,j/8,-.28),P(v,j/8,-.28),.07,north?lattice:0x323a40);
        if(north&&k%2===0){if(k%4===0)tie(P(t,.12,.035),P(t,1,.035),.034,0x9dc0d6);
          for(let j=0;j<6;j++){tie(P(t,j/6,-.7-.8*sin(PI*j/6)),P(t,(j+1)/6,-.7-.8*sin(PI*(j+1)/6)),.07,lattice);tie(P(t,j/6,j%2?-.3:-.7-.8*sin(PI*j/6)),P(t,(j+1)/6,j%2?-.7-.8*sin(PI*(j+1)/6):-.3),.04,lattice)}}
        if(!north&&k%3===0){
          const e=(k+3)/N,tube=0xa9b0b4;
          tie(P(t,0,.14),P(t,.76,4.15),.105,tube);tie(P(t,.76,4.15),P(t,1,.12),.115,tube);
          tie(P(t,.76,4.15),P(e,.76,4.15),.095,tube);tie(P(t,.76,4.15),P(e,1,.12),.055,tube);tie(P(t,.76,4.15),P(e,0,.12),.05,tube);
          for(let q=0;q<7;q++){const A=q/7*.76,E=(q+1)/7*.76,hi=u=>P(t,u,.14+4*u/.76),lo=u=>P(t,u,.1);tie(q%2?hi(A):lo(A),q%2?lo(E):hi(E),.045,tube)}
        }
      });
      if(!north&&(k===0||k===N-1)){const u=k?1:0;mat(3,()=>quad(P(u,0),P(u,1),P(u,1,-1.25),P(u,0,-1.52),u?skin:0xb9c6cd))}
    }
    end();
    function end(){
      const a=position(.5,10.6/29,0);
      local(Math.atan2(sx,sz),a[0],a[2]);
      slab(4,0,5.95,.6,3.6,2.45,4,0x8d8a84);mat(0,()=>panel(0,5.95,-1.42,2.9,2.15,0x0b0d11,null,-1));
      slab(3,0,7.32,-1.45,3.8,.62,.14,0x2459b8);signal(0,7.32,-1.53,3,.42,'vom','#2459b8',['IRTEERA · SALIDA'],'#ffffff',-1);
      local()
    }
  }
  function cyl(x,y,z,r,h,c,n=14){
    for(let i=0;i<n;i++){const a=i*2*PI/n,b=(i+1)*2*PI/n,p=(t,u)=>pt(x+r*cos(t),u,z+r*sin(t));quad(p(a,y+h),p(a,y),p(b,y),p(b,y+h),c)}
  }
  function cylAt(x,z,r,h,c,text){
    mat(3,()=>cyl(x,0,z,r,h,c,18));signal(x,3.4,z+r+.02,.46,2.6,'col'+text,'#1f4fa8',text.split('  '),'#ffffff')
  }
  // Paving and furniture, laid over the plan of the 2026 orthophoto.
  function forecourt(){
    local();
    const spot=(u,v,h=.082)=>{const a=307.28-u/3,b=159.71-v/3;return [.9928*a+.1197*b,h,-.1197*a+.9928*b]};
    const pave=(type,list,h)=>{
      const q=list.map(([u,v])=>spot(u,v,h));
      for(let i=1;i<q.length-1;i++)for(const k of [0,i,i+1])add(q[k],-2-type,-10,255,255,255)
    };
    pave(0,[[694,300],[668,322],[520,512],[508,560],[600,604],[632,672],[652,672]],.082);
    pave(1,[[1176,318],[1290,330],[1262,600],[1240,770],[1150,890],[1120,880],[1140,690]],.08);
    pave(2,[[640,642],[622,676],[676,690],[1088,742],[1092,692]],.081);
    pave(2,[[700,262],[1196,316],[1200,290],[770,240]],.079);
    // Pale plinth around the base of the stands.
    for(let i=0;i<4;i++){local(i*PI/2);const W=i%2?74:112,B=(i%2?58:39)+29*R;slab(4,0,.05,B+1.4,W,.1,3.2,0xa9a69e)}
    local();
    // Street lamps, bollards and benches follow the tree line of Preferente.
    for(let k=0;k<9;k++){
      const x=-56+k*14,z=70.5;
      mat(3,()=>{cyl(x,0,z,.06,4.1,0x8e979c,10);cyl(x,0,z,.11,.9,0x7c868b,10)});
      mat(5,()=>{for(let i=0;i<5;i++)for(let j=0;j<10;j++){const p=(a,b)=>{const t=(a/5-.5)*PI,u=b*PI/5;return pt(x+.23*cos(t)*sin(u),4.3+.23*sin(t),z+.23*cos(t)*cos(u))};quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),0xf4eedd)}});
      if(k%2){slab(3,x+5,.45,z-.8,1.9,.07,.5,0x6a4a35);for(const s of [-.7,.7])slab(3,x+5+s,.22,z-.8,.08,.44,.42,0x3a4043);slab(3,x+5,.78,z-.58,1.9,.3,.05,0x6a4a35)}
    }
    for(let k=0;k<26;k++)mat(3,()=>cyl(-60+k*4.8,0,74.4,.07,.8,0x596268,8));
    // Glass balustrade at the drop beside Polideportivo.
    const g=[-98.5,12];
    for(let k=0;k<9;k++){const z=-14+k*2.4;mat(2,()=>quad([g[0],1.15,z],[g[0],.12,z],[g[0],.12,z+2.34],[g[0],1.15,z+2.34],0x9fbab6));mat(3,()=>box(g[0],.6,z,.05,1.2,.05,0xa9b2b5))}
  }

  function dugouts(){
    local(PI);
    for(let s of [-1,1]){
      // One continuous body on each side of the tunnel, measured on the 2026
      // orthophoto, which also shows the navy roof and its lettering. Frame,
      // perforated ends, glazing and padded seats follow the 2016 photograph.
      const w=16.5,n=24,X=10.2*s,Z=37.42,brushed=0x9aa0a4;
      box(X,.175,Z,w,.1,2.38,0x1c49ad);
      finish(13,()=>plane(X,.23,Z,w,2.36,0x1f50b8));
      box(X,.62,Z+1.03,w,.86,.05,0x1f4fb4);
      mat(27,()=>box(X,1.68,Z+1.03,w,1.26,.03,0x3a6cf0));
      for(let y of [1.05,1.68,2.3])box(X,y,Z+.99,w,.05,.05,brushed);
      for(let j=0;j<n;j++){
        const x=X-w/2+(j+.5)*w/n,p=(a,y,z)=>pt(x+a,y,Z+z);
        box(x,.33,Z+.05,.36,.2,.42,0x15181d);
        mat(3,()=>{
          // Padded cushion and back with a rounded front edge and side bolsters.
          const cut=[[-.33,.47],[-.345,.53],[-.3,.585],[.05,.555],[.2,.6],[.3,.92],[.38,1.2],[.42,1.33]];
          for(let q=0;q<cut.length-1;q++){
            const [z0,y0]=cut[q],[z1,y1]=cut[q+1],h=q>5?.2:.25,c=q>5?0x1c43a0:0x2456c4;
            quad(p(h,y1,z1),p(h,y0,z0),p(-h,y0,z0),p(-h,y1,z1),c);
            for(const e of [-1,1])quad(p(e*h,y1,z1),p(e*h,y0,z0),p(e*(h+.035),y0-.05,z0+.02),p(e*(h+.035),y1-.05,z1+.02),0x1b47a6)
          }
          quad(p(.24,1.33,.43),p(-.24,1.33,.43),p(-.27,.45,.32),p(.27,.45,.32),0x101318);
          quad(p(.26,.5,-.33),p(-.26,.5,-.33),p(-.26,.42,-.3),p(.26,.42,-.3),0x101318)
        });
        slab(3,x,1.42,Z+.45,.34,.2,.11,0x2050b8);
        panel(x,1.43,Z+.392,.19,.07,white,label('ALAVÉS','#2050b8'),-1);
        for(const e of j?[1]:[-1,1])slab(3,x+e*w/n/2,.8,Z-.02,.07,.07,.5,0x14171c);
        if(j%4===0&&j)box(X-w/2+j*w/n,1.22,Z-1.02,.055,2.1,.055,brushed)
      }
      for(let a of [-1,1]){
        const x=X+a*w*.5;
        mat(16,()=>box(x,1.2,Z,.05,2.04,1.98,0x7d8a99));
        for(const z of [-1.02,1.02])box(x,1.2,Z+z,.1,2.14,.1,brushed)
      }
      // Lean-to roof: brushed steel edge, navy skin and grey standing joints.
      const top=z=>2.42-(z+1.3)*.045,E=w/2+.12;
      mat(3,()=>quad(pt(X-E,top(-1.3),Z-1.3),pt(X-E,top(1.2),Z+1.2),pt(X+E,top(1.2),Z+1.2),pt(X+E,top(-1.3),Z-1.3),0x1f3f98));
      mat(3,()=>quad(pt(X-E,top(-1.3)-.17,Z-1.3),pt(X+E,top(-1.3)-.17,Z-1.3),pt(X+E,top(1.2)-.12,Z+1.2),pt(X-E,top(1.2)-.12,Z+1.2),0x24509f));
      box(X,2.335,Z-1.3,w+.26,.19,.05,brushed);box(X,2.25,Z+1.2,w+.26,.14,.05,brushed);
      for(const a of [-1,1])mat(3,()=>quad(pt(X+a*E,top(-1.3)+.01,Z-1.3),pt(X+a*E,top(1.2)+.01,Z+1.2),pt(X+a*E,top(1.2)-.13,Z+1.2),pt(X+a*E,top(-1.3)-.17,Z-1.3),brushed));
      for(let j=0;j<=8;j++){const x=X-w/2+j*w/8;mat(3,()=>beam(x,top(-1.27)+.012,Z-1.27,x,top(1.17)+.012,Z+1.17,.022,0xa8b2c0))}
      const T=letrero('banquillo',1024,160,(g,W,D)=>{g.fillStyle='#1f3f98';g.fillRect(-4,-4,W+8,D+8);g.fillStyle='#eef2fa';g.textAlign='center';g.textBaseline='middle';g.font='700 118px "Barlow",Arial';g.fillText('araba  álava',W/2,D*.53)});
      plane(X,top(0)+.06,Z+.05,7.4,1.15,white,T);
      // Dashed technical area, one metre behind the touchline.
      for(let j=0;j<16;j++)plane((4.4+j)*s,.135,35.1,.55,.09,white);
      for(const x of [4,19.7])for(let j=0;j<2;j++)plane(x*s,.135,35.35+j*.7,.09,.45,white)
    }
    // Hollow telescopic player tunnel. Individual hoops and fabric panels.
    const curve=(j,z)=>[-1.71*cos(j*PI/32),1.985+.85*sin(j*PI/32),-z];
    local();
    for(let i=0;i<8;i++){
      const z=35.55+i*.54;
      const paint=tint(0x285abe,1.27-i*.097);
      for(let j=0;j<32;j++){
        faceFabric(curve(j,z),curve(j+1,z),curve(j+1,z+.54),curve(j,z+.54),tint(paint,.82+.22*sin(j*PI/32)),j/8,(j+1)/8);
        tie(curve(j,z),curve(j+1,z),.023,tint(alum,1.1-i*.053))
      }
      function faceFabric(a,b,c,d,paint,t,u){
        finish(19,()=>face(a,b,c,d,paint,[0,t,1,u]))
      }
      for(let a of [-1,1]){
        for(let l=0;l<3;l++){
          const v=(j,d)=>[a*1.71,1.985-j*.611,-z-d];
          faceFabric(v(l,0),v(l+1,0),v(l+1,.54),v(l,.54),tint(paint,1-l*.12),0,1)
        }
        box(a*1.71,1.07,-z,.05,1.87,.05,tint(alum,1.1-i*.055));
        for(let y of [.37,1.84]){
          box(a*1.675,y,-z,.035,.126,.118,steel);
          box(a*1.653,y,-z,.017,.031,.031,0x243044)
        }
        box(a*1.63,.197,-z-.27,.096,.071,.54,ink)
      }
    }
    local(PI);
    panel(0,1.396,39.789,3.39,2.524,0x0d1524,null,-1);
    finish(13,()=>plane(0,.162,37.762,3.47,4.59,0x203965));
    local()
  }
  function goals(){
    for(let s of [-1,1]){
      local(PI/2*s);
      const net=0xf1f4ec,F=52.5;
      for(let a of [-1,1]){
        // Set the posts out from the 7.32 m clear span.
        box(3.72*a,1.37,F,.12,2.5,.12,white);
        box(4.09*a,1.49,F+2.51,.053,2.74,.053,steel);
        beam(4.09*a,2.82,F+2.51,3.72*a,2.61,F+1.91,.013,white);
        for(let j=1;j<=16;j++)beam(3.72*a,.124,F+.12*j,3.72*a,2.604,F+.12*j,.005,net);
        for(let j=1;j<=21;j++)beam(3.72*a,.127+j*.118,F,3.72*a,.127+j*.118,F+1.92,.005,net);
        box(3.72*a,.145,F+.953,.045,.045,1.91,white);
        box(34*a,.92,F,.039,1.59,.039,alum);
        for(let j=0;j<5;j++){
          let p=(j,h)=>pt(34*a+.103*j,h-.032*sin(j*.8),F+.058*sin(j*1.23));
          quad(p(j,1.715),p(j,1.36),p(j+1,1.36),p(j+1,1.715),j<2?0x2862cf:white)
        }
      }
      box(0,2.62,F,7.56,.12,.12,white);
      box(0,.147,F+1.92,7.48,.06,.053,white);
      for(let j=-30;j<=30;j++){
        let x=j*.12;
        beam(x,.145,F+1.92,x,2.603,F+1.92,.005,net);
        beam(x,2.603,F+1.92,x,2.603,F,.005,net)
      }
      for(let j=1;j<=21;j++)beam(-3.72,.127+j*.118,F+1.92,3.72,.127+j*.118,F+1.92,.005,net);
      for(let j=1;j<16;j++)beam(-3.72,2.604,F+.12*j,3.72,2.604,F+.12*j,.005,net)
    }
    local()
  }
  function surround(){
    for(let i=0;i<4;i++){
      local(PI/2*i);
      const W=i%2?72:110,F=i%2?56.83:37.43,n=i%2?8:12;
      for(let j=0;j<n;j++){
        const w=W/n,x=(j+.5)*w-W/2;
        if(i===2&&Math.abs(x)<29)continue;
        box(x,.635,F,w-.027,1.011,.179,0x1a2026);
        for(let k of [-.39,.39])beam(x+k*w,.131,F+.534,x+k*w,.955,F+.106,.033,ink);
        panel(x,.637,F-.097,w-.06,.877,white,label(j%3?'DEPORTIVO ALAVÉS':'VITORIA-GASTEIZ',j%3?'#15408e':'#f2f1e8',j%3?'#ffffff':'#184481'),-1)
      }
    }
    local()
  }
  mat(3,()=>{goals();dugouts();surround()});forecourt();
  for(let i=0;i<4;i++){straight(i);if(roof)straightRoof(i)}
  for(let s of [-1,1])for(let t of [-1,1])corner(s,t);
  local()
}

