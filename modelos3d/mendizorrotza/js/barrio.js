// Coordinates in metres on a tracing of the geoEuskadi flights. (290,155)
// is midfield. U points along the pitch toward the pavilion, V toward El Pico.
// Architectural details and heights are interpretations between observations.
// Estimated elevations, not a survey. Use the same profile when walking and
// when placing the mesh, so the visitor can climb El Pico.
function hillHeight(x,z){return 6.6*Math.max(0,1-((x-21)/35)**2-((z+296)/32)**2)}
function groundRise(x,z,year){
  let h=hillHeight(x,z);
  if(year>=1930&&year<1984){
    let u=Math.max(0,Math.abs(x-17)-40),d=Math.hypot(u,z+89),s=d-(333.33-160)/(2*PI);
    if(s>=0&&s<=7)h=.13+(year===1930?.4:.18)*s*(.17+.83*(u/d)**2)
  }
  return h
}
function neighbourhood(M){
  const {finish,year:Y,local,pt,face,plane,panel,box,beam,tree,person,car,crown,rand,pick,tint,g,label,solids}=M;
  const rural=Y<1974,pre=Y<=1930,park=Y>=1984,recent=Y>=2001,now=Y===2026;
  const white=0xf5f2e7,cream=0xe6d9bf,stone=0xc4bda9,slate=0x455665,glass=0x48707c,iron=0x415562,azure=0x215aa4;
  const at=(u,v,a=0)=>local(a,290-u,155-v);
  const solid=(u,v,w,d,a=0)=>solids.push([290-u,155-v,w/2+.5,d/2+.5,cos(a),sin(a)]);
  const grid=(u,v,x,z,a)=>[u+x*cos(a)+z*sin(a),v+z*cos(a)-x*sin(a)];
  const route=(pts,c,w)=>{g.beginPath();for(let [x,z] of pts)g.lineTo(x,z);g.lineWidth=w;g.strokeStyle=c;g.stroke()};
  const fill=(pts,c)=>{g.beginPath();for(let [x,z] of pts)g.lineTo(x,z);g.fillStyle=c;g.fill()};
  const rect=(x,z,w,d,c)=>{g.fillStyle=c;g.fillRect(x,z,w,d)};
  const strip=(p,w,c,edge)=>{route(p,edge,w+2.6);route(p,c,w)};
  const path=(p,w=3.3)=>strip(p,w,rural?'#c3ac83':'#decfaf',rural?'#b59d73':'#a6ab79');
  function row(u,v,U,V,n,H,large=false){
    for(let i=0;i<n;i++)grove(mix(u,U,i/n),mix(v,V,i/n),H*(.78+rand()*.45),large)
  }
  function grove(u,v,h=8,big=false){
    if(u<15||u>565||v<6||v>494)return;
    if(!rural&&Math.abs((u-105)*.515+(v-119)*.857)<12.4&&Math.abs((v-119)*.515-(u-105)*.857)<25)return;
    at(u,v);let r=h*(.28+rand()*.1);
    if(big){tree(0,0,h);return}
    tree(0,0,h,false,hillHeight(290-u,155-v),true)
  }
  function orchard(u,v,r,n,h=9){
    for(let i=0;i<n;i++){let a=rand()*PI*2,d=Math.sqrt(rand())*r;grove(u+d*cos(a),v+d*sin(a),h*(.6+.6*rand()))}
  }
  // Rasterising the parcels onto the ground keeps the walking mesh small.
  g.save();g.beginPath();g.rect(4,1354,1012,686);g.clip();
  g.translate(6-10*1.8,1356);g.scale(1.8,1.36);g.lineCap='round';g.lineJoin='round';
  rect(0,-6,580,520,park?'#7c9a58':'#93a45a');
  const field=['#acb965','#9ba661','#c7b472','#879c55','#a3ac62','#b9ac63','#84914a','#93a655'];
  for(let i=-1;i<13;i++)for(let j=0;j<7;j++){
    let u=10+i*48,v=j*80;
    if(park||!rural&&((u>190&&u<514&&v<325)||(u<189&&v<300)))continue;
    let c=pick(field);
    fill([[u-6,v-3],[u+47,v-3],[u+53,v+80],[u,v+81]],c);
    for(let k=0;k<12;k++)route([[u-4+k*4,v],[u+2+k*4,v+79]],'rgba(71,64,28,0.09)',1);
    route([[u-5,v],[u+1,v+80]],'#808949',1.1)
  }
  if(rural){
    path([[10,126],[74,113],[199,101],[345,98],[513,95],[570,85]],4);
    path([[451,501],[452,377],[468,264],[487,175],[508,113],[543,76],[570,63]],6);
    path([[10,483],[228,475],[272,466],[309,454],[455,446],[570,442]],3);
    path([[227,475],[235,299],[216,201]],2.6);
    if(!pre)rect(218,101,135,99,'#bfb399');
    if(Y===1955){rect(219,19,162,74,'#b3ac7f');row(220,95,374,95,18,6)}
  }else{
    rect(179,80,219,136,'#c7c4b8');rect(369,75,131,117,'#c9cbbe');
    rect(211,0,272,83,park?'#babbaf':'#bcb899');
    if(!park)fill([[190,205],[452,163],[451,347],[311,330],[230,309]],'#ad9e74');
    const artery=[[430,502],[446,431],[454,325],[465,251],[490,184],[512,114],[570,46]];
    let street=(p,w)=>{strip(p,w,'#757d80','#ceccb9');g.setLineDash([6,5]);route(p,'#e4e0cf',.45);g.setLineDash([])};
    street(artery,12);
    if(park){
      street([[37,436],[85,468],[146,498],[435,498]],9);
      street([[494,170],[540,164],[570,165]],8);
      path([[111,289],[221,331],[312,377],[383,341],[429,292],[460,245]],4);
      path([[160,205],[210,227],[275,265],[329,267],[374,262],[388,309],[394,410]],4);
      path([[141,282],[229,334],[267,277],[275,265],[273,211]],3.6);
      path([[260,347],[313,346],[363,315],[380,263],[445,211]],3.8);
      path([[124,468],[168,430],[217,367],[257,341]],3);
      path([[446,469],[378,466],[306,475],[255,478],[227,442],[228,376],[250,350]],3.8);
      path([[79,306],[161,194],[210,174]],4);
      rect(358,200,76,103,'#c6c4ac');
      rect(218,78,286,13,'#c3c4b9');
      fill([[485,218],[546,248],[570,286],[570,496],[452,496],[481,371],[503,306]],'#a5a9a0');
      if(Y>=1993){
        rect(259,0,209,71,'#92999b');
        for(let z of [14,29,44,59]){
          for(let u=264;u<464;u+=3.1){rect(u,z-3,.34,6,'#e6e2d5');if(rand()<.38){at(u+1.6,z);car(0,0)}}
        }
        street([[253,5],[483,5],[560,-15]],9);
        row(230,77,489,77,33,now?11.8:8);
        row(246,69,485,69,28,9.3);
        row(478,16,463,67,7,7);
        row(469,224,428,486,31,9);row(492,248,450,485,24,7)
      }else{
        for(let j=0;j<47;j++){at(245+4*j,68);if(rand()<.5)car(0,0)}
        row(226,80,476,80,34,4)
      }
    }else{
      path([[360,207],[376,225],[373,324],[393,386]],4);
      path([[316,383],[421,355],[445,282]],5)
    }
  }
  // The promenade crosses the district diagonally. Four lines of trees
  // delimit the paths on either side of the central walk.
  const walk=[[253,-6],[190,97],[114,217],[55,315],[12,345]];
  strip(walk,pre?13:19,pre?'#cbb383':'#cec9b6','#94a558');
  for(let side of [-1,1]){
    let p=walk.map(([u,v])=>[u+side*7.6,v+side*4.85]);
    route(p,rural?'#bca579':'#858b88',rural?3.5:5);
    route(walk.map(([u,v])=>[u+side*4.23,v+side*2.7]),'#707d46',2.24)
  }
  if(!rural){
    fill([[20,57],[68,16],[205,56],[57,298],[10,288]],'#71934e');
    path([[41,288],[65,193],[105,153],[161,156]],4);
    path([[21,202],[65,177],[39,120],[124,72],[162,108]],4);
    for(let v=0;v<=300;v+=3.2)route([[249-.62*v,v-2],[255-.62*v,v+2]],'#a9a496',.37)
  }
  if(!rural){
    fill([[202,95],[226,96],[223,192],[159,192]],'#d2d0c3');
    if(recent){
      for(let j=0;j<8;j++)route([[191-j*4.54,107+j*9],[217,122+j*9]],'#949791',1.6);
      rect(202,204,161,23,'#d7d2c2')
    }
    rect(385,184,59,45,'#b7b9ac')
  }
  if(rural&&Y>1922)path([[153,155],[200,155],[225,155]],5);
  if(Y>=1930&&Y<1984){
    rect(194,199,155,90,'#91a156');
    path([[152,195],[222,203],[349,205]],4.5)
  }
  if(Y===2001)fill([[135,263],[168,209],[357,211],[354,250],[250,266],[228,318]],'#d1be98');
  if(now){
    path([[194,221],[201,251],[212,266],[252,278],[276,237],[343,235]],3.8);
    path([[151,230],[124,277],[197,302],[246,328]],3.5)
  }
  // Small-scale variations in grass, dust and paving.
  const area=g.getImageData(6,1356,1008,680),pixels=area.data;
  let noise=4173;
  for(let i=0;i<pixels.length;i+=4){
    noise=(Math.imul(noise,1664525)+1013904223)|0;
    let n=(noise>>24)*.084;
    pixels[i]+=n;pixels[i+1]+=n;pixels[i+2]+=n
  }
  g.putImageData(area,6,1356);g.restore();local();
  box(0,-3.45,-95,559,2.1,499,0x71828c);
  box(0,-1.23,-95,560,2.4,500,0xd7d1b9);
  plane(0,0,-95,560,500,0xffffff,[1013,2035,6,1356]);
  // Cervantes, benches, street lamps, avenue.
  // Stable separate seed keeps the streets and houses unchanged.
  let litterSeed=7561;
  const leafRand=()=>((litterSeed=Math.imul(litterSeed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<35;i++){
    let t=i*8.6+7.5;
    at(250-.619*t,t,-.556);
    finish(6,()=>plane(0,.019,0,7.53,10.16,pre?0xb8a481:0xc2b7a2));
    for(let side of [-1,1]){
      finish(1,()=>plane(side*5.016,.014,0,2.38,10.133,pre?0x78914d:0x69934b));
      // Worn margins, broken straw, fallen leaves and live shoots.
      for(let j=0;j<68;j++){
        const x=side*(3.76-leafRand()**3*3.31),z=(leafRand()-.5)*9.95;
        const L=.024+leafRand()*.077,u=sin(j*3.898)*L,v=cos(j*3.898)*L;
        const c=[0xb3914a,0x9a7849,0xc4ad70,0x8c8739,0x77583c,0x88854b][j%6];
        const a=pt(x-u,.022,z-v),b=pt(x+u,.028,z+v),m=pt(x,.036,z);
        face(a,pt(x+v*.45,.023,z-u*.45),b,m,c);
        face(a,m,b,pt(x-v*.36,.022,z+u*.36),c,null,.7)
      }
      finish(10,()=>{
        for(let j=0;j<32;j++){
          const x=side*(3.91+leafRand()*1.7),z=(leafRand()-.5)*10;
          const h=(pre?.177:.096)*(.31+leafRand()),w=.134+leafRand()*.213;
          const q=(r,t)=>pt(x+w*r*sin(j*2.91),.015+h*t,z+w*r*cos(j*2.91)+h*t*.16);
          face(q(-1,1),q(-1,0),q(1,0),q(1,1),0x92b987,[.01,.01,.99,.99])
        }
      })
    }
  }
  for(let side of [-1,1]){
    for(let i=0;i<34;i++){
      let t=(i*8.6+7.5),v=250-.619*t;
      at(v+side*3.34,t+side*2.08,-.556);
      finish(4,()=>{for(let k=-4;k<=4;k++)box(0,.053,k*1.126,.21,.128,1.113,tint(rural?0xb5ab87:0xbdb6a8,1+.075*sin(k*7.31+i)))})
    }
  }
  for(let j=0;j<36;j++){
    let v=8+j*8.6,u=250-v*.619;
    for(let side of [-1,1]){
      let h=(pre?6.7:Y===1955?8:11)+rand()*3.4;
      grove(u+side*4.3,v+side*2.66,h,true);
      if(!pre&&j%2===0)grove(u+side*10.8,v+side*6.7,h*.89)
    }
    if(j%3===1){
      at(u+3.1,v+1.93,-.556);
      box(0,2.43,0,.115,4.86,.115,iron);box(0,.38,0,.25,.8,.25,iron);
      box(0,4.96,0,.41,.62,.41,0xffedb5);box(0,5.32,0,.6,.13,.6,iron);
      for(let k=0;k<4;k++){
        box(-.205+k*.139,.521,2.26,.126,.078,2.36,0x865436);
        box(.258+.015*k,.649+.14*k,2.26,.076,.123,2.36,0xaa724c)
      }
      for(let d of [-1,1]){
        beam(.217,.193,2.26+d*1.04,.318,1.176,2.26+d*1.04,.034,0x35433d);
        beam(-.211,.162,2.26+d*1.04,-.211,.744,2.26+d*1.04,.035,0x35433d);
        beam(-.248,.739,2.26+d*1.04,.234,.739,2.26+d*1.04,.033,0x35433d);
        for(let k of [-1,1])box(k*.206,4.94,d*.204,.036,.66,.036,0x35433d)
      }
      box(0,4.63,0,.512,.113,.512,0x35433d);
      if(pre){
        for(let k=0;k<4;k++){
          let a=PI*.5*k+.785,b=a+PI*.5;
          face(pt(.45*cos(a),5.37,.45*sin(a)),pt(.45*cos(b),5.37,.45*sin(b)),pt(0,5.74,0),null,0x35433d,null,.84+.16*k)
        }
        box(0,5.725,0,.067,.21,.067,0x35433d)
      }
      for(let x of [-1,1])box(0,.31,2.26+x*.92,.47,.54,.11,iron)
    }
    if(rand()<.74)for(let k=0;k<10;k++)rand(); // Preserve the placement seed of the following parcels.
    if(!rural&&j%6===0){
      at(u-3.54,v-1.93,-.556);
      box(0,.41,0,.53,.82,.59,0x3e5855);
      box(0,.84,0,.56,.06,.62,iron);box(0,.78,0,.6,.14,.63,0x557670)
    }
  }
  if(Y===1955)row(90,110,175,101,11,8);
  if(pre){row(198,107,355,98,19,6.6);row(355,107,356,197,11,6)}
  if(Y>=1924&&Y<1984&&Y!==1930)row(227,286,319,287,13,9);
  if(rural){row(499,167,452,442,22,6);row(30,395,102,389,9,7)}
  // El Pico, visible beyond the cycling track.
  at(269,451);
  const relief=(r,i)=>pt(35*r*cos(PI*i/18),.018+6.6*(1-r*r),32*r*sin(PI*i/18));
  for(let i=0;i<36;i++)for(let j=0;j<8;j++){
    const r=(j+1)/8,a=j/8;
    finish(1,()=>face(relief(r,i),relief(r,i+1),relief(a,i+1),j?relief(a,i):null,tint(0x889c4b,1+.11*sin(i*PI/18)*r)))
  }
  for(let i=0;i<(park?30:14);i++){
    let t=(rand()-.5)*(PI*2-1.6),r=14+rand()*18;
    grove(269+r*sin(t),451+r*cos(t),7.4+rand()*5)
  }
  function block(u,v,w,d,h,a=0,paint=0xbebeb1,tile=0x838981,floors=2){
    at(u,v,a);solid(u,v,w,d,a);
    box(0,h/2,0,w,h,d,paint);box(0,h+.25,0,w+.72,.52,d+.72,tile);
    box(0,.45,0,w+.13,.9,d+.09,0x90938a);
    for(let i of [-1,1]){
      for(let j=0;j<floors;j++){
        box(0,(j+.62)*h/floors,i*(d/2+.08),w-.9,Math.min(1.4,h*.3),.15,glass);
        for(let x=-w*.5+1;x<w*.5;x+=3.1)box(x,(j+.62)*h/floors,i*(d/2+.18),.18,1.55,.2,paint)
      }
      box(0,1.34,i*(d/2+.19),3.58,2.68,.22,slate);
      box(0,2.84,i*(d/2+.64),4.15,.22,1.63,white)
    }
  }
  function villa(u,v,a,w=15,d=12){
    at(u,v,a);solid(u,v,w,d,a);
    const porch=u===129||u===159||u===66,render=pick([cream,white,0xd8b391]);
    finish(4,()=>box(0,3.8,0,w,7.6,d,porch?0xe6d9bf:render));
    finish(3,()=>box(0,.445,0,w+.18,.89,d+.16,0xc1ab90));
    box(0,.92,0,w+.25,.13,d+.25,0xf6e9d8);
    box(0,3.93,0,w+.18,.24,d+.18,porch?0x634733:0xd9c8ac);
    box(0,7.62,0,w+.76,.42,d+.72,0x76513a);
    box(0,7.88,0,w+1,.18,d+.9,0x493a2d);
    for(let i of [-1,1])for(let k of [-1,1]){
      const x=i*(w/2-.117),z=k*(d/2-.117);
      if(porch)box(x,4.2,z,.36,6.6,.36,0x634733);
      else for(let j=0;j<14;j++)box(x,j*.47+1.236,z,j%2?.56:.41,.445,j%2?.41:.56,0xcfba97);
      box(x+i*.38,3.8,z,.105,7.4,.102,0x524635);
    }
    const roof=pick([0xb86849,0x986047,0xbc7053,0x695b58]);
    finish(11,()=>{for(let k of [-1,1]){
      face(pt(-w*.54,7.98,k*d*.56),pt(-w*.25,11,0),pt(w*.25,11,0),pt(w*.54,7.98,k*d*.56),roof,null,k>0?.76:1.04);
      face(pt(k*w*.54,7.98,d*.56),pt(k*w*.25,11,0),pt(k*w*.54,7.98,-d*.56),null,roof,null,k>0?.9:1.13)
    }});
    box(w*.17,10.65,0,1.1,2.06,1.1,0x9a6143);
    box(w*.17,11.67,0,1.28,.27,1.22,0x6a483d);
    const frame=pick([0x36554c,0x735447,0x425963]);
    for(let side of [-1,1]){
      const z=side*(d/2+.24);
      for(let j=0;j<2;j++)for(let x of [-w*.31,0,w*.31]){
        if(!j&&!x)continue;
        let y=2.1+j*3.47;
        box(x,y,z,1.73,2.11,.16,0xf6e9d8);box(x,y,z+side*.12,1.51,1.88,.12,0x324852);
        box(x,y,z+side*.19,.074,1.89,.12,white);box(x,y+.22,z+side*.19,1.52,.083,.12,white);
        box(x,y-1.11,z,2.04,.13,.74,stone);
        for(let l of [-1,1])box(x+l*1.17,y,z,.54,1.99,.18,frame)
      }
      box(0,1.42,z,1.84,2.84,.4,0x634733);
      for(let j of [-1,1]){
        for(let t=0;t<3;t++)box(j*.406,.886+t*.678,z+side*.208,.686,.539,.058,t===2?0x5e828c:0x76513a);
        box(j*.978,1.46,z+side*.144,.174,2.927,.304,0xdfd5bc);
        box(j*.14,1.527,z+side*.286,.053,.26,.066,0xc59852)
      }
      box(0,2.95,z+side*.157,2.28,.19,.44,0xe6d8b8);
      for(let i=-6;i<=6;i++)box(i*w/13,7.518,z+side*.146,.148,.22,.557,0x634733);
      if(porch){
        for(let x of [-1.72,1.72]){
          box(x,.34,z+2*side,.415,.68,.415,0xd7bf99);
          box(x,1.85,z+2*side,.187,2.62,.187,0x634733);
          beam(x,2.28,z+2*side,x*.58,3.1,z+2*side,.081,0x76513a)
        }
        box(0,3.13,z+2*side,4.59,.18,.21,0x634733);
        finish(11,()=>face(pt(-2.39,3.72,z),pt(-2.39,3.239,z+side*2.52),pt(2.39,3.239,z+side*2.52),pt(2.39,3.72,z),roof));
        for(let x of [-1,1]){
          let k=x*2.18;
          box(k,5.78,z,.177,3.54,.18,0x634733);
          beam(k,4,z,k+x*1.41,4.857,z,.072,0x634733);
          beam(k,7.46,z,k-x*1.11,6.49,z,.081,0x634733)
        }
      }else{
        box(0,4.22,z+.565*side,4.47,.22,1.71,0xe4d8c6);
        for(let j=-11;j<=11;j++)box(j*.191,4.761,z+side*1.4,.039,.91,.039,0x343a3b);
        for(let y of [4.52,5.23])box(0,y,z+side*1.4,4.36,.064,.074,0x292f33);
        for(let x of [-2.1,2.1]){
          box(x,5.23,z+.798*side,.067,.067,1.219,0x292f33);
          beam(x,4.08,z+side*1.07,x,3.294,z,.076,0x4c4947)
        }
      }
      finish(6,()=>plane(0,.046,z+side*4.9,2.68,9.81,0xd5bf9e));
      for(let k of [-1,1]){
        const mid=k*(w*.25+1.52);
        finish(3,()=>box(mid,.217,z+side*7.11,w*.5-.19,.43,.47,0xd5bc9b));
        for(let j=0;j<6;j++){
          let x=mid+(j-2.5)*w/12;
          let h=1+.39*cos(u+j*2);
          for(let a of [-1,1])finish(j%2?8:9,()=>{
            const leaf=(f,v)=>pt(x+1.22*f,.31+h*v,z+7.13*side+.54*f*a);
            face(leaf(-1,1),leaf(-1,0),leaf(1,0),leaf(1,1),0xbcbb83,[.005,.005,.995,.995])
          })
        }
        box(k*1.58,.69,z+side*7.11,.449,1.38,.49,0xdec89e);
        box(k*1.58,1.419,z+side*7.11,.55,.124,.63,0xece1c4);
      }
      for(let k=0;k<3;k++)box(0,.14+k*.15,z+side*(1.15-k*.4),2.52,.25,.49,0xc3b9a2);
      for(let j of [-3.61,0,3.61])for(let y of [2.18,5.61]){
        let x=side*(w*.5+.11);
        box(x,y,j,.24,2.21,1.54,0xf3ebdf);
        box(x+side*.12,y,j,.16,2.01,1.29,glass);
        box(x+side*.207,y,j,.088,2.01,.066,white);
        box(x+side*.207,y+.315,j,.088,.071,1.29,white);
        box(x,y-1.11,j,.54,.145,1.75,stone)
      }
    }
  }
  if(pre){
    villa(129,42,-.57,14,12);villa(102,34,-.6,15,12);
    row(82,52,170,69,9,10);
    for(let i=0;i<21;i++){at(76+rand()*122,15+rand()*31);tree(0,0,11+rand()*6.7,true)}
    if(Y===1930){
      row(202,108,210,198,10,9);
      for(let j=0;j<14;j++){at(222+j*8,103);tree(0,0,10.5+rand()*4.1,true)}
    }
  }
  if(Y>=1955){
    villa(159,52,1.05);villa(187,30,.97,13,12);
    row(146,31,206,61,8,7);row(174,77,110,32,8,8)
  }
  if(!rural){
    villa(66,31,.6);villa(110,24,.87);villa(156,15,.36,13,10);
    villa(29,48,.5);villa(93,56,.83);orchard(123,44,29,13);
    if(park){
      for(let v=0;v<4;v++)block(529+v*5,196+v*13,45,10,9,-.45,0xb4aaaa,0x767475);
      if(Y>=1993){
        row(491,213,555,247,11,8);
        row(485,253,475,315,9,8);
        for(let i=0;i<45;i++){let t=i*.068;grove(498+45*sin(t),339-64*cos(t),8.6+rand()*3)}
        row(466,461,558,457,12,8);row(492,402,530,360,9,7);
        orchard(545,449,14,8,7.5)
      }
    }
    for(let j=0;j<4;j++)villa(555-j*12,114+j*8,.39,10,9);
    shed(524,38,64,53,10.5,0,0xcbbea5,0xc2c9ce,0,'POLIDEPORTIVO');
    for(let j=0;j<5;j++)box(j*13-26,11.38,0,.96,.8,54,white);
    at(524,76);finish(14,()=>plane(0,.034,0,66,21,0xc0beba))
  }
  // Rings with two straights. The racing line has length 4*l + 2*pi*r.
  function oval(l,r,w,lanes,road,bank=0){
    function loc(t,s,b=0){
      const side=t<48?1:-1,a=((t%48)/47-.5)*PI;
      let height=.13+bank*s*(.17+.83*cos(a)**2);
      return [side*(l+cos(a)*(r+s)),height+b,side*sin(a)*(r+s)]
    }
    const p=(...args)=>pt(...loc(...args));
    for(let i=0;i<96;i++){
      let k=(i+1)%96;
      finish(bank?4:6,()=>face(p(i,0),p(k,0),p(k,w),p(i,w),tint(road,.935+(i%2?.015:-.015))));
      if(bank){
        let e=loc(i,w),f=loc(k,w);
        face(p(i,w),pt(e[0],.02,e[2]),pt(f[0],.02,f[2]),p(k,w),0xa79983);
        beam(...loc(i,w,.05),...loc(i,w,.92),.041,iron);
        beam(...loc(i,w,.89),...loc(k,w,.89),.044,iron)
      }
      for(let j=0;j<=lanes;j++){
        let s=w*j/lanes;
        face(p(i,s,.033),p(k,s,.033),p(k,s+.103,.033),p(i,s+.103,.033),white)
      }
      if(bank)face(p(i,.3,.04),p(k,.3,.04),p(k,.37,.04),p(i,.37,.04),0x6f4033)
    }
  }
  if(Y>=1930&&Y<1984){
    at(273,244);const oldRace=Y===1930;
    oval(40,(333.33-160)/(2*PI),7,1,oldRace?0xe0d5ba:0xa8a28b,oldRace?.4:.18);
    if(oldRace){
      // In the south view of 1930 the perimeter fence continues around
      // the curves. Slender supports show below the exposed banking.
      let radius=(333.33-160)/(2*PI);
      function rail(i,height){
        const s=i<64?1:-1,t=(i%64/63-.5)*PI;
        return pt(s*(40+cos(t)*(radius+11.5)),height,s*sin(t)*(radius+11.5))
      }
      finish(12,()=>{for(let i=0;i<128;i++){
        let k=(i+1)%128;
        if(i===63||i===127)continue;
        face(rail(i,.04),rail(k,.04),rail(k,2.38),rail(i,2.38),tint(0xdac6a0,.87+.08*sin(i*PI/16)+.03*(i%3)));
        const side=i<64?1:-1,t=(i%64/63-.5)*PI;
        box(side*(40+cos(t)*(radius+11.5)),1.23,side*sin(t)*(radius+11.5),.136,2.45,.136,0x947854)
      }
      for(let side of [-1,1]){
        for(let j=-40;j<40;j+=.8){
          box(j+.4,1.21,side*(radius+11.5),.798,2.36,.134,tint(0xdac6a0,.87+.11*rand()));
        }
        for(let i=-40;i<=40;i+=4)box(i,1.23,side*(radius+11.5),.134,2.46,.21,0x896a45)
      }
      });
      for(let s of [-1,1]){
        for(let i=0;i<5;i++)box(0,.15+i*.18,s*(35.4+i*.7),59,.29+.36*i,.71,0xa67f50);
        for(let i=-29;i<30;i+=2.6)box(i,1.39,s*38.51,.12,2.78,.13,iron);
        box(0,2.72,s*38.51,58,.12,.12,iron)
      }
      for(let k=0;k<8;k++){
        let start=radius+.08+k*.85,end=start+.85;
        let edge=(x,d)=>pt(x,.151+.068*(d-radius),-d);
        face(edge(23.76,start),edge(24.24,start),edge(24.24,end),edge(23.76,end),k%2?white:0x5b5750)
      }
      // Spoked wheels, bars, frame, crouched rider, period cap.
      for(let i=0;i<8;i++){
        let x=i*3.4-10,z=-29-(i%3)*1.3,h=.13+.068*(-z-radius);
        for(let t of [x-.54,x+.54]){
          for(let j=0;j<14;j++){
            let a=j*PI/7,b=(j+1)*PI/7;
            beam(t+.332*cos(a),h+.34+.332*sin(a),z,t+.332*cos(b),h+.34+.332*sin(b),z,.023,0x35343a);
            if(j%2===0)beam(t,h+.34,z,t+.332*cos(a),h+.34+.332*sin(a),z,.007,0xb9c2c6)
          }
          beam(t,h+.34,z,x,h+.37,z,.022,iron);
          beam(t,h+.34,z,t-.14,h+.95,z,.026,iron)
        }
        let shirt=i%3===0?azure:i%2?white:0x934032;
        beam(x-.54,h+.34,z,x-.16,h+.89,z,.026,iron);
        beam(x-.16,h+.89,z,x+.35,h+.87,z,.026,iron);
        beam(x-.18,h+.93,z,x+.35,h+1.23,z,.145,shirt);
        crown(x+.42,h+1.4,z,.15,.17,0xc9956f);
        crown(x+.42,h+1.52,z,.17,.086,shirt);
        for(let side of [-.135,.135]){
          beam(x-.16,h+.92,z+side,x+.22,h+.74+side,z+side,.071,slate);
          beam(x+.22,h+.74+side,z+side,x,h+.37+side,z+side,.047,0xce966e);
          beam(x+.29,h+1.21,z+side,x+.47,h+.9,z+side,.047,0xce966e)
        }
      }
      for(let i=0;i<54;i++)person(rand()*56-28,-38.9);
      for(let i=0;i<13;i++){at(222+i*8.15,281.6);tree(0,0,5.4+rand()*3.7,true)}
    }else{
      // The old outline remains legible in the 1950s. Later the interior is a practice pitch.
      if(Y===1974){
        plane(0,.06,0,101,55,0x92a953);
        for(let s of [-1,1]){
          plane(0,.096,s*25,96,.19,white);plane(48*s,.095,0,.19,50,white);
          box(48*s,2.58,0,.13,.14,7.44,white);
          for(let z of [-3.65,3.65])box(48*s,1.3,z,.14,2.59,.14,white)
        }
        plane(0,.094,0,.15,50,white)
      }
      row(232,286,319,279,14,9)
    }
  }
  function pool(u,v,w,d,a=0,lanes=0){
    at(u,v,a);solid(u,v,w,d,a);
    box(0,.08,0,w+6,.16,d+6,0xe0d6bd);box(0,.18,0,w+1,.11,d+1,white);
    plane(0,.247,0,w,d,0x39b6d6);
    for(let i=0;i<360;i++)rand(); // Keep the following parcels on their original seed.
    if(lanes)for(let i=0;i<=lanes;i++){
      let x=w*(i/lanes-.5);
      if(i<lanes){
        plane(x+w/lanes*.5,.271,0,.18,d-3,0x14799e);
        for(let s of [-1,1]){
          box(x+w/lanes*.5,.51,s*(d/2+.5),.71,.56,.67,white);
          box(x+w/lanes*.5,.83,s*(d/2+.5),.84,.12,.86,0x057aa5)
        }
      }
      if(i!==0&&i!==lanes)for(let k=0;k<10;k++)box(x,.31,d*((k+.5)/10-.5),.13,.14,d/10,k<1||k>8?0xe56049:k%2?white:0x307baf)
    }
    for(let i of [-1,1])for(let s of [-1,1]){
      let z=i*d*.32+.27*s;
      beam(w/2+.18,.26,z,w/2+.18,1,z,.05,iron);beam(w/2+.18,1,z,w/2-.38,1,z,.05,iron);beam(w/2-.38,.28,z,w/2-.38,1,z,.05,iron)
    }
  }
  function court(u,v,a=0,sand=0xc47b54){
    at(u,v,a);
    plane(0,.12,0,17.4,34,sand);
    for(let s of [-1,1]){
      for(let x of [4.1,5.48])plane(x*s,.144,0,.12,23.86,white);
      plane(0,.145,s*11.88,11,.12,white);plane(0,.146,s*6.4,8.21,.12,white);
      box(6.02*s,.68,0,.098,1.18,.098,iron)
    }
    plane(0,.15,0,.12,12.8,white);
    for(let t=0;t<6;t++)box(0,.26+.16*t,0,12.12,.03,.039,iron);
    box(0,1.16,0,12.24,.088,.067,white)
  }
  function shed(u,v,w,d,h,a,cladding,roof,folds=0,n=''){
    block(u,v,w,d,h,a,cladding,roof,1);
    for(let j=0;j<folds;j++){
      const z=-d/2+j*d/folds,t=z+d/folds;
      face(pt(-w/2,h+.54,z),pt(w/2,h+.54,z),pt(w/2,h+1.73,t),pt(-w/2,h+1.73,t),roof);
      face(pt(-w/2,h+.55,t),pt(w/2,h+.55,t),pt(w/2,h+1.73,t),pt(-w/2,h+1.73,t),glass)
    }
    for(let s of [-1,1]){
      for(let i=-w/2;i<w/2;i+=5)box(i,h*.49,s*(d/2+.31),.42,h,.45,white);
      for(let i=-d/2;i<=d/2;i+=5)box(s*(w/2+.12),h*.49,i,.34,h,.36,white);
      for(let i=-d*.35;i<=d*.4;i+=5.5)box(s*(w/2+.07),h*.56,i,.22,h*.51,3.7,glass)
    }
    if(n==='POLIDEPORTIVO'){
      for(let i=0;i<5;i++){
        let x=w*(i+.5)/5-w/2;
        for(let k of [-1,1]){
          face(pt(x,h+1.93,-d*.51),pt(x,h+1.93,d*.51),pt(x+k*w*.1,h+.59,d*.51),pt(x+k*w*.1,h+.59,-d*.51),k===1?0xc2c9ce:0x82929a);
          face(pt(x-w*.1,h+.56,k*d*.5),pt(x,h+1.93,k*d*.5),pt(x+w*.1,h+.56,k*d*.5),null,0xafbabd)
        }
      }
    }
    if(n==='BETI JAI')for(let k=-6;k<=6;k++){
      const x=k*6.37;
      for(let side of [-1,1]){
        box(x,9.3,side*(d/2+.49),5.45,3.05,.14,0x365868);
        for(let j=-2;j<=2;j++)box(x+j*1.07,9.3,side*(d/2+.62),.1,3.1,.12,0xd1d6d1)
      }
    }
    if(n==='IGERILEKUA')for(let j of [-1,1])for(let i=-1;i<=1;i++){
      let x=j*(w*.5-6.7)+i*2.9;
      box(x,3.44,-d*.5-.38,2.63,5.57,.14,0x52798b);
      for(let t=0;t<5;t++)box(x,1.4+t*1.2,-d*.5-.55,2.69,.085,.15,0xc8d7da)
    }
    if(n){
      for(let s of [-1,1]){
        for(let x=-7.65;x<=8;x+=1.46){
          box(x,1.51,s*(d/2+.32),1.43,3.06,.1,iron);
          box(x,1.62,s*(d/2+.4),1.28,2.59,.08,glass)
        }
        box(0,3.25,s*(d/2+1.63),18.6,.29,3.54,stone);
        box(0,4.62,s*(d/2+.42),w*.72,2.53,.39,0x254967);
        panel(0,4.64,s*(d/2+.64),Math.min(w*.61,25),1.77,white,label(n,'#254967'),s);
        for(let x of [-8.84,8.84])box(x,1.69,s*(d/2+2.89),.19,3.31,.19,slate)
      }
    }
  }
  if(!rural){
    // Fundación Estadio is on the other side of Cervantes.
    pool(105,119,22,47,-1.03,7);pool(114,132,9,10,-1.03);
    pool(40,225,21,48,-.29,8);pool(31,288,15,16,.51);
    court(129,161,-.54);court(152,128,-.54);
    block(56,167,42,12,5,.9,cream,0x986346);
    block(88,189,33,12,5.3,-1.05,stone,0x8c644f);
    if(park){
      shed(38,97,32,63,8.6,-.38,0xc3b9a2,0xa1b1b1,7);
      row(89,69,152,99,9,9); row(60,85,81,123,6,9);
      row(67,205,51,275,9,7);row(19,182,17,257,13,9);
      if(recent){
        row(224,5,199,44,7,10);
        row(233,353,272,385,8,10);row(297,379,365,333,11,8);
        orchard(359,315,16,11,10);orchard(211,425,12,12,10);
        orchard(292,391,21,15,8.3);orchard(149,477,14,12,8);
        row(66,448,135,488,14,9);
      }
    }
    row(79,192,60,264,11,8);
    // Sports complex east of the pitch. The older roof has transverse ridges.
    if(park)shed(451,139,87,68,14.4,0,0xcca77c,0xdee3de,15,'BETI JAI');
    if(park){
      shed(now?444:413,204,now?72:54,now?44:29,10.7,0,0xd4d0c3,0x9ca9b0,now?7:6,'IGERILEKUA');
      if(now){
        at(444,204);
        for(let i=0;i<45;i++)for(let j=0;j<4;j++){
          let x=-33.3+i*1.5,z=17.8+j*.92;
          face(pt(x,13.07,z),pt(x,13.23,z+.883),pt(x+1.45,13.23,z+.883),pt(x+1.45,13.07,z),i%3?0x3d4c68:0x48576c)
        }
      }
      pool(424,260,20,50,0,8);
      if(!now){pool(397,248,14,24);pool(397,280,13,12)}
      else{pool(454,252,11,21);block(397,252,18,44,4,0,cream,0xb7bdb5,1)}
      block(362,250,15,51,6.3,0,0xc5c1ae,0x686f72,1);
      const a=.46;
      for(let i=-1;i<=1;i++)for(let j of [-1,1]){
        const [u,v]=grid(379,408,i*17.82,j*17.8,a);
        court(u,v,a,Y<1993?0xb6865f:0x668d68)
      }
      if(Y>=1993){
        if(recent)shed(385,425,57,35,8.8,a,0xbfc4b9,0x62999a,9);
        if(now)shed(369,393,57,29,8.5,a,0xd4d6c6,0x679c98,0);
        for(let i of [-1,0,1])court(345+i*17.9,481,0,now?0x4c79a5:0x568b6b);
        court(394,477,0,0x518675)
      }
    }
  }
  // Banked track of the municipal athletics ground with a grass infield.
  if(park){
    at(126,377,1.017);
    let r=36.5,L=(400-2*PI*r)/4;
    oval(L,r,9.76,8,Y===1984?0xb99c75:0xba614c);
    plane(0,.112,0,L*2,r*2,0x68904e);
    for(let s of [-1,1]){
      for(let j=0;j<28;j++){
        let t=PI*(j/28-.5),e=t+PI/28;
        face(pt(L*s,.11,0),pt((L+r*cos(t))*s,.11,r*sin(t)),pt((L+r*cos(e))*s,.11,r*sin(e)),null,0x68904e)
      }
      box(0,.17,s*33,84,.05,1.15,0xbf765f);
      box(-25,.18,s*33,8,.06,2.67,0xdbc692);
      box(s*(L+15),.17,0,11,.04,9,0xb06955)
    }
    for(let l=0;l<=8;l++)plane(-27+l*.04,.231,41.45,.09,9.77,white);
    if(Y>=1993){
      for(let i=0;i<7;i++)box(0,.21+i*.18,48+i*.76,66,.42+i*.36,.76,0xbcb8b2);
      for(let i=-30;i<=30;i+=6)box(i,3.46,53,.24,6.92,.28,iron);
      box(0,7.08,50,70,.36,8.97,white);
      for(let j=-1;j<=1;j++){let [u,v]=grid(126,377,20*j,-62,1.017);court(u,v,-.55,j===0?0xcf8656:0x658495)}
      at(126,377,1.017);
    }
    for(let i of [-1,1])for(let s of [-1,1]){
      let x=i*46,z=s*42;box(x,8.52,z,.25,17,.25,iron);box(x,17,z,2.57,1.34,.4,white)
    }
    if(Y<2001){
      at(194,258,-.54);
      plane(0,.11,0,111,66,0xbe8665);
      for(let side of [-1,1]){
        plane(side*50,.15,0,.17,60,white);plane(0,.15,side*30,100,.18,white);
        box(side*50,2.48,0,.13,.13,7.44,white);
        for(let z of [-3.65,3.65])box(side*50,1.28,z,.14,2.52,.14,white)
      }
      plane(0,.15,0,.14,60,white);
      for(let i of [-1,1])court(297+9.4*i,241,0)
    }
    at(324,303);plane(0,.099,0,45,43,0xbe7755);plane(0,.12,0,.17,42,white);
    for(let x of [-11,11]){
      for(let i of [-1,1]){
        plane(x,.142,i*16,17,.17,white);box(x,1.91,i*15.3,.14,3.82,.14,iron);
        box(x,3.5,i*14.5,2.02,1.1,.15,white)
      }
      plane(x,.15,0,17,.18,white);
      for(let j=0;j<20;j++){
        let p=j*PI/10;
        beam(x+2*sin(p),.16,2*cos(p),x+2*sin(p+.315),.16,2*cos(p+.315),.07,white)
      }
    }
    at(278,305);plane(0,.08,0,34,40,0xdac6a0);box(0,2.45,0,21,.11,.08,white);
    for(let i of [-1,1])box(i*10.51,1.36,0,.17,2.57,.14,iron);
    if(Y>=1993){
      row(251,352,324,335,15,9);row(202,417,226,356,11,8);row(316,363,362,340,9,9);
      row(257,225,263,259,7,7);row(233,332,305,330,12,8);
      orchard(309,430,23,9);orchard(416,331,21,13);
      orchard(139,480,12,6);orchard(198,445,12,9);row(452,290,429,420,22,8)
    }
  }
  if(now){
    // Edges traced in a 530 x 535 px detail of the 2026 urban orthophoto,
    // from column 345 and row 605 in the ETRS89 overview. Includes the island.
    const fromImage=(u,v,h)=>{
      let a=307.28-(345+u)/3,b=159.71-(605+v)/3;
      return [.9928*a+.1197*b,h,-.1197*a+.9928*b]
    };
    const poolBank=[[133,86],[141,74],[149,69],[166,75],[179,79],[199,74],[212,87],[217,102],[227,112],[235,124],[249,125],[264,117],[273,117],[282,123],[289,135],[284,147],[270,160],[267,171],[270,186],[273,196],[290,205],[295,218],[292,228],[285,235],[276,235],[264,230],[252,229],[242,224],[238,218],[227,216],[218,208],[209,199],[208,186],[199,174],[194,169],[175,174],[162,183],[148,182],[140,175],[139,162],[149,147],[155,135],[153,123],[140,107],[133,95]];
    const island=[[165,154],[168,139],[177,128],[193,125],[201,109],[210,109],[221,123],[225,136],[213,155],[202,163],[185,165],[176,160]];
    const splash=[[288,304],[301,286],[315,281],[331,253],[342,244],[353,243],[365,249],[370,263],[368,281],[379,297],[377,313],[363,321],[339,315],[326,323],[309,316]];
    local();
    function waterline(edge,water){
      // Split even concave banks into non-overlapping horizontal strips.
      const heights=[...new Set(edge.map(x=>x[1]))].sort((a,b)=>a-b);
      const H=water?.219:.279;
      for(let j=1;j<heights.length;j++){
        let lo=heights[j-1],hi=heights[j],mid=(lo+hi)/2,spans=[];
        for(let i=0;i<edge.length;i++){
          let A=edge[i],B=edge[(i+1)%edge.length];
          if((A[1]>mid)===(B[1]>mid))continue;
          spans.push(h=>mix(A[0],B[0],(h-A[1])/(B[1]-A[1])))
        }
        spans.sort((a,b)=>a(mid)-b(mid));
        for(let i=1;i<spans.length;i+=2){
          const l=spans[i-1],r=spans[i];
          face(fromImage(l(lo),lo,H),fromImage(r(lo),lo,H),fromImage(r(hi),hi,H),fromImage(l(hi),hi,H),water?0x7cc6d7:0xe9dfca);
        }
      }
      for(let k=0;k<edge.length;k++){
        let a=edge[k],b=edge[(k+1)%edge.length];
        let f=(b[1]-a[1]),d=a[0]-b[0],r=water?7.2/Math.hypot(f,d):0;
        if(water)face(fromImage(...a,H),fromImage(...b,H),fromImage(b[0]+r*f,b[1]+r*d,.165),fromImage(a[0]+r*f,a[1]+r*d,.165),0xd6c9b0);
        beam(...fromImage(...a,H),...fromImage(...b,H),.119,0xf6edda)
      }
    }
    waterline(poolBank,true);waterline(island,false);waterline(splash,true);
    // Keep the walk out of both pools without blocking the lawn between them.
    for(let [u,v,w,d] of [[149,92,21,34],[175,87,18,23],[119,116,41,20],[128,142,21,22],[232,298,23,20]]){
      const [x,,z]=fromImage(u,v,0);
      solid(290-x,155-z,w,d)
    }
    for(let [a,b] of [[[208,118],[227,108]],[[174,147],[109,115]]]){
      const A=fromImage(...a,.42),B=fromImage(...b,.32);
      for(let k=0;k<15;k++){
        const point=(t,h)=>[mix(A[0],B[0],t),h+.32*sin(t*PI),mix(A[2],B[2],t)];
        beam(...point(k/15,.48),...point((k+1)/15,.48),.243,0xae906b)
      }
    }
    const tower=fromImage(152,46,.2);
    box(tower[0],2.08,tower[2],4.6,4.16,4.2,0xd1c4af);
    for(let k=0;k<3;k++){
      const path=t=>fromImage(152+33*sin(t*4.27+k*.6)+k*5,45+t*42,.51+4.19*(1-t)**2);
      for(let i=0;i<34;i++)beam(...path(i/34),...path((i+1)/34),.425,k===1?0x7f9ca7:0xd9d3c4)
    }
    for(let k=0;k<18;k++){
      const [x,,z]=fromImage(284+9.34*k,67+1.34*k,0);
      box(x,.49,z,2.77,.23,.81,0xdedbc8);
      box(x,.33,z,.48,.53,.74,0x596568)
    }
    for(let i=0;i<11;i++){at(211+i*3,245+rand()*4);box(0,1.18,0,.09,2.36,.09,iron);crown(0,2.33,0,1.44,.38,i%2?white:azure,9)}
    row(218,231,245,232,5,7.3);
    row(210,282,195,292,5,6.3);
    row(327,274,344,260,7,8)
  }
  if(park){
    for(let i=0;i<55;i++){at(382+rand()*9,95+rand()*133);person(0,0)}
    for(let i=0;i<17;i++){at(236+rand()*88,328+rand()*6);person(0,0)}
  }
  local()
}

