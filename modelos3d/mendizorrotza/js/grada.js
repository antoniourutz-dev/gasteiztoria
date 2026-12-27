// Two crowd strips, drawn locally into the unused end of the texture atlas.
// The cards follow each row separately and leave stairs and entrances clear.
function terraces({volumen=false,year:Y,people,roof,crowd,g,rand,pick,local,pt,face,box,panel,plane,beam,crown,label,actors,cursor}){
  if(Y===1922)return;
  const old=Y<=1930,seat=Y>=1998,modern=Y>=2001,blue=0x0953ac,white=0xfaf8ed,iron=0x5b7182;
  const coats=Y<=1955;
  const hues=coats?['#594c47','#473f39','#293d49','#83644a','#9d8a65','#ebe0c7','#424246']:['#1b59ad','#0949a5','#f1f3eb','#d8e6f4','#1a2a3e','#3567a6','#202934','#293b52','#1a426d','#eee6d0','#486888','#3f414f','#cc7c42'];
  // Horizontal sections of a figure are rings [height, half width, depth,
  // forward lean]. Normals and colours distinguish cloth, skin and headwear.
  function form(x,z,rows,c,n=6){
    const sample=(row,j)=>{
      const [y,w,d,b=0]=row;
      return pt(x+w*sin(PI*2*j/n),y,z+d*cos(PI*2*j/n)+b)
    };
    for(let i=1;i<rows.length;i++)for(let j=0;j<n;j++){
      const lo=rows[i-1],hi=rows[i],f=.87+.13*cos((j+.5)*2*PI/n+1.3);
      if(hi[1]===0)face(sample(lo,j),sample(lo,j+1),sample(hi,j),null,c,null,1.08*f);
      else face(sample(lo,j),sample(lo,j+1),sample(hi,j+1),sample(hi,j),c,null,f)
    }
  }
  function grandstand(){
    // Occupied benches have a clear aisle at row four. A few people
    // are looking into the row rather than directly at the centre spot.
    for(let row=0;row<8;row++){
      if(row===4)continue;
      for(let j=-30;j<=30;j++){
        if(rand()<.18||Math.abs(j)%10===0||row===3&&j< -13)continue;
        let x=j*.586+rand()*.054,z=40.39+.86*row,y=.82+row*.39;
        local(.41*(rand()-.5)-x*.018,x,z);
        const seed=(row*2671037+(j+31)*12263+Y*289)>>>0;
        people.seated(y,seed,true,row===3||row===5||Math.abs(x)>14.9);
        for(let k=0;k<8;k++)rand()
      }
    }
    local()
  }
  function homeSupport(){
    // The accessible gallery is between rows eight and ten. Keep every
    // stair, opening and the entire cross-aisle clear for the visitor.
    for(let j of [7,9])for(let l=0;l<216;l++){
      let x=(l+.5)*112/216-56;
      if(j===7&&(Math.abs(x)>51||[0,10.6,21.2,31.8,42.4].some(k=>Math.abs(k-Math.abs(x))<.61)))continue;
      if(j===9&&([45.2,35.2,15.08].some(a=>Math.abs(a-Math.abs(x))<2.13)||[45.2,35.2,25.13,15.08,5.025].some(a=>Math.abs(a-Math.abs(x))<.735)))continue;
      if((j*7+l*23)%17<3||TELEFONO&&Math.abs(x+9)>19)continue;
      const z=39+(j+.5)*.817,h=1.101+j*.442;
      local(-x*.008+.136*sin(l*202),x,z);
      people.seated(h,2026*37+13777*l+122249*j,false,Math.abs(x+18.7)<8||Math.abs(x)<3)
    }
    local()
  }
  if(crowd){
    g.save();g.clearRect(1023,1800,1025,248);
    function oval(x,y,w,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,PI*2);g.fill()}
    function stroke(x,y,u,v,d,c){g.strokeStyle=c;g.lineWidth=d;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
    g.lineCap='round';
    for(let strip=0;strip<2;strip++){
      let row=1807+strip*118;
      for(let j=0;j<28;j++){
        let x=1031+j*36+18,y=row+33+rand()*12;
        let hair=pick(['#302626','#422d26','#836452','#aaa294','#292528','#482d22']),skin=pick(['#d09a74','#c79573','#efbc91','#b77b57','#f2bf9e','#935d45']);
        let shirt=pick(hues),up=!coats&&rand()<(Y<=1984?.075:.17);
        let fit=strip===0;
        let knee=fit?y+42:y+49;
        stroke(x-4,y+29,x-6,knee,10,'#233047');stroke(x+4,y+29,x+6,knee,10,'#27324a');
        for(let side of [-1,1]){
          stroke(x+side*6,knee,x+side*7,row+102,8,'#202834');
          stroke(x+side*7,row+101,x+side*10,row+104,7,'#151921');
          let h=up?y-5:y+29;
          stroke(x+side*9,y+13,x+side*14,h,7,shirt);
          oval(x+side*14,h+(up?-3:3),3.1,4,skin)
        }
        stroke(x,y+15,x,y+32,21,'#223041');stroke(x-1,y+14,x-1,y+30,20,shirt);
        if(!coats&&rand()<(Y<=1984?.08:.26))for(let k=-1;k<=1;k++)stroke(x+k*7,y+11,x+k*6,y+35,3.8,k===0?'#0455ce':'#fafafa');
        if(!coats&&rand()<(Y<=1984?.14:.43)){
          stroke(x-9,y+9,x+9,y+11,4,'#e9edf4');stroke(x-3,y+10,x-5,y+29,5,'#1253b1');
          for(let k=0;k<3;k++)stroke(x-6,y+13+k*6,x-3,y+13+k*6,2.4,'#fbfff7')
        }
        oval(x,y,6.8,8.6,hair);oval(x+.3,y+1.5,5.7,6.8,skin);
        oval(x,y-4.9,6.8,3.7,hair);stroke(x-2.7,y+1,x+2.7,y+1,1,'#775347');
        if(films[22]){
          const id=(j*5+strip*3+(old?1:0))%8;
          g.save();g.beginPath();g.ellipse(x,y,6.42,8.35,0,0,2*PI);g.clip();
          g.drawImage(films[22],(id%4)*128+15,(id>>2)*256+4,98,216,x-6.44,y-8.4,12.9,17.1);
          g.restore()
        }
        if(coats||rand()<.17){oval(x,y-5,7.3,4.7,coats?hair:shirt);stroke(x-7,y-3,x+8,y-3,2,coats?'#352e28':'#f9faf3')}
        if(up){
          stroke(x-16,y-10,x+16,y-10,6,'#06489e');
          for(let k=-2;k<=2;k++)stroke(x+7*k,y-12,x+7*k,y-8,3,'#f5fbff')
        }
      }
    }
    g.restore();
    // Heights and density are interpretative, not a reconstruction of a specific gate.
    function fans(x,y,z,w,standing=false){
      if(w<.6)return;
      if(Y===2026&&volumen)return;
      const n=Math.min(28,Math.max(1,Math.round(w/.56))),j=Math.floor(rand()*(29-n));
      let u=1031+j*36,v=1807+(standing?118:0);
      panel(x,y+(standing?.947:.578),z,w,standing?1.79:1.17,0xffffff,[u,v,u+36*n,v+110],-1)
    }
    // Cards show a face on both sides. Around the visitor's place in the
    // stand they are replaced by figures that look at the pitch.
    const cerca=TELEFONO?9:17;
    function vecinos(x,y,z,w,standing){
      // In 2026 every seat already has its own supporter.
      if(Y===2026)return;
      const n=Math.max(1,Math.round(w/.6));
      for(let k=0;k<n;k++){
        const px=x-w/2+(k+.5)*w/n,seed=(Math.round(z*100)*7919+Math.round(px*100)*104729+Y*31)>>>0;
        // The row in front of the 1955 viewpoint leaves a gap to see the pitch.
        if(seed%11<2||standing&&z>43&&z<45.3&&Math.abs(px-2.8)<1.7)continue;
        local(-px*.008,px,z);
        if(standing)people.standing(y+.05,seed,coats,Math.abs(px-2.8)<5);else people.seated(y,seed,coats,false)
      }
      local()
    }
    if(old)grandstand();
    if(Y===2026&&!volumen)homeSupport();
    for(let i=0;i<4;i++){
      local(PI*i/2);
      if(old){
        if(i){
          let n=i===2?5:3,N=i===2?6:4,step=i===2?.78:1.123;
          for(let j=0;j<n;j++)for(let col=-N;col<N;col++){
            let x=(col+.5)*8.08;
            if(rand()<.09)continue;
            fans(x,.42+j*.38,(i%2?59.17:40.1)+j*step,7.99,true)
          }
        }
        continue
      }
      const large=Y>=1998||i===0&&Y>=1974||i%2&&Y>=1984,F=i%2?58:39;
      if(large){
        const W=i%2?74:112,N=i%2?6:8,step=W/N;
        for(let j=0;j<29;j++){
          if(j===8||Y===2026&&i===0&&(j===7||j===9)||(Y===2026&&i===2&&j>=22)||(i===2&&Y===1998&&j>=20))continue;
          if(Y<1998&&i!==0&&j%2)continue;
          for(let k=0;k<=N;k++){
            let x=k*step-W/2;
            if((Y===1993&&rand()<.46)||(Y===1984&&rand()<.25))continue;
            if(i===0&&j<=14&&Math.abs(x)<12)continue;
            if(Y===2026&&((i===2&&Math.abs(x)<7&&j<9)||(j>=9&&j<15&&i===2&&Math.abs(x)<8)))continue;
            let w=step-((j>=9&&j<15)?3.9:2.24);
            if(!k||k===N){w/=2;x+=(!k?1:-1)*w/2}
            if(volumen&&!i&&j<13&&Math.abs(x)<cerca+7)vecinos(x,.825+j*.442,F+(j+.53)*.817,w,false);
            else fans(x,.825+j*.442,F+(j+.53)*.817,w,Y<1998&&i!==0)
          }
        }
      }else{
        let w=i%2?72:110;
        for(let j=1;j<(i===2?18:14);j+=2)for(let x=-w/2+5;x<w/2-2;x+=10){
          if(Y===1993&&rand()<.3)continue;
          if(Y===1955&&!i&&j===3)continue;
          if(i===2&&Math.abs(x)<4&&j>13)continue;
          const y=.525+j*.31+(Y===1955&&!i&&Math.abs(x)<25&&j>=4?1:0);
          if(volumen&&!i&&Math.abs(x)<cerca)vecinos(x,y,F+j*.72,9.3,true);
          else fans(x,y,F+j*.72,9.3,true)
        }
      }
    }
    if(modern)for(let sx of [-1,1])for(let sz of [-1,1]){
      local(Math.atan2(sx,sz),sx*56,sz*39);
      for(let j=2;j<29;j++){
        if(j===8)continue;
        let w=(j+1)*.84;
        fans(-w*.26,.8+.442*j,(j+.62)*.909,w*.46);fans(w*.26,.8+.442*j,(j+.62)*.909,w*.46)
      }
    }
    local()
  }
  // Touchline details, substitutions and seating.
  if(Y>=1974&&Y!==2026){
    local(Y>=1998?PI:0);
    for(let side of [-1,1]){
      let x=side*12.7,z=37.23;
      let w=modern?11:7;
      box(x,.29,z,w,.36,1.94,0x414f56);
      box(x,1.29,z+.83,w,1.89,.12,0x384f66);
      for(let j=0;j<Math.floor(w/.63);j++){
        let a=x-w/2+.38+j*.63;
        box(a,.77,z,.51,.21,.56,blue);box(a,1.12,z+.19,.51,.77,.17,0x1458a3)
      }
      for(let j=0;j<=4;j++){
        let a=x-w/2+j*w/4;
        beam(a,.17,z+.85,a,2.2,z+.85,.046,white);
        beam(a,2.2,z+.85,a,2.42,z-.68,.047,white)
      }
      box(x,2.27,z+.27,w,.15,1.36,0x90a7b3);
      box(x,2.35,z-.55,w,.27,.39,blue);
      panel(x,2.34,z-.76,w*.58,.22,white,label('DEPORTIVO ALAVÉS','#103478'),-1)
    }
    if(modern){
      box(0,1.41,38.52,4.87,2.72,1.65,0x1f3146);
      box(0,2.92,37.61,5.34,.53,3.68,0x044599);
      panel(0,2.92,35.74,4.85,.49,white,label('MENDIZORROTZA','#103478'),-1);
      for(let d of [-1,1])box(d*2.52,1.47,37.72,.21,2.93,3.57,blue)
    }
    local()
  }
  if(!crowd)return;
  // A generic scene on match day. Individual players are not identified.
  // Sweep a fitted profile around a bone. Adjacent spans share the
  // same rings, including the hems and the ribbing on the socks.
  function sleeve(a,b,profile,n=7){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const len=Math.hypot(dx,dy,dz),k=Math.hypot(dy,dz);
    const ux=k/len,uy=-dy*dx/(k*len),uz=-dz*dx/(k*len),vy=dz/k,vz=-dy/k;
    const ring=([f,r])=>Array.from({length:n},(_,i)=>{
      const x=r*cos(i*2*PI/n),z=r*sin(i*2*PI/n);
      return pt(a[0]+f*dx+x*ux,a[1]+f*dy+x*uy+z*vy,a[2]+f*dz+x*uz+z*vz)
    });
    let last=ring(profile[0]);
    for(let i=1;i<profile.length;i++){
      const row=profile[i],next=ring(row);
      for(let j=0;j<n;j++){
        const l=(j+1)%n,f=.84+.18*cos((j+.5)*2*PI/n+.29);
        face(last[j],last[l],next[l],next[j],row[2],null,f)
      }
      last=next
    }
  }
  function jersey(sy,lean,shirt,home,stripe){
    const spec=[
      [.957,.174,.144,.012,.76],[1.046,.186,.139,.002,.96],
      [1.093,.165,.122,-.015,.82],[sy-.225,.216,.139,-lean*.74,1],
      [sy-.135,.239,.127,-lean,.97],[sy-.083,.199,.103,-lean,1.05],
      [sy-.068,.09,.082,-lean,1.04]
    ];
    const vertex=([y,w,d,b],i)=>{const a=(i-.5)*PI/9;return pt(w*sin(a),y,b+d*cos(a))};
    for(let j=1;j<spec.length;j++){
      const l=spec[j-1],h=spec[j];
      for(let k=0;k<18;k++){
        const blueBand=home&&[0,2,7].includes(k%9);
        face(vertex(l,k),vertex(l,k+1),vertex(h,k+1),vertex(h,k),blueBand?stripe:shirt,null,h[4]*(.88+.12*sin(k*PI/9+.5)))
      }
    }
  }
  function footballer(x,z,team,phase,keeper=false){
    const id=pick(Y<1974?[1,4,7,1,4,7]:[1,6,7,4,1,4,6]);
    const skin=people.skin[id];
    const home=team===0&&!keeper;
    const shirt=keeper?(old?0x495058:0xedb635):home?white:team===1?(old?0x863e37:0xb22a34):0x222836;
    const stripe=0x16478c,pants=home?(old?0x263d60:blue):team===1&&old?0xefe7d4:0x212633;
    let direction=Math.atan2(x-1,z-1)+.15;
    if(Math.hypot(x,z)<4.8)direction=Math.atan2(x,z);
    local(direction,x,z);
    let actor={x,z,direction,phase,legs:[],arms:[],first:cursor()};
    actors.push(actor);
    let stride=sin(phase),lean=.114+.09*Math.abs(stride),sy=1.585+rand()*.09;
    for(let l of [-1,1]){
      const first=cursor();
      let knee=-.16+l*stride*.093,fy=.207,fz=.012+l*stride*.157;
      const hip=[l*.094,1.021,0],cap=[l*.119,.627,knee],ankle=[l*.129,fy,fz];
      const sock=home?stripe:team===1?0x252635:0x17181c,band=home?white:shirt;
      const hem=old?.69:modern?.515:.426;
      sleeve(hip,cap,[[-.128,.062],[.087,.119,pants],[hem-.08,.101,pants],[hem,.107,pants],
        [hem+.013,.083,pants],[.85,.074,skin],[1,.068,skin],[1.091,.052,skin]],8);
      sleeve(cap,ankle,[[-.016,.055],[.038,.07,sock],[.094,.071,sock],[.158,.072,band],[.191,.072,sock],
        [.242,.071,band],[.39,.075,sock],[.82,.042,sock],[1,.046,sock]]);
      const leather=old?0x302724:team===1?0x293345:0x25212b;
      form(l*.132,fz,[[.124,.068,.142,-.057],[.144,.078,.152,-.057]],old?0x976440:0xc2bbb1,8);
      form(l*.132,fz,[[.144,.078,.152,-.057],[.178,.077,.148,-.057],[.221,.062,.105,-.023],[.248,.053,.064]],leather,8);
      if(old){
        for(let i=0;i<4;i++)beam(l*.132-.044,fy+.011,fz-.077-i*.022,l*.132+.044,fy+.011,fz-.077-i*.022,.004,0x9b8165);
        for(let b of [-1,1])face(pt(l*.132+b*.088,fy-.051,fz-.139),pt(l*.132+b*.084,fy-.07,fz-.14),pt(l*.132+b*.066,fy-.07,fz+.063),pt(l*.132+b*.077,fy-.051,fz+.068),0x815b3c)
      }
      const joint=cursor();
      actor.legs.push([first,joint,l]);
      let ez=-lean-.15*l*stride;
      const upper=[l*.199,sy-.137,-lean+.011],elbow=[l*.28,1.222,ez+.056];
      const wrist=[l*.295,1.075+.113*l*stride,ez-.152],hand=[l*.303,wrist[1]-.063,ez-.226];
      const fabric=home?stripe:shirt,trim=home?white:0xe6e1d6;
      sleeve(upper,elbow,[[-.169,.037],[.012,.079,fabric],[.34,.075,fabric],[.63,.068,fabric],
        [.7,.068,trim],[.715,.057,fabric],[.99,.052,old?fabric:skin],[1.093,.04,old?fabric:skin]]);
      sleeve(elbow,wrist,[[-.09,.043],[.2,.056,old?fabric:skin],[.83,.038,old?fabric:skin],[1.059,.034,old?trim:skin]]);
      sleeve(wrist,hand,[[-.089,.032],[.58,.045,skin],[1.07,.041,skin],[1.36,.017,skin]],6);
      form(l*.278,hand[2]+.009,[[hand[1]-.005,.018,.024],[hand[1]+.067,.016,.027],[hand[1]+.08,0,0]],skin,5);
      actor.arms.push([joint,cursor(),l,sy-.134,-lean])
    }
    actor.chest=cursor();
    form(0,0,[[.866,.163,.125],[.969,.178,.134],[1.032,.152,.11]],pants,10);
    jersey(sy,lean,shirt,home,stripe);
    form(0,-lean,[[sy-.085,.073,.075],[sy+.032,.068,.075]],skin);
    form(0,-lean,[[sy-.089,.117,.127],[sy-.05,.083,.09]],home?stripe:0xe7e2cc,9);
    actor.neck=cursor();
    people.portrait(0,sy+.101,-lean-.049,id,(rand()-.5)*.25,old&&keeper?1:0,true,-.075,1.04);actor.end=cursor()
  }
  for(let s of [-1,1]){
    let team=s===1?1:0;
    footballer(s*48,-1.7,team,0,true);
    let list=old?[[32,-7],[31,8],[21,-16],[18,1],[19,15],[8,-22],[5,-12],[2,-1],[9,9],[7,23]]:[[29,-23],[26,-9],[28,6],[24,18],[15,-14],[12,3],[16,21],[4,-23],[2,1],[7,15]];
    if(old&&s===-1)list[5]=[15,-29.54];
    for(let [x,z] of list){
      if(x===2)footballer(s*3.1,s*.93,team,0);
      else footballer(x*s+.8*rand(),z*s+rand()*2,team,rand()*6.28)
    }
  }
  footballer(-3,6,2,1.5);local();
  const first=cursor();
  const bx=-2.76,bz=-.827,by=.234,r=.114;
  for(let i=0;i<12;i++)for(let j=0;j<20;j++){
    const p=(a,b)=>{let lat=(a/12-.5)*PI,lon=b*PI/10;
      return pt(bx+r*sin(lon)*cos(lat),by+r*sin(lat),bz+r*cos(lon)*cos(lat))
    };
    const seam=i===6||i===2||i===10||j%5===0;
    face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),old?(seam?0x784c30:0xa5653c):((i%5<2)&&(j%5<2)?0x172844:white),null,.67+.32*i/12)
  }
  actors.push({ball:true,first,end:cursor(),x:bx,z:bz,y:by});

  if(!old)for(let side of [-1,1]){
    local(PI*.5*side);
    for(let i=0;i<4;i++){
      let x=(i-1.5)*15;
      box(x,.72,55.55,.47,.77,.46,0x36404c);crown(x,1.24,55.55,.148,.194,0xc29976);
      box(x,1.17,55.2,.26,.23,.49,0x212533);box(x,1.16,54.86,.19,.19,.38,0xeaeae8);
      for(let k of [-1,1])beam(x+.2*k,.16,55.44,x,1.08,55.12,.025,iron)
    }
    if(Y>=1974&&Y!==2026){
      for(let j=0;j<4;j++){
        let x=(j-1.5)*15;
        box(x,1.38,57.83,13.2,1.44,.14,blue);
        panel(x,1.39,57.71,12.76,1.27,white,label(['GASTEIZ','AUPA ALAVÉS','GLORIOSO','ARABA'][j],'#0c4596'),-1)
      }
      for(let j of [-30,-19,19,30]){
        let z=62,y=3.12;
        box(j,y+2,z,.06,4.8,.06,white);
        for(let x=0;x<10;x++)for(let k=0;k<3;k++){
          let f=(n,h)=>pt(j+n*.28,y+4.4-h-.13*sin(n*.6),z+.28*sin(n*.83));
          face(f(x,k*.55),f(x+1,k*.55),f(x+1,(k+1)*.55),f(x,(k+1)*.55),k===1?white:blue,null,.9+.14*sin(x*.83))
        }
      }
    }
  }
  local()
}

