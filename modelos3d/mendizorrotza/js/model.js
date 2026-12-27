// Millions of numbers per year, without and with people.
const MILLONES={1922:[4.6,4.6],1924:[3.6,10.1],1930:[4.3,10.7],1955:[3.4,8.5],1974:[5.1,10.7],1984:[6,11],1993:[7.3,11.7],1998:[8.2,13.8],2001:[9.3,14.9],2026:[13.2,21.9]};
function createModel(year,roof=true,crowd=true){
  const modern=year>=2001,today=year===2026,work=year===1998,old=year<=1930;
  let seed=831,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  // One allocation of about the final size: growing by copies doubled the peak.
  let verts=new Float32Array(1e6*MILLONES[year][Number(crowd)]|0),n=0;
  let atlas=document.createElement('canvas');atlas.width=atlas.height=TEXT;
  const g=atlas.getContext('2d',{willReadFrequently:true});g.fillStyle='white';g.fillRect(0,0,TEXT,TEXT);
  const ink=0x143058,white=0xfafbf8,blue=0x0750b6,iron=0x50687d,steel=0xc4d2da,sand=0xcdb893;
  const tint=(c,f)=> (clamp(((c>>16)&255)*f,0,255)<<16)|(clamp(((c>>8)&255)*f,0,255)<<8)|(clamp((c&255)*f,0,255)|0);
  let co=1,si=0,ox=0,oz=0;
  function local(a=0,x=0,z=0){co=cos(a);si=sin(a);ox=x;oz=z}
  const pt=(x,y,z)=>[x*co+z*si+ox,y,z*co-x*si+oz];
  const glass=[];
  const add=(a,x,y,r,b,c)=>{
    if(kind===20){glass.push(a[0],a[1],a[2],x,y,r,b,c);return}
    verts[n++]=a[0];verts[n++]=a[1];verts[n++]=a[2];verts[n++]=x;verts[n++]=y;verts[n++]=r;verts[n++]=b;verts[n++]=c;
  }
  let material=0,kind=0,flat=false;const seats=[],hd=typeof render!=='undefined'&&!!render?.hd;
  function mat(id,build){const last=kind;kind=id;build();kind=last}
  function finish(id,build){const last=material;material=id;build();material=last}
  const brick=new Map([
    [0xf1e3be,12],[0xf2eee2,12],[0xf2efdf,12],[0x916a45,2],[0xc79150,2],[0x916542,2],[0x865436,2],[0xaa724c,2],[0xa67f50,2],
    [0x76513a,7],[0x815b3c,7],[0x835434,7],[0x633f2e,7],[0xdac6a0,12],[0x634733,12],[0x735744,5],
    [0xf4efe2,4],[0xe3d1a9,4],[0xd4cbb7,4],[0xd8d2ba,4],[0xd4cbb3,4],[0xf3ebdf,4],[0xac986f,6],
    [0xc4b698,6],[0xaaa99e,4],[0xb7b5a7,4],[0xbebeb1,4],[0xc4bda9,4],[0xd7bf99,3],
    [0xe6d9bf,4],[0xcca77c,4],[0xd4d0c3,4],[0xc3b9a2,4],[0xd8b391,4],
    [0x879391,17],[0x7f8175,17],[0x597686,18],[0x638497,18],[0x765741,7],
    [0xb6b1a6,4],[0xa9a399,4],[0xb89c73,6],[0x95836f,4],[0xcac6b6,4],[0x715741,7],
    [0x92a953,1],[0x68904e,1],[0xbe8665,6],[0xbe7755,6],[0xdac6a0,12]
  ]);
  function face(a,b,c,d,col,uv=null,f=1){
    if(n+48>verts.length){let more=new Float32Array(verts.length*1.2|0);more.set(verts);verts=more}
    if(flat&&material!==8&&material!==9&&material!==23)f=1;
    let r=Math.min(255,((col>>16)&255)*f),s=Math.min(255,((col>>8)&255)*f),t=Math.min(255,(col&255)*f);
    let u=uv?uv[0]:-1,v=uv?uv[1]:-1-kind,x=uv?uv[2]:-1,y=uv?uv[3]:-1-kind;
    let surf=material||(!uv&&!kind&&brick.get(col))||0;
    if(surf){
      const size=grain[surf];
      let horizontal=false,alongX=true;
      if(!uv){
        const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],i=c[0]-a[0],j=c[1]-a[1],k=c[2]-a[2];
        const nx=Math.abs(Y*k-Z*j),ny=Math.abs(Z*i-X*k),nz=Math.abs(X*j-Y*i);
        horizontal=ny>Math.max(nx,nz);alongX=nz>nx;
      }
      const push=(p,au,av)=>{
        const m=uv?au:((horizontal||alongX?p[0]:p[2])/size),v=uv?av:(horizontal?p[2]:-p[1])/size;
        add(p,tagUV(surf,m),v,r,s,t)
      };
      if(uv&&uv.length===7){
        push(a,u,v);push(b,uv[4],uv[6]);push(c,uv[5],uv[6]);
        push(a,u,v);push(c,uv[5],uv[6]);push(d,x,y);return
      }
      push(a,u,v);push(b,u,y);push(c,x,y);
      if(d){push(a,u,v);push(c,x,y);push(d,x,v)}
      return
    }
    add(a,u,v,r,s,t);add(b,u,y,r,s,t);add(c,x,y,r,s,t);
    if(d){add(a,u,v,r,s,t);add(c,x,y,r,s,t);add(d,x,v,r,s,t)}
  }
  function box(x,y,z,w,h,d,c,mat=0){
    let l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,u=z-d*.5,v=z+d*.5;
    let a=pt(l,b,u),e=pt(l,t,u),m=pt(r,b,u),q=pt(r,t,u),k=pt(l,b,v),j=pt(l,t,v),o=pt(r,b,v),p=pt(r,t,v);
    let f=.58*co-.54*si,i=.54*co+.58*si;
    face(e,j,p,q,c,null,1.04);face(j,k,o,p,c,null,.78+.23*f);
    face(q,m,a,e,c,null,.78-.23*f);face(e,a,k,j,c,null,.78+.23*i);face(p,o,m,q,c,null,.78-.23*i);
    if(y>h/2+.05&&!mat)face(k,a,m,o,c,null,.59)
  }
  function plane(x,y,z,w,h,color,uv=null){
    face(pt(x-w/2,y,z-h/2),pt(x-w/2,y,z+h/2),pt(x+w/2,y,z+h/2),pt(x+w/2,y,z-h/2),color,uv)
  }
  function panel(x,y,z,w,h,c,uv=null,dir=1){
    face(pt(x-dir*w/2,y+h/2,z),pt(x-dir*w/2,y-h/2,z),pt(x+dir*w/2,y-h/2,z),pt(x+dir*w/2,y+h/2,z),c,uv)
  }
  const drawLabels={};let labels=0;
  function label(msg,bg='#0647a0',fg='#ffffff',per=1){
    const id=msg+bg+fg;
    if(drawLabels[id])return drawLabels[id];
    let x=1025+labels%3*339,y=1352+Math.floor(labels/3)*62;labels++;
    if(y>1730)throw Error('atlas');
    g.fillStyle=bg;g.fillRect(x-2,y-2,338,62);
    g.font='800 47px "Barlow",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=fg;g.save();g.translate(x+166,y+28);g.scale(311*per/g.measureText(msg).width,1);g.fillText(msg,0,0);g.restore();
    return drawLabels[id]=[x,y,x+333,y+57]
  }
  function beam(x,y,z,u,v,w,r,c){
    const a=pt(x,y,z),b=pt(u,v,w);
    let X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],m=Math.hypot(X,Z),l=Math.hypot(X,Y,Z)||1;
    let I=m?Z/m:1,J=m?-X/m:0,K=Y*J/l,L=(Z*I-X*J)/l,M=-Y*I/l;
    const p=(a,d,e)=>[a[0]+r*(I*d+K*e),a[1]+r*L*e,a[2]+r*(J*d+M*e)];
    let A=p(a,1,1),B=p(a,-1,1),C=p(a,-1,-1),D=p(a,1,-1),E=p(b,1,1),F=p(b,-1,1),G=p(b,-1,-1),H=p(b,1,-1);
    face(A,B,F,E,c);face(B,C,G,F,c,null,.82);face(C,D,H,G,c,null,.57);face(D,A,E,H,c,null,.72)
  }
  // An individual low-poly crown, with lighter facets facing the sun.
  function crown(x,y,z,r,h,c,k=6){
    let top=pt(x,y+h,z),bottom=pt(x,y-h,z),a=[],b=[],off=rand();
    for(let i=0;i<k;i++){
      let t=i*PI*2/k+off,R=r*(.86+.25*rand());
      a.push(pt(x+R*cos(t),y+h*(rand()*.28+.16),z+R*sin(t)));
      b.push(pt(x+R*.92*cos(t+.43),y-h*(rand()*.24+.25),z+R*.92*sin(t+.43)))
    }
    for(let i=0;i<k;i++){
      let j=(i+1)%k,d=(-.54*(a[i][0]-top[0])+.58*(a[i][2]-top[2]))/r;
      face(top,a[j],a[i],null,c,null,1.07+.16*d+rand()*.09);
      face(a[i],a[j],b[i],null,c,null,.87+.29*d+rand()*.09);
      face(b[i],a[j],b[j],null,c,null,.79+.23*d+rand()*.06);
      face(b[i],b[j],bottom,null,c,null,.53+.11*d)
    }
  }
  // Volumetric crown: leaf sprays distributed over
  // several overlapping lobes, each facing outwards from its own centre.
  function arbol(x,z,H,level,pop=false,simple=false){
    const R=H*(pop?.125+rand()*.03:.27+rand()*.07),trunk=H*.017,lean=(rand()-.5)*H*.05,base=pt(x,level,z);
    const hue=pick([0xd6e4c4,0xc8dcb6,0xe4e4b2,0xbdd2ac,0xeedf9c,0xd0deb0,0xe9cf86]);
    finish(5,()=>{
      const n=8,ring=(h,r,i)=>pt(x+lean*h/H+cos(i*2*PI/n)*r,level+h,z+sin(i*2*PI/n)*r);
      const p=[[0,1.8],[.04,1.15],[.3,.9],[.62,.5]];
      for(let j=1;j<4;j++)for(let i=0;i<n;i++)face(ring(p[j][0]*H,p[j][1]*trunk,i),ring(p[j-1][0]*H,p[j-1][1]*trunk,i),ring(p[j-1][0]*H,p[j-1][1]*trunk,i+1),ring(p[j][0]*H,p[j][1]*trunk,i+1),0x8d7f70,[i/n,-p[j][0]*H*.7,(i+1)/n,-p[j-1][0]*H*.7])
    });
    const lobes=[];const L=simple?4:6;
    for(let i=0;i<L;i++){
      // Poplars stack their lobes along the trunk; the rest open out around it.
      const a=i*2.4+base[0],q=pop?R*.22:i===0?0:R*.56,h=pop?.30+.60*i/(L-1):i===0?.80:.50+.075*i*(simple?1.5:1);
      lobes.push([x+lean+cos(a)*q,level+H*h,z+sin(a)*q,R*(pop?1.12-.52*(i/(L-1))**2:simple?.74+.12*rand():.62+.12*rand())]);
      if(i)finish(5,()=>beam(x+lean*.4,level+H*(.27+.05*i),z,x+lean+cos(a)*q*.8,level+H*h-R*.15,z+sin(a)*q*.8,trunk*.42,0x8d7f70))
    }
    for(const [X,Y,Z,r] of lobes){
      const M=simple?9:H>10?19:16,off=rand()*6,alto=pop?H*.13/r:.86;
      for(let i=0;i<M;i++){
        const u=1-(i+.5)/M*1.72,s=Math.sqrt(Math.max(0,1-u*u)),a=i*2.39996+off;
        const n=[s*cos(a),u,s*sin(a)],k=r*(.74+.26*rand()),c=[X+n[0]*k,Y+n[1]*k*alto,Z+n[2]*k];
        // Local axes tilted at random so that no two sprays are parallel.
        const t=rand()*.9-.45,w=r*(simple?.84+.2*rand():.62+.2*rand()),sp=rand()*6.28;
        let e=[-n[2]+t*n[1],-t*n[0],n[0]+.001],l=Math.hypot(...e);e=e.map(v=>v/l);
        const f=[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]];
        const A=e.map((v,q)=>v*cos(sp)+f[q]*sin(sp)),B=e.map((v,q)=>-v*sin(sp)+f[q]*cos(sp));
        const P=(i,j)=>pt(c[0]+(A[0]*i+B[0]*j)*w,c[1]+(A[1]*i+B[1]*j)*w,c[2]+(A[2]*i+B[2]*j)*w);
        const shade=.74+.30*clamp((c[1]-level)/H*1.5-.55,0,1)+.12*rand();
        finish(23,()=>face(P(-1,1),P(-1,-1),P(1,-1),P(1,1),tint(hue,shade),[.006,.006,.994,.994]))
      }
    }
  }
  // Real branch volumes sit at different depths and elevations. Leaves are
  // cut out in the sun pass as well as in the camera pass.
  function tree(x,z,H=7,pop=false,level=0,simple=false){
    if(hd){arbol(x,z,H,level,pop&&!today,simple&&!today||TELEFONO);return}
    const R=H*(pop?.157:.318),bend=(rand()-.5)*H*.063;
    const trunk=H*(pop?.016:.021),p=(u,y,v)=>pt(x+u,level+y,z+v);
    finish(5,()=>{
      const count=simple?5:9;
      const origin=pt(x,level,z);
      const ph=origin[0]*2.293+origin[2]*.848;
      const ring=(t,y,r)=>{
        const knuckle=1+.088*sin(3*t+ph+5*y)+.078*cos(7*t+ph);
        return p(cos(t)*trunk*r*knuckle+bend*y+trunk*.245*sin(11*y),H*y,
          sin(t)*trunk*r*knuckle+trunk*.186*sin(15*y+ph))
      };
      const profile=simple?[[-.008,1.31],[.67,.48]]:[[-.005,1.74],[.033,1.18],[.159,1],[.314,.88],[.48,.67],[.66,.48]];
      for(let j=0;j<count;j++){
        const a=j*PI*2/count,b=(j+1)*PI*2/count;
        for(let l=1;l<profile.length;l++){
          const [k,r0]=profile[l-1],[u,r1]=profile[l];
          face(ring(a,u,r1),ring(a,k,r0),ring(b,k,r0),ring(b,u,r1),simple?0x72604d:0x9e886e,
            [j/count*.85+ph%1,-H*u*.738,(j+1)/count*.85+ph%1,-H*k*.738],
            (.879+.17*cos(a+.8))*(l===1?.71:1))
        }
        if(!simple&&j%2===0){
          const tip=p(3.2*trunk*cos(a+.35),.014,3.2*trunk*sin(a+.35));
          face(ring(a,.043,1.1),ring(a,.001,1.49),tip,ring(b,.004,1.48),0x6d5943,null,.94)
        }
      }
    });
    let count=simple?6:11;
    const hue=pick([0xced0ad,0xb6c4ac,0xe5dfba,0xb3c898,0xc0c199,0xacbf94]);
    for(let i=0;i<count;i++){
      const a=i*2.39+z*.87,f=(i+.68)/count,t=H*(.51+.394*f),r=R*(.75-f*f*.66)*(i%3===0?.85:1.04);
      let X=sin(a)*r+bend*.8,Z=cos(a)*r;
      if(simple&&i%2===0)beam(x+bend*.4,level+H*(.245+.23*f),z,x+X,level+t,z+Z,H*.009*(1.17-.66*f),0x624e3f);
      if(!simple){
        const branch=H*.009*(1.17-.66*f),k=H*(.22+.24*f);
        const mid=[x+X*.48+cos(a)*H*.03,level+mix(k,t,.64),z+Z*.48-sin(a)*H*.03];
        finish(5,()=>{
          beam(x+bend*.4,level+k,z,...mid,branch,0x897563);
          beam(...mid,x+X,level+t,z+Z,branch*.61,0x897563);
          beam(...mid,x+X+.063*H*cos(a),level+t-.048*H,z+Z-.063*H*sin(a),branch*.41,0x897563)
        });
        // Small light-catching tufts hang below the main clusters.
        if(i<7)finish(i%2?8:9,()=>{
          for(let k=0;k<3;k++){
            const angle=a+2.42*k,rx=X+R*(.2+.22*sin(a))*cos(angle),rz=Z+R*.483*sin(angle);
            const w=H*(.052+.016*cos(angle*8)),d=H*.058;
            const q=(v,u)=>p(rx+v*w*cos(angle)+u*.27*w,t-H*.089+u*d,rz-v*w*sin(angle)+u*.49*d);
            face(q(-1,1),q(-1,-1),q(1,-1),q(1,1),tint(hue,1.13+.14*sin(angle)),[.006,.006,.994,.994])
          }
        })
      }
      const tintC=tint(hue, .69+.38*f+.12*cos(a)-.11*sin(a));
      if(!simple&&!pop&&i<7){
        const vx=sin(a)*R*.56,vz=cos(a)*R*.56,dy=H*(.07*sin(8*a)+.035);
        beam(x+X*.54,level+H*(.379+.19*f),z+Z*.54,x+X+vx*.74,level+t+dy,z+Z+vz*.74,H*.0056,0x735744);
        const w=R*(.34+.09*cos(i+z)),h=H*.097;
        finish(i%2?8:9,()=>{
          for(let b of [a+.71,a-.72]){
            const u=(l,k)=>p(X+vx+l*w*cos(b),t+dy+k*h+l*.19*h,Z+vz-l*w*sin(b)+.35*h*k);
            face(u(-1,1),u(-1,-1),u(1,-1),u(1,1),tint(tintC,1.15),[.007,.007,.993,.993])
          }
        })
      }
      const W=R*(simple?1.98:1.86)*(1.08-.32*f),D=H*(pop?.49:.415);
      const leaf=rand()<.48?8:9;
      finish(leaf,()=>{
        let A=a+.37+sin(z+i*.91)*.19,vert=cos(i*2.22+z*.91)*.42,th=sin(A)*W*.5,tw=cos(A)*W*.5;
        let v=(q,k)=>p(X+tw*q+vert*th*k,t+D*.5*k,Z-th*q+vert*tw*k);
        face(v(-1,1),v(-1,-1),v(1,-1),v(1,1),tintC,[.006,.006,.994,.994]);
        if(i%2===0){
          let b=(q,k)=>p(X+tw*q+th*k,t+W*.13*k,Z-th*q+tw*k);
          face(b(-1,1),b(-1,-1),b(1,-1),b(1,1),tintC,[.008,.008,.992,.992])
        }
      });
    }
  }
  const people=makePeople({year,pt,face,finish,tint,beam,box,local});
  function paseante(x,z){
    const keep=[co,si,ox,oz],q=pt(x,0,z);local(rand()*6.283,q[0],q[2]);
    const {limb,ellipsoid,torso,portrait,skin,who}=people,id=who(Math.floor(rand()*97)),f=id===2||id===5,h=1.55+.1*(rand()-.5)-(f?.05:0);
    const top=pick([0x1d4373,0x726853,0x154582,0x384553,0x94372b,0x253048,0xdfe3e4,0x6f7f6a]),legs=pick([0x303d50,0x26282c,0x545a63,0x7a6d58]),walk=(rand()-.5)*.5;
    for(const k of [-1,1]){const g=k*walk;
      limb([.09*k,.94,0],[.1*k,.52,-.1*Math.abs(g)-g*.35],.1,.078,legs,6);limb([.1*k,.53,-.1*Math.abs(g)-g*.35],[.105*k,.1,-g*.75],.078,.055,legs,6);ellipsoid(.105*k,.06,-g*.75-.05,.05,.05,.13,0x2a2623,6);
      limb([.18*k,h-.19,-.02],[.225*k,h-.45,.02+g*.3],.07,.055,top,6);limb([.225*k,h-.44,.02+g*.3],[.22*k,h-.68,-.07+g*.55],.052,.04,rand()<.5?top:skin[id],6);ellipsoid(.22*k,h-.71,-.08+g*.55,.036,.06,.04,skin[id],5)}
    torso(.9,h,.03,top,f?.17:.195,false,9);limb([0,h-.2,-.03],[0,h-.05,-.05],.062,.055,skin[id],6);portrait(0,h,-.055,id,.4*(rand()-.5),0,false,-.05,.95);
    [co,si,ox,oz]=keep
  }
  function person(x,z,h=1.77){
    if(today&&hd){paseante(x,z);return}
    const coat=old?pick([0x5e4435,0x374458,0x605349]):pick([blue,white,0x364660,0x214788,0xd64623,0x475159]);
    const hair=pick([0x352922,0x3c3935,0x62544b,0x483a32]),skin=pick([0xc78f67,0xdca57c,0xbd8561,0x855646]);
    h*=.86+rand()*.16;
    const stride=(rand()-.5)*.49;
    for(let s of [-1,1]){
      let foot=s*stride;
      beam(x+s*.092,.51*h,z,x+s*.125,.061*h,z+foot,.074,0x29354a);
      box(x+s*.125,.044*h,z+foot-.031,.155,.13,.256,0x302a2b);
      beam(x+s*.214,.768*h,z,x+s*.235,.456*h,z-foot,.067,coat)
    }
    beam(x,.457*h,z,x,.79*h,z,.169,coat);
    box(x,.818*h,z,.15,.16,.17,skin);
    crown(x,.911*h,z-.013,.147,.162,skin,5);crown(x,.956*h,z,.157,.102,hair,5);
    if(old){
      for(let k=0;k<8;k++){
        let a=k*PI/4,b=a+PI/4;
        const r=(t,hf,rad)=>pt(x+rad*.158*sin(t),hf*h,z+rad*.198*cos(t)-.02);
        face(r(a,.96,1),r(b,.96,1),r(b,.988,.83),r(a,.988,.83),hair,null,.93+.1*sin(a));
        face(r(a,.988,.83),r(b,.988,.83),pt(x,1.006*h,z),null,hair)
      }
      face(pt(x-.102,.788*h,z-.178),pt(x+.102,.788*h,z-.178),pt(x,.654*h,z-.178),null,0xe3dbc5);
      beam(x,.778*h,z-.189,x,.669*h,z-.191,.022,0x403833);
      for(let side of [-1,1]){
        beam(x+side*.107,.788*h,z-.173,x+side*.029,.645*h,z-.176,.023,coat);
        box(x+side*.058,.92*h,z-.146,.024,.016,.018,0x442d27);
        box(x+side*.235,.437*h,z-side*stride,.102,.136,.092,skin)
      }
      beam(x,.917*h,z-.139,x,.892*h,z-.168,.016,skin)
    }
    else if(coat===blue||coat===white){
      box(x,.802*h,z,.394,.095,.379,0x0249af);
      for(let i=0;i<5;i++)box(x-.1,.773*h-.085*i,z-.183,.11,.088,.044,i%2?white:blue)
    }
  }
  function car(x,z){
    let c=pick([0xe5e5e3,0xba4036,0x4f6474,0x33609f,0xecedeb,0x36434d,0x919ca1,0x192a3e]);
    if(today&&hd){coche(x,z,c);return}
    box(x,.51,z,1.84,.65,4.2,c);box(x,1.02,z-.14,1.65,.56,2.4,0x344354);box(x,1.35,z-.13,1.64,.15,2.26,c);
    for(let a of [-1,1]){box(x+a*.54,.64,z+2.12,.53,.2,.08,white);box(x+a*.57,.58,z-2.12,.47,.16,.07,0xe7411a)}
    for(let a of [-1,1])for(let b of [-1,1])box(x+a*.84,.32,z+b*1.35,.24,.5,.56,0x253039)
  }
  // Lofted body: bonnet, glasshouse, wheel arches and separate wheels.
  function coche(x,z,c){
    const s=.96+rand()*.09,van=rand()<.12,tall=rand()<.35?.13:0,L=2.12*s;
    const low=[[-1,.42,.8],[-.985,.62,.87],[-.8,.78,.9],[-.42,.86,.91],[.42,.92,.91],[.82,.90,.9],[.985,.80,.86],[1,.44,.8]];
    const p=(q,y,w,k)=>pt(x+k*w,y,z-q*L);
    mat(3,()=>{
      for(let i=1;i<low.length;i++){
        const [a,h,w]=low[i-1],[b,g,u]=low[i];
        face(p(a,h,w,-1),p(b,g,u,-1),p(b,g,u,1),p(a,h,w,1),c);
        for(const k of [-1,1])face(p(a,h,w,k),p(b,g,u,k),p(b,.26,u*.98,k),p(a,.26,w*.98,k),c)
      }
      for(const q of [0,7]){const [a,h,w]=low[q];face(p(a,h,w,-1),p(a,.26,w,-1),p(a,.26,w,1),p(a,h,w,1),c)}
      face(p(-1,.26,.8,-1),p(1,.26,.8,-1),p(1,.26,.8,1),p(-1,.26,.8,1),0x14181b);
      const T=1.40+tall+(van?.32:0),f=van?.62:.5,r0=[-.44,.86,.86],r1=[-.17,T,.66],r2=[f,T-.02,.66],r3=[van?.95:.86,.9,.84];
      face(p(...r1,-1),p(...r2,-1),p(...r2,1),p(...r1,1),c);
      kind=2;
      face(p(...r0,-1),p(...r1,-1),p(...r1,1),p(...r0,1),0x2a343b);face(p(...r2,-1),p(...r3,-1),p(...r3,1),p(...r2,1),0x2a343b);
      for(const k of [-1,1])face(p(...r0,k),p(...r1,k),p(...r2,k),p(...r3,k),0x232c33);
      kind=3;
      for(const k of [-1,1]){
        for(const q of [.12,van?.5:.52])beam(...((v)=>[x+k*.865,.9,z-q*L,x+k*.675,T-.02,z-(q*.96)*L])(),.028,c);
        box(x+k*.62,.70,z+L*.985,.3,.12,.06,0xf4f6f6);box(x+k*.66,.74,z-L*.985,.24,.16,.06,0xa3151a);
        box(x+k*.98,.98,z+L*.3,.16,.12,.1,c);
        for(const q of [-.62,.62]){
          const n=12,R=.325,X=x+k*.80;
          for(let i=0;i<n;i++){
            const a=i*2*PI/n,b=(i+1)*2*PI/n,w=(t,h,d)=>pt(X+k*d,.325+h*sin(t),z-q*L+h*cos(t));
            face(w(a,R,-.1),w(b,R,-.1),w(b,R,.115),w(a,R,.115),0x15181a);
            face(w(a,R,.115),w(b,R,.115),w(b,.21,.118),w(a,.21,.118),0x1b1e20);
            face(w(a,.21,.105),w(b,.21,.105),pt(X+k*.09,.325,z-q*L),null,i%2?0xa9b0b4:0x596066)
          }
        }
      }
    })
  }

  const solids=[];
  flat=today&&hd;
  neighbourhood({mat,add,finish,year,local,pt,face,plane,panel,box,beam,tree,person,car,crown,rand,pick,tint,g,label,solids});
  seed=831;
  if(old){
    if(year!==1922)plane(0,.067,0,133,97,0xac986f);
    if(year<=1924){
      for(let a of [-1,1]){
        panel(0,.7,47*a,153,.14,0x987245);
        for(let i=-76;i<=76;i+=4)box(i,.6,47*a,.18,1.2,.18,0x836346)
      }
    }
  }else{
    const urban=year>=1974;
    if(!modern){
      let bz=year===1955?54:year===1974?52:60;
      plane(0,.07,(60-bz)/2,163,61+bz,urban?0xb7b5a7:0xc4b698);
      for(let a of [-1,1]){
        box(a*80,1.4,(60-bz)/2,.34,2.8,60+bz,0xd4cbb3);
        box(0,1.4,a>0?60:-bz,160,2.8,.34,0xd8d2ba)
      }
      for(let j=-75;j<76;j+=15){box(j,1.58,60.18,5,3.17,.35,0x3f5362);box(j,3.27,60.37,5.5,.26,1.32,0xc4b098)}
    }else{
      plane(0,.065,0,166,128,0xaaa99e);
      if(!today)for(let j=0;j<13;j++){
        let z=-44+7.45*j;
        plane(101,.077,z,37,.58,0x8e8d86);
        plane(101,.074,z+.36,37,.12,0xc0beba)
      }
    }
    if(urban){
      for(let j=0;j<9;j++){let x=-80+j*20;box(x,3.4,70,.15,6.8,.15,iron);box(x,6.9,70,.28,.18,1.55,steel)}
      for(let i=-74;i<=74;i+=8.7)if(i<-35||i>27)tree(i,68,7+rand()*2.2)
    }
    for(let j=0;j<(crowd?57:10);j++){
      let x=rand()*146-73;person(x,64.9+rand()*5);
      if(j%2===0)person(84+rand()*6,rand()*112-56)
    }
  }
  if(year===1922){
    finish(6,()=>plane(-1,.075,0,153,90,0xa88048));
    // A field edge and a winding footpath. The ears are individual
    // translucent clumps, staggered across three orientations.
    finish(21,()=>{
      for(let x=-76;x<75;x+=1.24)for(let z=-44;z<44;z+=.91){
        const X=x+rand()*.91,Z=z+rand()*.91;
        const path=-19.2-.44*Math.sin(Z*.129);
        if(Math.abs(X-path)<.63+.32*rand())continue;
        const h=.98+.42*rand()+.17*sin(X*.32)*cos(Z*.28);
        for(let a of [rand()*.62-.31,rand()*.93+.8,rand()*.61+2.06]){
          let k=.89+.24*rand(),u=k*cos(a),v=k*sin(a);
          face(pt(X-u+.073,h,Z-v),pt(X-u,.052,Z-v),pt(X+u,.052,Z+v),pt(X+u+.073,h,Z+v),pick([0xfff4dd,0xe7d2a7,0xf2e5c4,0xfffcf4]),[.002,.002,.998,.998])
        }
      }
    });
    for(let i=0;i<870;i++){
      let z=rand()*86-43,x=-19.2-.44*sin(z*.129)+(rand()-.5)*1.48;
      const v=rand()-.5;
      face(pt(x,.085,z),pt(x+.03,.086,z+.027),pt(x+.34*v,.104,z-.158),null,pick([0xdec186,0xb49256,0x765233]))
    }
    for(let j=-39;j<=39;j+=13){
      for(let i=0;i<3;i++)box(-80,.43,j+i*1.45,1.85,.86,1.35,0xd6ac53)
    }
    for(let j=0;j<3;j++)person(75+j*1.34,46)
  }
  // Playing surface. The 2001 municipal report gives 105.70 m.
  function pitch(){
    let length=year===2001?105.7:105,W=116,D=77,scale=17.31;
    const ww=W*scale,hh=D*scale;
    g.save();g.translate(8,8);
    const lawn=year<1974?['#718e48','#738f4b']:today?['#42782e','#558938']:['#649946','#74a74c'];
    g.fillStyle=lawn[0];g.fillRect(-6,-6,ww+12,hh+12);
    for(let i=0;i<20;i++){
      g.fillStyle=lawn[i%2];g.fillRect(ww/2+(i-10)*length/20*scale,-4,length/20*scale+1,hh+8)
    }
    let area=g.getImageData(3,3,2025,1343),arr=area.data;
    let rnd=17867;
    for(let i=0;i<arr.length;i+=4){
      rnd=Math.imul(rnd,48271)>>>0;let v=((rnd>>24)/128)*(old?14:7);
      arr[i]+=v;arr[i+1]+=v;arr[i+2]+=.77*v
    }
    g.putImageData(area,3,3);g.translate(ww*.5,hh*.5);g.scale(scale,scale);
    if(!modern){
      function wear(x,z,w,d,a){
        g.save();g.translate(x,z);g.scale(w,d);
        let fade=g.createRadialGradient(0,0,0,0,0,1);
        fade.addColorStop(0,'rgba(155,113,68,'+a+')');fade.addColorStop(1,'rgba(165,125,61,0)');
        g.fillStyle=fade;g.fillRect(-1,-1,2,2);g.restore()
      }
      for(let k=0;k<200;k++)wear((rand()-.5)*114,(rand()-.5)*75,2+rand()*11,1+6*rand(),.05+.14*rand());
      for(let d of [-1,1]){
        wear(d*51,0,7,10,.89);wear(d*51,0,4.4,6.1,.69);
        wear(0,d*36,68,4.6,.6);wear(d*18,0,18,8,.27)
      }
      wear(0,0,8,7,.6)
    }
    if(today){
      // Fine variation in mowing direction with a separate run-off margin.
      for(let i=0;i<12;i++){
        g.fillStyle=i%2?'rgba(246,242,196,.046)':'rgba(24,56,22,.031)';
        g.fillRect(-53,-34+68/12*i,106,68/12)
      }
      for(let i=0;i<730;i++){
        let x=(rnd>>>1)/2147483648*110-55;rnd=Math.imul(rnd,48271)>>>0;
        let z=(rnd>>>1)/2147483648*72-36;rnd=Math.imul(rnd,48271)>>>0;
        let a=g.createRadialGradient(x,z,0,x,z,1.4+(rnd%10)*.39);
        a.addColorStop(0,i%2?'#15321412':'#ffe8970c');a.addColorStop(1,'#42692100');
        g.fillStyle=a;g.fillRect(x-5,z-5,10,10)
      }
      for(let a of [-1,1]){
        g.fillStyle='#414641';g.fillRect(a*55.83,-38.5,a*2.7,77);
        g.fillStyle='#34423a';g.fillRect(-58,a*36.46,116,a*2.06)
      }
    }
    // Irregular wear in the mouth of each goal and interrupted mowing lines.
    g.save();
    const grainRand=()=>((rnd=Math.imul(rnd,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<1900;i++){
      const side=i%2?1:-1,x=(grainRand()-.5)*111,z=(grainRand()-.5)*70;
      const r=grainRand(),warm=grainRand()<.48;
      g.fillStyle=warm?'#d7c9740e':'#143b2710';
      g.beginPath();g.ellipse(x,z,.083+r*.22,.19+r*.77,.23*(r-.5),0,2*PI);g.fill();
      if(i<380){
        let X=side*(52.46-grainRand()**2*5.61),Z=(grainRand()-.5)*9.4;
        g.fillStyle=modern?(warm?'#bdad7438':'#3153294a'):(warm?'#cfbd8b84':'#80542e98');
        g.beginPath();g.ellipse(X,Z,.061+r*.28,.062+r*.122,grainRand()*PI,0,2*PI);g.fill()
      }
    }
    g.restore();
    g.strokeStyle=old?'#dedfc4':'#fbfff7';g.lineWidth=old?.164:today?.12:.196;g.fillStyle=g.strokeStyle;
    g.beginPath();g.arc(0,0,9.15,0,PI*2);g.stroke();g.beginPath();g.arc(0,0,today?.11:.24,0,PI*2);g.fill();
    g.beginPath();g.moveTo(0,-34);g.lineTo(0,34);g.stroke();
    g.strokeRect(-length/2,-34,length,68);
    for(let side of [-1,1]){
      g.save();g.scale(side,1);g.translate(-length/2,0);
      g.strokeRect(0,-20.16,16.5,40.32);g.strokeRect(0,-9.16,5.5,18.32);
      g.beginPath();g.arc(11,0,today?.11:.21,0,PI*2);g.fill();
      if(year>=1937){g.beginPath();g.arc(11,0,9.15,-.926,.926);g.stroke()}
      for(let end of [-1,1]){
        g.save();g.scale(1,end);g.beginPath();g.arc(0,-34,1,0,PI/2);g.stroke();g.restore()
      }
      g.restore();
    }
    if(year<1974)for(let i=0;i<3900;i++){
      const f=grainRand(),side=grainRand()>.5?1:-1;
      const [x,z]=i%3===0?[(f-.5)*.24,(grainRand()-.5)*68]:i%3===1?[side*52.5+(f-.5)*.24,(grainRand()-.5)*68]:[(grainRand()-.5)*105,side*34+(f-.5)*.235];
      g.fillStyle=grainRand()<.61?'#6c7849af':'#e4d8b8b8';g.fillRect(x,z,.037+grainRand()*.06,.048+grainRand()*.085)
    }
    g.restore();
    plane(0,.12,0,W,D,0xffffff,[8,8,ww+8,hh+8]);
    if(today)return;
    for(let a of [-1,1]){
      local(a*PI/2);
      let z=length/2;
      for(let b of [-1,1]){
        box(3.66*b,1.34,z,.15,2.44,.15,white);
        box(3.66*b,1.35,z+1.9,.068,2.45,.068,steel);
        beam(3.66*b,2.58,z,3.66*b,2.58,z+1.9,.047,white);
        for(let i=1;i<13;i++)beam(3.66*b,i*.19+.16,z,3.66*b,i*.19+.16,z+1.9,.012,white);
        box(34*b,.9,z,.056,1.58,.056,white);panel(34*b+.2,1.54,z,.42,.29,old?white:0xffdc37)
      }
      box(0,2.56,z,7.44,.15,.15,white);
      for(let i=0;i<=36;i++){
        let x=i*7.32/36-3.66;
        beam(x,.16,z+1.9,x,2.56,z+1.9,.012,white);beam(x,2.56,z+1.9,x,2.56,z,.012,white)
      }
      for(let i=0;i<=13;i++)box(0,.16+i*.185,z+1.9,7.33,.022,.022,white);
    }
    local();
    if(modern){
      for(let a of [-1,1]){
        local(a===1?0:PI);
        for(let i=-5;i<=5;i++){
          let msg=['DEPORTIVO ALAVÉS','VITORIA-GASTEIZ','MENDIZORROTZA','1921    •    ALAVÉS'][Math.abs(i)%4];
          if(a<0&&Math.abs(i)<=2)continue;
          panel(i*10.15,.73,37.7,10.14,.97,white,label(msg,i%2?'#103478':'#0d56c1'),-1);
          if(a<0&&Math.abs(i)<=2)continue;
          panel(i*10.15,.73,37.765,10.14,.97,0x213a5f)
        }
        local(a*PI/2);
        for(let i=-3;i<=3;i++)panel(i*10.43,.73,57.56,10.44,1,0x213a5f);
        for(let i=-3;i<=3;i++)panel(i*10.43,.73,57.5,10.44,1,white,label(i%2?'DEPORTIVO ALAVÉS':'VITORIA-GASTEIZ',i%2?'#103478':'#0d56c1'),-1)
      }
      local()
    }
  }
  function oldField(){
    for(let i=0;i<4;i++){
      local(PI*i/2);
      let back=i%2?66:48,width=i%2?96:132,dist=i%2?58:39;
      box(0,1.32,back,width,2.64,.24,0xf4efe2);
      box(0,.29,back,width,.55,.31,0xd7bf99);
      box(0,2.67,back,width,.088,.36,0xc3b9a6);
      if(i&&(year!==1930||i!==2))for(let k=-width/2+6;k<=width/2-4;k+=7.7)tree(i===1&&Math.abs(k)<4.4?44.7:k,back+3.45+rand()*2.2,7+rand()*6.5,k%3<1,0,true);
      for(let j=-width/2;j<=width*.5;j+=2){
        if(j%6===0)box(j,1.4,back,.23,2.75,.39,0xb4ad9c);
        if(!i&&Math.abs(j)===20)continue;
        box(j,.68,dist,.105,1.25,.12,0xf2eee2)
      }
      // Two openings in the rail lead to the lateral flights of stairs.
      function rail(mid,w){
        box(mid,1.15,dist,w,.14,.12,white);box(mid,.47,dist,w,.08,.08,white)
      }
      if(i)rail(0,width);
      else{
        rail(0,37);
        for(let side of [-1,1]){
          rail(side*43.25,45.5);
          for(let x of [18.5,20.5])box(side*x,.676,dist,.14,1.28,.14,white)
        }
      }
      if(i%2)for(let k=0;k<4;k++)box(0,.18+k*.185,59.7+k*1.12,68,.29+.37*k,1.14,0xa28859);
      if(i===2)for(let k=0;k<6;k++)box(0,.24+.19*k,40+k*.78,98,.38+.38*k,.81,0xa28859)
    }
    local();
    // The stone base, end stair, scissor bracing and flared capitals
    // are particularly legible in C. Yanguas's 1925 image.
    box(0,.55,39.86,37.18,.99,.42,0xd7bf99);
    box(0,1.04,39.81,37.28,.16,.53,0xe7d5b9);
    for(let j=-17.5;j<=18;j+=1.46){
      box(j,1.55,39.76,.102,1.01,.12,0xffeee0);
      for(let k of [-1,1])beam(j-.66,1.215,39.76,j+.66,1.85,39.76+k*.025,.026,0x92745c)
    }
    for(let k=0;k<8;k++){
      box(0,.46+.39*k,40.4+k*.86,37,.58,.86,0x916a45);
      if(k===4){
        // Stagger the short boards. The edges, gaps and nail heads are
        // especially visible while walking under the wooden roof.
        for(let q=-2;q<=2;q++){
          const Z=43.84+q*.17;
          let from=-18.51;
          for(let index=0;from<18.49;index++){
            const to=Math.min(18.5,from+(!index?1.98+.69*(q%3):3.1+.44*cos(7*index+q)));
            finish(2,()=>box((to+from)/2,2.286,Z,to-from-.009,.046,.163,tint(0xb78a5a,.84+.14*cos(q+index))));
            for(let nail of [from+.061,to-.06])if(nail>from&&nail<to)
              for(let d of [-1,1])plane(nail,2.311,Z+d*.047,.019,.019,0x503b28);
            from=to
          }
        }
        continue
      }
      box(0,.76+.39*k,40.36+k*.86,37,.12,.43,0xc79150);
      box(0,.93+.39*k,40.64+k*.86,36.98,.12,.055,0x916a45);
      box(0,1.10+.39*k,40.64+k*.86,36.98,.155,.05,0xc79150);
      for(let u=-17.85;u<=18;u+=2.98)box(u,.97+k*.39,40.67+.86*k,.05,.46,.075,0x4a3e34)
    }
    box(0,3.3,47.26,37,6.6,.24,0xe3d1a9);
    for(let j=-18;j<=18;j+=4){
      box(j,3.35,40,.19,6.7,.19,0xf1e3be);box(j,3.35,47.45,.22,6.7,.23,0x76513a);
      beam(j,4.6,40,j,6.4,42,.083,0x633f2e);
      box(j,2.62,40,.215,1.08,.22,0x896047);
      for(let h of [2.26,2.93,4.91]){
        box(j,h,40.122,.16,.122,.021,0x4d4541);
        for(let dir of [-1,1])box(j+dir*.049,h,40.139,.027,.027,.022,0xb39c77)
      }
      for(let y of [2.12,3.11,4.79,6.42]){
        box(j,y,40,.265,.133,.265,0x473b30);
        box(j,y-.09,40,.278,.043,.278,0xdbbc8b)
      }
      if(roof){
        beam(j,6.44,38.52,j,7.61,43.6,.10,0x76513a);
        beam(j,7.61,43.6,j,6.44,48.52,.10,0x76513a);
        beam(j,6.3,38.7,j,6.3,48.52,.089,0x633f2e);
        box(j,6.99,43.6,.13,1.29,.17,0x76513a)
      }
      for(let d of [-1,1])if(Math.abs(j+d)<19)beam(j,4.84,40,j+d*1.17,6.58,40,.072,0xe8dfce);
      box(j,1.3,39.86,.22,1.82,.22,0xece3d6);
      if(j<18){
        panel(j+2,5.13,47.52,3.61,1.8,0x446069);
        box(j+2,5.08,47.096,1.89,1.43,.12,0x76513a);
        for(let side of [-1,1])for(let row of [-1,1])
          panel(j+2+side*.435,5.08+row*.319,47.026,.79,.57,row===1?0x53676a:0x343d3c);
        box(j+2,4.36,47.01,2.03,.095,.33,0xc79150);
        for(let side of [-1,1])box(j+2+side*.95,5.14,47.03,.083,1.5,.099,0xdac6a0);
        beam(j,1,47.56,j+4,3.6,47.56,.082,0x815b3c);
        beam(j+4,1,47.56,j,3.6,47.56,.082,0x815b3c)
      }
    }
    for(let s of [-1,1]){
      box(s*19.48,.105,39.14,1.98,.21,.45,0xd4cbb7);
      box(s*19.48,.19,39.57,1.98,.38,.45,0xd4cbb7);
      for(let n=0;n<16;n++){
        const h=.54+.19*n;
        box(s*19.48,h/2,40+n*.43,1.98,h,.442,0xd4cbb7);
        if(n%2===0)box(s*20.39,h+.52,40+n*.43,.08,1.04,.08,white)
      }
      for(let y of [1.01,1.49])beam(s*20.39,y,40,s*20.39,y+2.86,46.47,.062,white);
      const X=s*20.495;
      face(pt(X,.22,39.8),pt(X,.08,47.12),pt(X,3.56,47.12),pt(X,.49,39.8),0xf3ebdf);
      for(let i=0;i<4;i++){
        let A=i*PI/2,B=A+PI/2;
        beam(X,1.64+.57*sin(A),46.14+.52*cos(A),X,1.64+.57*sin(B),46.14+.52*cos(B),.048,0x6a4835)
      }
    }
    for(let j=-18;j<=18;j+=.55)box(j,1.52,39.83,.065,1.06,.08,0xb8a894);
    box(0,2.08,39.83,36.1,.12,.19,0xf2efdf);
    if(roof){
      for(let i=0;i<27;i++){
        let v=38.4+i*.4;
        box(0,7.576-Math.abs(v-43.6)*.2423,v,38.08,.121,.137,0x76513a)
      }
      finish(11,()=>{for(let j=-19;j<19;j+=.5){
        for(let s of [-1,1])face(pt(j,7.78,43.6),pt(j,6.52,43.6+s*5.2),pt(j+.5,6.52,43.6+s*5.2),pt(j+.5,7.78,43.6),pick([0x9b4832,0xb55d42,0xba6046,0xa55239]),null,s===1?1.12:.9)
      }});
      for(let z of [38.4,48.8])box(0,6.43,z,38.3,.28,.2,0xf4eee0);
      for(let a of [-1,1]){
        face(pt(a*19,6.52,38.4),pt(a*19,6.52,48.8),pt(a*19,7.78,43.6),null,0xe0c699);
      }
    }
    for(let j=-24;j<30;j+=6.6)tree(j,52+rand()*2,12.4+rand()*3);
    local(PI/2);
    for(let j of [-3.1,3.1])box(j,2,66.2,.72,4,.72,0xd7bf99);
    box(0,1.6,66.24,5.6,3.2,.4,0x634733);box(0,3.87,66.3,7.47,1.15,.86,0xefe3c4);
    for(let d of [-1,1]){
      box(3.1*d,.54,66.26,.98,1.08,.94,0xd7bf99);
      box(3.1*d,3.22,66.26,.93,.23,.97,0xe3d1a9);
      box(3.1*d,1.102,66.26,1.07,.15,1.01,0xd4cbb7);
      box(d*.049,1.644,66.493,.09,3.23,.116,0x35403e);
      box(d*.189,1.38,66.507,.099,.36,.15,0xc59b4f);
      for(let y of [.42,1.94,2.994]){
        box(d*2.15,y,66.481,1.25,.126,.063,0x34363a);
        for(let l of [1.73,2.49])box(d*l,y,66.524,.044,.043,.037,0xbfb5a4)
      }
      for(let n=1;n<14;n++)box(d*n*.199,1.69,66.45,.013,3.2,.021,0x31271e)
    }
    box(0,4.474,66.29,7.82,.16,1.38,0xc4bda9);
    box(0,3.266,66.34,7.53,.152,1.24,0xc4bda9);
    finish(14,()=>plane(0,.067,68.5,8,4.25,0xbcaf98));
    panel(0,3.91,66.77,7.1,1,white,label('STADIUM','#f5e6bf','#493a27'));
    local();if(crowd)for(let i=0;i<40;i++)person(rand()*110-55,-39.55);
    if(crowd)for(let i=0;i<88;i++)person(-58.58-rand()*1.25,rand()*61-33)
  }
  // The cantilevered, glazed drum is visible in ATHA-SCH-PC-25661.
  function radio(){
    local(PI);
    const z=52.1,plaster=0xf2eee3,trim=0x465059;
    box(0,4.35,z,3.38,8.7,3.08,plaster);
    for(let i of [-1,1]){
      box(i*1.52,9.43,z,.33,1.94,3.05,plaster);
      beam(i*1.54,10,z-1.42,i*1.54,11.31,z-2.37,.135,plaster);
      box(0,9.37,z+i*1.46,2.77,1.24,.05,0x597686);
      box(.41,9.37,z+i*1.52,.045,1.28,.04,trim)
    }
    box(0,10.64,z,3.52,1.18,3.22,plaster);
    const circle=(a,h,r)=>pt(sin(a)*r,h,z+cos(a)*r);
    const steps=28,da=PI*2/steps;
    function drum(h,t,r,q,c,glass=false){
      for(let i=0;i<steps;i++){
        let a=i*da,b=a+da;
        face(circle(a,h,r),circle(a,t,q),circle(b,t,q),circle(b,h,r),c,null,
        (glass?.85:.91)+.13*sin(a)-.11*cos(a)+(glass?.13*cos(i*1.62):0))
      }
    }
    drum(11,11.15,0,2.95,plaster);drum(11.15,12.05,2.95,2.98,plaster);
    drum(12.05,12.17,3.09,3.09,trim);
    drum(12.17,13.89,2.87,3.09,0x638497,true);
    for(let i=0;i<steps;i++){
      let a=i*da;beam(2.89*sin(a),12.12,z+2.89*cos(a),3.12*sin(a),13.9,z+3.12*cos(a),.04,trim)
    }
    drum(13.89,14.04,3.1,3.16,trim);drum(14.03,14.18,3.12,3.92,plaster);
    drum(14.18,14.29,3.92,3.92,trim);drum(14.29,14.37,3.92,0,0xe9e9de);
    for(let i of [-2,0,2])box(i,14.55,z-2.85,.068,.59,.071,trim);
    panel(0,15.16,z-2.85,5.25,.98,white,label('RADIO VITORIA','#eeece1','#232d32'),-1);
    local()
  }
  function manualBoard(){
    local(PI+.79,-63.9,-46.5);
    const ink=0x283436,board=0xe6e4da;
    for(let i of [-5,-2,2,5])box(i,3.76,0,.24,7.53,.24,iron);
    box(0,6.74,0,12.3,.28,2.42,board);
    for(let side of [-1,1]){
      box(5.55*side,7.91,0,1.4,2.11,2.08,board);
      box(5.55*side,8.03,-1.07,1.15,.84,.12,ink);
      box(5.55*side,9.08,0,1.67,.17,2.49,iron)
    }
    for(let j=0;j<4;j++){
      box(0,7.42+j*1.05,0,9.71,1,.75,j%2?ink:board);
      for(let side of [-1,1]){
        panel(side*1.05,7.42+j*1.05,-.4,1.72,.92,white,label('0  0',j%2?'#eeeee6':'#313735',j%2?'#313735':'#eeeee6'),-1);
        box(side*3.35,7.42+j*1.05,-.4,2.16,.135,.04,j%2?board:ink)
      }
    }
    for(let j=0;j<22;j++)box(6.11+j*.24,6.71-j*.3,0,.28,.13,1.56,0x666d6c);
    beam(6.12,7.6,-.84,11.4,1,-.84,.067,iron);local()
  }
  function lights(){
    if(year===1974){
      for(let a of [-1,1])for(let b of [-1,1]){
        local(Math.atan2(a*64,b*45),a*64,b*45);
        for(let k of [-1,1]){
          beam(k*.92,0,0,k*.46,27.5,0,.13,steel);
          for(let j=0;j<11;j++)beam(k*(.92-j*.04),j*2.5,0,-k*(.88-j*.04),(j+1)*2.5,0,.055,iron)
        }
        box(0,27.82,0,5.3,3.55,.48,iron);
        for(let j=-2;j<3;j++)for(let i=-1;i<2;i++)box(j*.96,27.82+i,-.3,.77,.77,.35,0xffedb5)
      }
      local();return
    }
    for(let side of [0,2]){
      if(work&&side===2)continue;
      local(side*PI/2);
      let h=side?15:19.1;
      for(let i=-5;i<=5;i++){
        let x=9.6*i;
        if(side&&i===0&&year<1993)continue;
        if(side||roof){
          box(x,side?h/2:18.04,41,.16,side?h:2.17,.16,iron);
          box(x,h,41,1.79,.94,.46,iron);
          for(let j=-1;j<2;j++)box(x+j*.54,h,40.71,.41,.69,.32,0xfff0cc)
        }
      }
    }
    local()
  }
  function generalRoof(front,w){
    const c=0x7f8175,post=0x3e5971;
    const H=z=>10.26-.133*(z-front);
    for(let j=0;j<56;j++){
      let x=(j/56-.5)*w;
      for(let z of [front-.7,front+6]){
        let end=z<front?front+6:front+12.05;
        if(z>front&&Math.abs(x+1)<2)end=front+11.37;
        face(pt(x,H(z),z),pt(x,H(end),end),pt(x+w/56,H(end),end),pt(x+w/56,H(z),z),tint(c,j%2?.97:1.04))
      }
    }
    box(0,10.05,front-.72,w,.63,.24,0x65727b);
    for(let x=-52;x<=52;x+=8){
      if(!x&&year<1993)continue;
      for(let z of [front+2.4,front+11.67])box(x,H(z)/2,z,.17,H(z),.17,post);
      beam(x,H(front-.7)-.16,front-.7,x,H(front+12)-.16,front+12,.14,post);
      for(let v of [-1,1])beam(x,8.05,front+2.4,x,H(front+2.4+v*2)-.14,front+2.4+v*2,.076,post)
    }
  }
  function simpleStand(i){
    local(i*PI/2);
    let front=i%2?58:39,w=i%2?72:111,N=i===2?18:14;
    for(let j=0;j<N;j++){
      let h=.48+j*.31,d=front+j*.72;
      box(0,h/2,d,w,h,.73,j%2?0xa9a399:0xb6b1a6,1);
      if(i===0&&year===1955&&j>=4){
        box(0,h+.485,d,48,.97,.74,0xcac6b6);
        box(0,h+1.025,d,47.88,.15,.46,0x715741)
      }
      if(j%4===0&&j>0){
        for(let k=-w/2+1;k<w/2-5;k+=7){
          if(i===0&&Math.abs(k+2.6)<26)continue;
          box(k,h+.42,d,.063,.87,.065,0x454e4c);box(k+2.56,h+.85,d,5.2,.065,.065,0x424e4b)
        }
      }
    }
    if(i===2&&year>=1984&&roof)generalRoof(front,w);
    let cw=i===0?48:i===1?(year===1955?36:72):i===3&&year>=1974?72:0;
    if(cw&&roof){
      let z=front+5.9;
      box(0,8.59,z,cw,.32,11.1,0x879391);
      for(let u=-cw*.5;u<cw*.5;u+=3){
        beam(u,8.4,z-5.49,u,8.4,z+5.4,.077,0x443f3a);
        for(let t of [-1,1])beam(u,7.64,z+t*4.12,u,8.41,z+t*2.93,.061,0x4b4c43);
        beam(u,7.64,z-4.12,u,7.64,z+4.12,.071,0x4b4c43);
        for(let k=0;k<8;k++)beam(u,7.64+(k%2)*.75,z-4.12+k*1.03,u,7.64+((k+1)%2)*.75,z-3.09+k*1.03,.036,0x5d6052)
      }
      box(0,7.2,z+5.36,cw,2.8,.16,0xd2c6af);
      for(let k=-cw*.5;k<=cw*.5;k+=6){
        box(k,4.25,front+.51,.16,8.52,.16,0x65706b);
        beam(k,6.66,front+.51,k,8.4,front+4,.083,iron);
        box(k,4.22,z+5.42,.25,8.52,.25,iron);box(k,8.81,z,.09,.13,11.16,steel)
      }
      if(i===0){
        box(0,2.1,front+2.46,48,1.43,.31,0xf0ede2);
        panel(0,2.13,front+2.26,32,1.33,white,label('A   L   F   A','#e6e2d6','#23384b'),-1)
      }
    }
    local()
  }
  function westFacade(){
      const W=74,B=58+29*.817;
      // West gate. Recessed gallery, pale concrete fins and an open colonnade.
      const stone=0xf3ebdf;
      box(0,3.29,B,W,6.58,.42,stone);
      box(0,9.75,B-2.65,W,6.6,.24,0x475967);
      for(let k=0;k<8;k++)box(0,8.68+.54*k,B-2.35+k*.454,W,.21,.54,0x918b83);
      box(0,11.02,B-.78,W,.46,2.41,0xc3b9ab);
      box(0,6.44,B+.56,W,.38,1.48,0xb9b4ab);
      box(0,15.21,B+.16,W,4.27,1.73,stone);
      for(let j=0;j<20;j++){
        let x=(j+.5)*W/20-W/2;
        box(x,10.06,B+.61,.36,7.36,1.13,stone);
        beam(x,11.02,B+1.14,x,13.07,B+1.66,.14,stone);
        box(x,13.12,B+1.13,.37,.31,1.36,stone);
        box(x,10.6,B+1.27,.13,.43,.13,0x595c5c);
        box(x,11.31,B+1.6,.168,.16,.61,0x595c5c);
        box(x,11.22,B+1.89,.34,.15,.39,0xefe9d8);
        box(x,5.94,B+.38,3.69,.75,.23,0x84959d);
        for(let l=-4;l<=4;l++)box(x+l*.39,5.96,B+.55,.045,.79,.055,0xc0c0b9);
        if(j>=14){
          for(let t=0;t<(j>=17?2:1);t++)for(let k of [-.88,.88]){
            box(x+k,15.95-t*1.03,B+1.106,1.59,.897,.13,0x415764)
          }
        }
        let edge=B+1.63;
        if(j===6||j===15||j===16){
          box(x,2.35,B+.31,3.65,4.73,.19,0x444d55);
          for(let r of [-1,1]){
            box(x+r*1.53,1.86,edge,.57,3.7,.32,iron);
            box(x+r*1.53,3.94,edge,.96,.29,.45,white);
            for(let k=0;k<8;k++)box(x+r*(1.46-k*.083),1.88,edge,.03,3.7,.048,0x97a4af)
          }
          if(j===6)panel(x,4.46,edge+.11,3.69,1.18,white,label('1   ATEA  ·  PUERTA','#194385'))
        }else{
          box(x,2.26,edge,3.67,4.51,.38,0xc2c5c8);
          if(today&&(j===14||j===17)){
            finish(20,()=>panel(x,2.26,edge+.216,3.65,4.46,0xbfbfbf,[.002,.002,.998,.998]))
          }else if([4,7,14,17].includes(j)){
            panel(x,2.26,edge+.21,3.65,4.46,0x173863);
            for(let k=-2;k<=2;k++)panel(x+k*.69,3.12,edge+.24,.38,2.57,k%2?0xaac7d9:0x155aa6);
            panel(x,1.19,edge+.26,3.2,.88,white,label('ALAVÉS   ·   1921','#0e519f'))
          }else{
            for(let k=-2;k<=2;k++)box(x+k*.82,2.26,edge+.22,.04,4.51,.07,0x7d8a95)
          }
        }
      }
      for(let j=0;j<24;j++)box(0,13.32+j*.17,B+1.04,W,.034,.067,0xb1a99c)
  }
  // Each straight stand is built in a local coordinate system facing -Z.
  function stand(i){
    local(i*PI/2);
    const end=i%2,main=i===2,F=end?58:39,W=end?74:112,N=29,run=.817,rise=.442,B=F+N*run,
      back=main?19.35:18.3,front=main?18.72:17.2,step=W/(end?6:8),m=modern||work,
      paint=modern?blue:0x53789a;
    const sign=main?'DEPORTIVO ALAVÉS':i===1?'MENDIZORROTZA':i===0?'DEPORTIVO ALAVÉS':'VITORIA-GASTEIZ';
    let stencil;
    if(today&&!end){
      let tmp=document.createElement('canvas');tmp.width=206;tmp.height=29;
      const b=tmp.getContext('2d');b.fillStyle='white';b.font='bold 17px sans-serif';b.textAlign='center';
      b.fillText(main?'DEPORTIVO ALAVÉS':'ALAVÉS',103,20,180);stencil=b.getImageData(0,0,206,29).data
    }
    for(let j=0;j<N;j++){
      let h=.79+j*rise,z=F+(j+.5)*run;
      const c=(m&&!(work&&main))?0x879baa:0xb4b3ad;
      plane(0,h,z,W,run+.009,c);
      panel(0,h-.23,z-run*.5,W,.47,tint(c,.67),null,-1);
      for(let s of [-1,1])face(pt(s*W/2,h,z-run/2),pt(s*W/2,.12,z-run/2),pt(s*W/2,.12,z+run/2),pt(s*W/2,h,z+run/2),0x8e9ba2);
      if(work&&main&&j>=20){
        if(j===20)box(0,h+.5,z,W,.98,.17,0x93999a)
      }else if(m||i===0){
        let qty=Math.floor(W/.535);
        for(let l=0;l<qty;l++){
          let x=(l+.5)*W/qty-W*.5,dist=Math.abs(((x+W/2)%step)-step/2);
          if(dist<.81||(dist<1.62&&j>=9&&j<15)||j===8)continue;
          let pale=stencil?stencil[((28-j)*206+205-Math.floor(l/qty*206))*4+3]>125:
            end&&today?(Math.floor((x+W/2)/step)%3===1&&dist<2.8):((l+2)%19<4);
          let paintSeat=pale?0xf9fcff:pick([0x0e65d1,0x1560c1,0x1166cc,0x1152bb,0x246cc3,0x1352a9]);
          if(!m)paintSeat=j%4<2?0x386393:0x628db7;
          let a=pt(x-.241,h+.26,z+.16),b=pt(x+.241,h+.26,z+.16);
          finish(15,()=>face(pt(x+.232,h+.72,z+.245),b,a,pt(x-.232,h+.72,z+.245),paintSeat,[.003,.003,.997,.997]));
          finish(16,()=>face(a,pt(x-.241,h+.25,z-.196),pt(x+.241,h+.25,z-.196),b,paintSeat,[.003,.003,.997,.997],1.14));
        }
      }else if(j%4===0){
        for(let k=-W/2+1;k<W/2-5;k+=7){
          box(k,h+.42,z,.075,.87,.075,0x465b68);box(k+2.56,h+.85,z,5.2,.073,.073,0x435769)
        }
      }
      for(let k=step/2-W/2;k<W/2;k+=step){
        plane(k,h+.018,z,1.39,.68,0xddd8c8);
        if(m)plane(k,h+.03,z-.32,1.4,.1,0xffdb66)
      }
    }
    for(let k=step/2-W/2;k<W/2;k+=step){
      box(k,6.09,F+10,3.4,2.52,2.1,iron);
      panel(k,5.88,F+8.934,2.96,2.31,0x19293b,null,-1);
      box(k,7.46,F+10,3.81,.26,2.44,white);
      for(let a of [-1,1])beam(k+a*1.61,5.49,F+7,k+a*1.61,8.5,F+12.6,.063,0xd3dde1);
    }
    box(0,.63,F-.2,W,1.2,.24,modern?blue:steel);
    if(work&&main){
      box(0,6.65,B,W,13.3,.3,0x989d9a);
      for(let j=-56;j<=56;j+=7)box(j,7.44,B,.35,14.88,.59,0x929896)
    }else if(modern&&i===1){
      westFacade()
    }else{
    box(0,7.48,B,W,14.96,.21,0x647b90);
    box(0,14.05,B,W,2.65,.43,0x32516c);
    // Glazing, steel frames and service doors.
    for(let i=0;i<W;i+=3.5)box(i+.17-W*.5,13.92,B-.29,.088,2.6,.28,steel);
      let p=end?10:14;
      box(0,6.55,B+.01,W,.33,1.32,white);
      box(0,11.06,B+.08,W,.28,1.23,white);
      box(0,14.4,B+.12,W,1.14,.47,0x567d96);
      box(0,15.82,B,W,1.86,.45,0xa9bbc5);
      let unit=W/p;
      for(let j=0;j<p;j++){
        let x=(j+.5)*unit-W/2;
        box(x,2.76,B+.3,unit-.11,5.43,.68,j%3?0xb5baba:0x8799ad);
        box(x,1.75,B+.73,unit*.7,3.5,.18,j%3?0x344964:0x123a77);
        for(let k=-2;k<=2;k++)box(x+k*.87,1.72,B+.85,.062,3.45,.09,steel);
        box(x,8.74,B+.43,unit-.09,4.24,.4,0x477387);
        for(let k=-2;k<=2;k++){panel(x+unit*k/5,8.77,B+.657,unit/5-.058,3.88,pick([0x49778b,0x7393a6,0x668ca4,0x46647b,0x547b91]))}
        box(x-unit/2,8.22,B+.86,.35,16.44,.45,steel);
        box(x,4.73,B+.82,unit,1.8,.29,modern?0x0e519f:0x78818a);
        if(modern&&j%3===0&&(!end||Math.abs(x)>11))panel(x,4.76,B+1,unit-.43,1,white,label('ALAVÉS   ·   1921','#0e519f'))
      }
      box(0,12.41,B+.44,W,2.28,.53,modern?0x154684:0x6d828b);
      for(let s of [-1,1]){
        box(s*W*.39,12.45,B+.94,W*.22,.28,.16,white);
        box(s*W*.39,12.98,B+.94,W*.22,.13,.16,white)
      }
      panel(0,12.46,B+1.11,Math.min(W*.53,43),2.2,white,label(sign,modern?'#154684':'#6d828b'));
      if(modern&&end){
        box(0,6.09,B+1.3,38,.51,2.6,0xb7c5ca);
        panel(0,5.18,B+1.08,13.52,1.33,white,label('TAQUILLAS  ·  LEIHATILAK','#104489'))
      }
    }
    if(roof&&!(work&&main)){
      let Z=F-.52,P=B+1.12;
      const color=main&&modern?(today?0xc0caca:0xd9e1d8):modern?(today?0x8db2d0:0x5086bb):0x82919a;
      const height=z=>mix(front,back,(z-Z)/(P-Z));
      for(let k=0;k<Math.round(W);k++){
        let a=k-W/2;
        let c=tint(color,main&&modern?(k%9===1?.83:1+rand()*.082):.93+rand()*.12);
        finish(17,()=>face(pt(a,front,Z),pt(a,back,P),pt(a+1.01,back,P),pt(a+1.01,front,Z),c));
        if(k%2===0)beam(a,front+.05,Z,a,back+.05,P,.057,tint(c,1.29));
      }
      box(0,front-.48,Z,W,1.02,.24,white);
      box(0,front-.79,Z-.14,W,.46,.17,paint);
      box(0,back-.56,P,W,1.22,.39,0xd9e2e5);
      for(let j=1;j<5;j++){
        let z=Z+(P-Z)*j/5;box(0,height(z)-.23,z,W,.32,.22,steel)
      }
      let section=W/(end?6:9);
      for(let k=0;k<=(end?6:9);k++){
        let x=k*section-W/2;
        beam(x,front-.28,Z,x,back-.28,P,.125,white);
        beam(x,front-1.09,Z,x,back-2.36,P,.14,white);
        for(let j=0;j<10;j++){
          let a=Z+j*(P-Z)/10,b=Z+(j+1)*(P-Z)/10;
          beam(x,height(a)-(j%2?.28:1.09+.127*j),a,x,height(b)-(j%2?1.09+.127*(j+1):.28),b,.084,steel)
        }
        box(x,back/2-.65,P-.45,.33,back-1.25,.36,white);
        if(main&&modern){
          // Exposed steelwork above the south cantilever, visible from the pools.
          const truss=0x425770;
          beam(x,front+.26,Z,x,back+3.79,P-4.25,.135,truss);
          beam(x,back+3.79,P-4.25,x,back+.12,P,.14,truss);
          for(let j=0;j<5;j++){
            let a=mix(Z,P-4.25,j/5),b=mix(Z,P-4.25,(j+1)/5);
            beam(x,height(a)+.11,a,x,mix(front+.26,back+3.79,(j+1)/5),b,.079,truss)
          }
          if(k<9){
            beam(x,back+3.79,P-4.25,x+section,back+3.79,P-4.25,.09,truss);
            beam(x,back+3.79,P-4.25,x+section,back+.15,P,.081,truss)
          }
        }
        if(!main){
          box(x,9.1,F+4.4,.22,14.86,.22,0xe5edeb);
          beam(x,13.19,F+4.4,x,front-.8,Z,.109,steel)
        }
      }
      if(modern){
        for(let j=0;j<(end?25:47);j++){
          let x=(j+.5)*W/(end?25:47)-W/2;
          box(x,front-.26,Z-.33,1.29,.89,.34,0x293d53);
          panel(x,front-.28,Z-.52,1.09,.61,0xfff8d3,null,-1)
        }
        if(end){
          box(0,front-1.08,Z-.49,11.78,4.12,.51,0x102740);
          panel(0,front-1.05,Z-.78,11.5,3.83,white,label('0   –   0','#11213b'),-1)
        }else {box(0,front-1.3,Z-.24,19.1,1.33,.16,ink);panel(0,front-1.32,Z-.34,19,1.2,white,label('DEPORTIVO ALAVÉS','#103478'),-1)}
      }
    }
    local()
  }
  function corners(){
    for(let sx of [-1,1])for(let sz of [-1,1]){
      const corner=(k,s,h)=>{let ends=[[56,63.8],[73.3,63.8],[82.8,54.3],[82.8,37]],a=ends[k];
        return [sx*mix(56+2*k/3,a[0],s),h,sz*mix(39-2*k/3,a[1],s)]};
      for(let j=0;j<29;j++){
        const s=j/29,t=(j+1)/29,h=.79+.442*j;
        for(let k=0;k<3;k++){
          let col=j===8?0xb3b4af:!today&&j%6<2?0xe0ecef:k===1?0x2061bf:0x216fce;
          face(corner(k,s,h),corner(k,t,h),corner(k+1,t,h),corner(k+1,s,h),col);
          face(corner(k,s,h-.46),corner(k,s,h),corner(k+1,s,h),corner(k+1,s,h-.46),tint(col,.72));
          let a=corner(k,t,h),b=corner(k+1,t,h),N=Math.floor(Math.hypot(a[0]-b[0],a[2]-b[2])/.55);
          for(let l=0;l<N;l++){
            let f=(v,dy)=>[mix(a[0],b[0],v),h+dy,mix(a[2],b[2],v)];
            face(f(l/N,.12),f((l+.89)/N,.12),f((l+.89)/N,.62),f(l/N,.62),tint(col,1.15))
          }
        }
      }
      for(let k=0;k<3;k++){
        let a=corner(k,1,0),b=corner(k+1,1,0);
        let len=Math.hypot(b[0]-a[0],b[2]-a[2]);
        local(Math.atan2(a[2]-b[2],b[0]-a[0]),(b[0]+a[0])/2,(b[2]+a[2])/2);
        if(sx>0){
          box(0,7.79,0,len,15.58,.47,0xeee9e1);
          box(0,9.65,0,len,6.31,.53,k===1?0x9f9e99:0x42546a);
          for(let j=0;j<5;j++){
            let x=(j+.5)*len/5-len/2;
            if(k!==1)box(x,9.74,0,.39,6.71,1.34,0xeee9e1);
            box(x,14.64,0,len/5-.17,1.22,.55,0x4c6069);
            if(k!==1)box(x,2.51,0,len/5-.43,5.02,.56,j%3?0x344354:0x14376a)
          }
        }else{
        box(0,7.79,0,len,15.58,.4,0xc0cbd0);
        for(let j=0;j<6;j++){
          let x=len*((j+.5)/6-.5);
          box(x,8.54,0,len/6-.13,4.29,.48,0x53788c);box(x,2.26,0,len/6-.09,4.52,.47,k===1?0x18437c:0x5c758a)
        }
        box(0,5.24,0,len,1.77,.57,blue);box(0,12.41,0,len,2.28,.71,0x154684);
        box(0,14.48,0,len,1.06,.7,0x52748a);
        }
        if(roof){
          const h=sz<0?19.35:18.3;
          box(0,h-1.93,0,len,3.86,.53,sx>0?0xd4d0c8:0xa9bbc8);
          if(sz<0&&k===0){
            local();
            let x=56*sx;
            // Last bay turns the corner above the end stand.
            beam(80*sx,23.1,-48,80*sx,23.1,-34,.139,iron);
            beam(80*sx,23.1,-48,72*sx,23.14,-59.6,.139,iron);
            beam(80*sx,23.1,-34,72*sx,23.14,-59.6,.115,iron);
            for(let j=0;j<2;j++){
              let a=-48+j*14;
              beam(80*sx,23.1,a,82*sx,18.8,a-5.3,.14,iron);
              beam(80*sx,23.1,a,82*sx,18.8,a+8.7,.128,iron);
              beam(80*sx,23.1,a,57*sx,18.7,-38,.114,iron)
            }
            beam(x,23.14,-59.6,x+16*sx,23.14,-59.6,.15,0x50687d);
            beam(x+16*sx,23.14,-59.6,x+16*sx,h,-63.8,.14,0x50687d);
            beam(x+16*sx,23.14,-59.6,x+25*sx,h,-48,.14,0x50687d);
            beam(x+16*sx,23.14,-59.6,x,h,-63.8,.1,iron);
            beam(x+16*sx,23.14,-59.6,x,h,-39,.12,iron);
            beam(x+16*sx,23.14,-59.6,x+25*sx,h,-37,.12,iron)
          }
          let c=today?0x8aafcc:0x5086bb;
          let a=corner(k,0,17.2),b=corner(k+1,0,17.2),u=corner(k,1,h),v=corner(k+1,1,h);
          face(a,b,v,u,tint(c,k===1?1.02:.96));
          local();for(let j=0;j<=7;j++){
            let f=j/7;beam(mix(a[0],b[0],f),17.28,mix(a[2],b[2],f),mix(u[0],v[0],f),h+.08,mix(u[2],v[2],f),.058,0x7bb2ce)
          }
          if(k===0&&sz<0)face(a,u,[u[0],h,u[2]],[a[0],18.72,a[2]],steel)
        }
        local()
      }
    }
  }
  function works(){
    for(let a of [-1,1]){
      let x=a*69;box(x,.2,-46,19,.19,26,0xb89c73);
      for(let j=0;j<7;j++)box(x-6+j*1.5,.84,-43,.72,1.52,10,0x95836f);
      for(let j=0;j<6;j++)box(x-5+j*2.35,.8,-57,2.25,1.36,.63,j%2?white:0xd9502a)
    }
    let x=-71,z=-54;
    box(x,16,z,1.37,32,1.37,0xf2a527);box(x+12,32,z,46,.81,1.3,0xf0af32);
    for(let i=0;i<18;i++)beam(x-11+i*2.55,32+(i%2)*1.7,z,x-8.45+i*2.55,32+((i+1)%2)*1.7,z,.14,0xe09814);
    box(x-8.3,31.2,z,4.4,2.28,2.17,0x616668);box(x+2,30.6,z,2.59,2.5,2.3,0x587989);
    beam(x-10,32.8,z,x,37,z,.08,iron);beam(x,37,z,x+33,32.8,z,.08,iron);box(x,34.5,z,.33,5,.3,0xefaf29);box(x+28,24,z,.074,16,.07,iron)
  }
  if(year>1922)pitch();
  if(year===1924||year===1930)oldField();
  if(today)estadioActual({hd,add,mat,seats,solids,co:()=>co,si:()=>si,roof,crowd,pick,rand,local,pt,face,plane,panel,box,beam,tint,finish,label,west:westFacade});
  else if(year>=1955){
    for(let i=0;i<4;i++){
      if(work||modern||i===0&&year>=1974||i%2&&year>=1984)stand(i);
      else simpleStand(i)
    }
    if(year<1993)radio();
    if(year<1998)manualBoard();
    if(year>=1974&&year<2001)lights();
    if(work)works();
    if(modern)corners()
  }
  if(year>1922){
    local();
    const low=year<1974;
    if(!today)finish(10,()=>{
      const fringe=(x,z,L,H,angle)=>{
        const vx=L*cos(angle)*.5,vz=L*sin(angle)*.5;
        face(pt(x-vx,.092+H,z-vz),pt(x-vx,.092,z-vz),pt(x+vx,.092,z+vz),pt(x+vx,.092+H,z+vz),0xb1b791,[.003,.003,.996,.996])
      };
      for(let s of [-1,1]){
        for(let i=0;i<285;i++)fringe(rand()*114-57,s*(34.9+rand()*3.43),.2+rand()*.67,low?.11+rand()*.19:.066+rand()*.078,(rand()-.5)*1.76);
        for(let i=0;i<195;i++)fringe(s*(53.18+rand()*4.41),rand()*75-37.5,.3+rand()*.58,low?.15+rand()*.12:.082,PI*.5+rand()-.5);
      }
    })
  }
  flat=false;kind=0;
  // Field figures form the last contiguous portion of the vertex buffer.
  const actors=[];
  terraces({volumen:hd,year,people,roof,crowd,g,rand,pick,local,pt,face,box,panel,plane,beam,crown,label,actors,cursor:()=>n});
  const walkers=promenade({year,people,local,cursor:()=>n,box,beam,face,pt});
  const extra=(actors.length?actors.at(-1).end-actors[0].first:0)+n-walkers[0].first;
  let v=verts;if(n+extra>v.length){v=new Float32Array(n+extra);v.set(verts)}v=v.subarray(0,n+extra);
  const model={v,count:n,year,roof,atlas,solids,crowd,actors,walkers};
  model.glass=new Float32Array(glass);model.seats=seats;model.fans=[];model.cheer=[];
  if(crowd&&seats.length){
    const cloth=[0x1b59ad,0x1b59ad,0x0f4aa3,0xf1f3f6,0xe4ecf6,0x1a2a3e,0x23272d,0x2a3440,0x3567a6,0x5a5f66,0x7a2f2a,0x8d8a80,0x43484f,0xc9ccd0,0x2c4a34];
    for(let i=0;i<seats.length;i+=5){
      const [x,y,z,a]=seats.slice(i,i+4),j=Math.round((y-.79)/.442);
      if(rand()<.085||!hd&&z>39&&Math.abs(x)<56&&(j===7||j===9))continue;
      const end=x< -56&&j<9,up=rand()<(end?.34:.06);
      (up?model.cheer:model.fans).push(x,y+(up?.12:0),z,a+(rand()-.5)*.12,end&&rand()<.5?0x1b59ad:pick(cloth))
    }
  }
  if(!hd)bakeShadow(model);
  return model
}

