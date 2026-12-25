/* Fictional visitors. Material 22 is a sheet of synthetic portraits. Only
   the front of a shaped head uses it. No archive photograph is modified. */
function makePeople({year,pt,face,finish,tint,beam,box,local}){
  const old=year<1974;
  const skin=[0xc08b71,0xdeaa8b,0xcd9678,0xd5a186,0xd7a285,0xd3a18a,0x854e39,0xb57858];
  const hair=[0x554838,0x281e1a,0x382921,0xb2aca3,0x533b27,0x61554e,0x241d1b,0x251d1a];
  const cut=[416,420,424,422,441,432,441,429],eye=[199,201,216,202,214,209,211,216];
  const coat=[0x614f42,0x524e4b,0x344656,0x4b3b37,0x4e5243,0x635e59,0x716251,0x7d695b,0x88816a,0x3e3a37];
  const tops=[0xece9db,0x1b5baf,0x182439,0x32609b,0x1851a1,0x184793,0x343a44,0x564f4b,0xeff4f9,0x303f58,0x233d5b];
  const select=(a,n)=>a[(n>>>0)%a.length];
  const who=n=>select(old?[0,1,7,3,5,4,0,1,2,7,4,3,1,7]:[1,2,3,4,5,6,7,0,4],n);
  function ellipsoid(x,y,z,w,h,d,c,n=7){
    const sample=(i,l)=>pt(x+w*l[0]*sin(i*2*PI/n),y+l[1]*h,z+d*l[0]*cos(i*2*PI/n));
    const steps=[[.21,-.94],[.965,-.22],[.88,.5],[.13,.97]];
    for(let i=0;i<n;i++)for(let j=1;j<4;j++){
      const lo=steps[j-1],hi=steps[j];
      face(sample(i,lo),sample(i+1,lo),sample(i+1,hi),sample(i,hi),c,null,.56+j*.134+.11*cos(i*2*PI/n))
    }
  }
  function portrait(x,y,z,id,turn=0,hat=0,fine=true,tilt=0,scale=1){
    const col=skin[id],hc=hair[id],sx=cos(turn),sz=sin(turn),ct=cos(tilt),st=sin(tilt);
    const point=(u,h,d)=>{
      const v=d*ct+h*st;
      return pt(x+scale*(u*sx+v*sz),y+scale*(h*ct-d*st),z+scale*(v*sx-u*sz))
    };
    const n=fine?10:5,baseX=(id%4+.5)*.25,baseY=Math.floor(id/4)/2;
    const width=[.089,.079,.075,.082,.08,.075,.081,.078][id];
    const rows=fine?[
      [.115,.55,.051,.035,.057],[.082,.92,.089,.009,.165],
      [.036,1,.10,.003,.34],[.011,1,.094,0,eye[id]/512],
      [-.019,.992,.10,-.002,.479],[-.037,.96,.095,-.004,.535],
      [-.068,.885,.09,-.006,.635],[-.10,.694,.083,-.008,.745],[-.122,.38,.058,-.024,cut[id]/512]
    ]:[[.105,.73,.079,.01,.095],[.048,1,.099,0,.28],[-.016,.995,.10,0,.475],[-.084,.814,.088,-.007,.706],[-.121,.39,.066,-.02,cut[id]/512]];
    const W=[135,125,116,132,126,122,127,129][id]/1536;
    const cell=(i,r)=>{
      const row=rows[r],u=sin(PI*(i/n-.5)),p=Math.sqrt(Math.max(0,1-u*u));
      const nose=fine?[0,0,.002,.009,.022,.029,.006,.003,0][r]*(Math.abs(u)<.1?1:0):0;
      const d=row[3]-row[2]*Math.pow(p,.74)-nose;
      return [point(width*row[1]*u,row[0],d),baseX+u*W*row[1],baseY+row[4]*.5]
    };
    finish(22,()=>{
      for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
        const a=cell(i,j-1),b=cell(i,j),c=cell(i+1,j),d=cell(i+1,j-1);
        // Vertex UVs follow the narrowing jaw and forehead individually.
        face(a[0],b[0],c[0],d[0],0xacacac,[a[1],a[2],d[1],d[2],b[1],c[1],b[2]],.78+.22*sin(PI*(i+.5)/n))
      }
    });
    const long=(id===2||id===5),m=fine?7:4;
    for(let j=1;j<rows.length;j++){

      const r=rows[j-1],s=rows[j];
      const back=(a,r)=>point(width*r[1]*cos(a),r[0],r[3]+Math.max(.061,r[2])*1.15*sin(a));
      for(let i=0;i<m;i++){
        const a=PI*i/m,b=PI*(i+1)/m;
        const c=long||r[0]>-.013||r[0]>-.068&&i&&i<m-1?hc:col;
        face(back(a,r),back(b,r),back(b,s),back(a,s),c,null,.81+.13*cos(a+.8))
      }
    }
    const cap=(u,v,r,d,k=0)=>point(cos(u)*r,v,sin(u)*d+k);
    function layers(shape,col,n){
      for(let i=0;i<n;i++)for(let j=1;j<shape.length;j++){
        const a=i*PI*2/n,b=(i+1)*PI*2/n,l=shape[j-1],r=shape[j];
        face(cap(a,...l),cap(b,...l),cap(b,...r),cap(a,...r),col,null,.67+.097*j+.136*cos(a+1.5))
      }
    }
    if(fine){
      for(let k of [-1,1]){
        const v=point(k*width,-.009,.002);
        const a=point(k*(width-.01),.02,-.018),b=point(k*(width+.013),.009,-.009);
        face(a,b,point(k*(width+.006),-.038,-.012),point(k*(width-.009),-.042,-.018),col,null,.91);
        face(b,v,point(k*width,-.036,.01),point(k*(width+.006),-.038,-.012),col,null,.64)
      }
    }
    if(long)layers([[-.116,.091,.064,.057],[-.049,.101,.079,.048],[.069,.094,.084,.032],[.122,.048,.055]],hc,8);
    if(!hat)layers([[.069,width+.006,.092,.008],[.101,.075,.085,.011],[.126,.045,.052,.009],[.136,0,0]],hc,fine?11:7);
    else if(hat===1)layers([[.049,.089,.099],[.063,.104,.133,-.011],[.08,.12,.125],[.125,.094,.093,.019],[.139,0,0]],0x313137,fine?12:7);
    else if(hat===2)layers([[.051,.095,.114],[.056,.158,.17],[.065,.158,.168],[.069,.102,.107],[.148,.091,.1],[.166,0,0]],0x756654,9);
    else if(hat===3)layers([[.04,.094,.108],[.118,.095,.109],[.168,.041,.046],[.178,0,0]],0x192331,8);
    else layers([[.06,.09,.108],[.068,.099,.156,-.051],[.077,.101,.11],[.127,.078,.093],[.144,0,0]],0x154784,9)
  }
  // Clothing follows the joints. The head turns independently of the shoulders.
  function limb(a,b,r,s,c,n=5){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz),v=Math.hypot(dy,dz)||.001;
    const p=(u,R,t)=>{
      const x=R*cos(t),z=R*sin(t);
      return pt(u[0]+x*v/l,u[1]-x*dx*dy/(v*l)+z*dz/v,u[2]-x*dx*dz/(v*l)-z*dy/v)
    };
    for(let j=0;j<n;j++){
      const u=j*2*PI/n,w=(j+1)*2*PI/n;
      face(p(a,r,u),p(b,s,u),p(b,s,w),p(a,r,w),c,null,.83+.17*cos(u))
    }
  }
  function torso(y,h,lean,color,w,smart,n=8){
    const row=[[y,w*.86,.132,.02],[y+.21,w*.80,.128,-lean*.4],[h-.27,w*.95,.133,-lean],[h-.20,w*.93,.121,-lean],[h-.155,w*.72,.104,-lean],[h-.125,w*.42,.082,-lean],[h-.10,.062,.066,-lean]];
    const at=(i,k)=>{let [Y,W,D,Z]=row[k];return pt(W*sin(i*2*PI/n),Y,Z+D*cos(i*2*PI/n))};
    for(let j=1;j<row.length;j++)for(let i=0;i<n;i++)face(at(i,j-1),at(i+1,j-1),at(i+1,j),at(i,j),color,null,.70+Math.min(j,3)*.08+.121*cos(i*2*PI/n+1.3));
    if(smart){
      face(pt(-.072,h-.126,-lean-.11),pt(.072,h-.126,-lean-.11),pt(0,h-.409,-lean-.142),null,0xe3dbc8);
      for(let s of [-1,1])face(pt(s*.067,h-.121,-lean-.11),pt(s*.127,h-.201,-lean-.127),pt(s*.1,h-.207,-lean-.139),pt(0,h-.404,-lean-.148),color,null,1.34);
      face(pt(-.022,h-.155,-lean-.128),pt(.022,h-.155,-lean-.128),pt(.02,h-.308,-lean-.146),pt(-.015,h-.308,-lean-.146),0x6e3a2d)
    }
  }
  function seated(y,seed,early,detail=true){
    let state=seed>>>0;
    const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
    const id=who(Math.floor(91*rnd())),suit=select(early?coat:tops,Math.floor(rnd()*122));
    const woman=id===2||id===5,legs=select([0x323640,0x3e3931,0x484441,0x5d5044,0x293345],state>>>5);
    const h=y+.674+rnd()*.13,lean=.047+rnd()*.162,broad=(woman?.178:.187)+rnd()*.033,turn=(rnd()-.5)*1.5;
    const hat=early?(woman?(rnd()<.59?3:0):select([1,0,2,1,1,1,0,1],state>>>4)):(rnd()<.146?4:0);
    const up=!early&&rnd()<.15,handAtChin=!up&&rnd()<.18;
    torso(y,h,lean,suit,broad,early&&!woman);
    limb([0,h-.181,-lean],[0,h-.047,-lean-.04],.073,.063,skin[id]);
    portrait(0,h,-lean-.042,id,turn,hat,detail,(rnd()-.6)*.265,.919+rnd()*.115);
    if(!early&&rnd()<.51){
      for(let w of [-1,1])for(let i=0;i<5;i++){
        const z=-lean-.141+.017*i;
        const a=k=>pt(w*(.071+.05*k),h-.148-.061*i,z);
        face(a(0),a(1),pt(w*.115,h-.211-.061*i,z+.017),pt(w*.066,h-.211-.061*i,z+.017),i%2?0xf9f7f0:0x034eaf)
      }
    }
    for(let s of [-1,1]){
      const knee=[s*(.096+.049*rnd()),y+.037,-.31-.093*rnd()],shoe=[s*.114,y-(early?.305:.244),knee[2]+.035];
      limb([s*.086,y+.061,.04],knee,.099,.08,legs);limb(knee,shoe,.077,.061,legs);
      if(detail)ellipsoid(shoe[0],shoe[1]-.02,shoe[2]-.057,.072,.054,.123,0x2d2623,5);
      const hand=up?[s*.237,h+.259,-lean-.19]:handAtChin&&s===1?[.031,h-.073,-lean-.154]:[s*.093,y+.156,-.399];
      const elbow=[s*.211,up?h-.003:y+.19,-lean-.103];
      ellipsoid(s*(broad-.04),h-.222,-lean,.073,.073,.077,suit,detail?8:6);limb([s*(broad-.036),h-.225,-lean],elbow,.071,.058,suit);limb(elbow,hand,.061,.043,suit);
      if(detail)ellipsoid(...hand,.044,.061,.045,skin[id],5)
    }
  }
  // A spectator on his feet, looking down the terrace at the pitch.
  function standing(y,seed,early,fine){
    let state=seed>>>0;
    const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
    const id=who(Math.floor(91*rnd())),woman=id===2||id===5,suit=select(early?coat:tops,Math.floor(rnd()*122));
    const legs=select([0x323640,0x3e3931,0x484441,0x5d5044,0x293345],state>>>5),h=y+1.5+.1*rnd()-(woman?.07:0),turn=(rnd()-.5)*.9;
    const hat=early?(woman?3:select([1,1,2,1,0,1],state>>>4)):0,arms=rnd()<.4;
    for(let s of [-1,1]){
      limb([s*.09,y+.93,0],[s*.1,y+.08,.01],.1,.06,legs,6);ellipsoid(s*.105,y+.05,-.05,.055,.05,.13,0x2d2623,5);
      ellipsoid(s*.15,h-.222,-.03,.073,.073,.077,suit,6);
      const elbow=[s*.23,h-.47,-.02],hand=arms?[s*.04,h-.42,-.25]:[s*.22,h-.72,-.09];
      limb([s*.16,h-.225,-.03],elbow,.071,.058,suit,6);limb(elbow,hand,.06,.043,suit,6);ellipsoid(...hand,.04,.055,.042,skin[id],5)
    }
    torso(y+.86,h,.03,suit,woman?.175:.195,early&&!woman,8);
    limb([0,h-.181,-.03],[0,h-.047,-.06],.066,.058,skin[id],6);portrait(0,h,-.066,id,turn,hat,fine,-.06,.97)
  }
  return {seated,standing,portrait,limb,ellipsoid,skin,torso,who}
}

// A small, continuously populated stretch of the tree-lined paseo. Its
// centre is defined by the same two coordinates as the kerbs in barrio.js.
function promenade({year,people,local,cursor,box,beam,face,pt}){
  const persons=[],early=year<=1955;
  const {portrait,limb,ellipsoid,skin,torso,who}=people;
  const tones=early?[0x514334,0x645f52,0x443630,0x3e4543,0x35373f,0x53463c]:[0x1d4373,0x726853,0x154582,0x384553,0x94372b,0x253048,0x284687];
  // Distance along the path from the tree at the north end.
  const layout=[[218,-1.23,-1],[218.8,-.4,-1],[227,.9,1],[202,1.37,1],[236,-1.1,-1],
    [251,.54,1],[251.6,1.27,1],[274,-1.3,-1],[301,1.5,1],[186,-.93,-1],[153,1.05,1],[132,-1.48,-1],
    [91,.68,1],[75,-1.46,-1],[46,.92,1],[17,-1.43,-1],[164,-.61,-1],[115,1.57,1],[313,-.37,-1]];
  layout.forEach(([s,lane,d],i)=>{
    const a=-.55433+(d<0?PI:0),x=40+.5264*s+.8503*lane,z=155-.8503*s+.5264*lane;
    const seed=i*17+2*year;
    const id=who(seed),coat=tones[(seed+i*3+Math.floor(i/2))%tones.length],legs=early?0x3f3c3b:0x303d50;
    const f=id===2||id===5,h=1.547+.117*sin(seed*.717)-(f?.024:0);
    const walker={a,x,z,d,s,lane,first:cursor(),arms:[],legs:[],seed,speed:i<2||i===5||i===6?1.09:1.04+.18*cos(seed*.75)};
    local(a,x,z);
    for(let k of [-1,1]){
      const thigh=cursor();
      limb([.096*k,.971,.004],[.102*k,.531,-.01],.102,.074,legs,9);
      const shin=cursor();
      limb([.102*k,.557,-.01],[.11*k,.099,.009],.075,.058,legs,9);
      const shoe=cursor();
      ellipsoid(.11*k,.084,-.043,.082,.062,.141,0x332a23,7);
      walker.legs.push([thigh,shin,shoe,cursor(),k]);
      const arm=cursor();
      ellipsoid(.168*k,h-.222,-.04,.073,.074,.077,coat,9);
      limb([.172*k,h-.225,-.04],[.212*k,h-.47,-.005],.071,.056,coat,9);
      limb([.212*k,h-.455,-.005],[.218*k,h-.715,-.09],.057,.043,coat,9);
      ellipsoid(.217*k,h-.745,-.105,.036,.078,.046,skin[id],7);
      walker.arms.push([arm,cursor(),k,h-.19])
    }
    walker.body=cursor();
    torso(early?.796:.907,h,.043,coat,f?.187:.212,early&&!f,14);
    if(early&&f){
      limb([0,.931,0],[0,.488,0],.176,.192,coat,12)
    }else if(!early&&i%3!==0){
      ellipsoid(0,h-.142,-.037,.141,.064,.13,0x0d4892,9);
      for(let j=0;j<6;j++)box(.077,h-.183-j*.063,-.183+.0045*j,.09,.065,.037,j%2?0xedece4:0x174d96)
    }else if(early&&i%3===0){
      box(-.266,h-.954,-.084,.126,.31,.423,0x62402d);
      box(-.267,h-.829,-.084,.134,.069,.426,0x896044)
    }
    limb([0,h-.207,-.047],[0,h-.053,-.067],.071,.065,skin[id],7);
    portrait(0,h,-.073,id,.209*sin(seed),early?(f?3:i%3===0?2:1):i%5===0?4:0,true,-.064);
    walker.end=cursor();persons.push(walker)
  });
  local();return persons
}

