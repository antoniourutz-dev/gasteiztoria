/* A short passing drill for the staged match scene. The rest pose is
   always used for export, analysis, comparison and reduced motion. */
function stagePlayers(m,t){
  if(!m.actors.length)return;
  const start=m.actors[0].first,end=m.actors.at(-1).end,base=m.base||0;
  if(!m.rest){
    if(t==null)return;
    m.rest=m.v.slice(start-base,end-base)
  }
  if(t==null&&!m.posed)return;
  const out=m.v,src=m.rest;
  m.posed=t!==null;
  out.set(src,start-base);
  if(t!==null){
    const cycle=t%4.4,part=cycle%2.2,s=Math.min(1,part/1.76);
    const dir=cycle<2.2?1:-1;
    const run=dir*(2*s*(1.145-.145*s)-1);
    for(const a of m.actors){
      if(a.ball){
        const dist=(run+1)*Math.hypot(a.x,a.z);
        const angle=dist/.114,c=cos(angle),v=sin(angle);
        const lift=.034*Math.max(0,1-s*5)*Math.abs(sin(s*PI*9));
        for(let i=a.first;i<a.end;i+=8){
          const x=out[i-base]-a.x,y=out[i-base+1]-a.y,z=out[i-base+2]-a.z;
          const u=.957826*x+.287348*z,w=-.287348*x+.957826*z,r=c*u+v*y;
          out[i-base]=-run*a.x+.957826*r-.287348*w;out[i-base+1]=a.y+c*y-v*u+lift;
          out[i-base+2]=-run*a.z+.287348*r+.957826*w
        }
        continue
      }
      const close=Math.abs(a.x)===3.1,p=a.phase;
      const nearKick=cycle-(a.x<0?0:2.2),when=nearKick>2.2?nearKick-4.4:nearKick;
      const kick=close?.467*Math.exp(-((when-.106)**2)/.012)-.213*Math.exp(-((when+.161)**2)/.017):0;
      const flex=close?.518*Math.exp(-((when+.154)**2)/.009)+.269*Math.exp(-((when-.248)**2)/.017):0;
      const sway=sin(2.42*t+p*3.1)*.025,breath=.009*cos(t*3.08+p);
      const turn=.183*sin(t*1.41+p*1.35)+.12*sin(.8*t+p),ct=cos(turn),st=sin(turn);
      const C=cos(a.direction),S=sin(a.direction);
      // Each limb rotates about its own anatomical pivot. The planted
      // foot stays fixed while the torso shifts above the pelvis.
      function segment(i,limb,side=0,pivot=.98,depth=0){
        const swing=limb===1&&side===1?kick:limb===2?side*(.107*sin(3.2*t+p)-kick*.53):0;
        const c=cos(swing),v=sin(swing);
        const knee=limb===1&&side===1&&flex>.001;
        const ck=cos(flex),sk=sin(flex);
        for(;i<limbEnd;i+=8){
          const j=i-start,dx=src[j]-a.x,dz=src[j+2]-a.z;
          let x=dx*C-dz*S,y=src[j+1],z=dx*S+dz*C;
          if(knee&&y<.657){
            const h=y-.627,d=z+.16,w=clamp((.657-y)/.064,0,1);
            y+=w*((ck-1)*h+sk*d);z+=w*((ck-1)*d-sk*h)
          }
          if(swing!==0){
            let h=y-pivot,d=z-depth;
            y=pivot+c*h-v*d;z=depth+v*h+c*d
          }
          if(limb===4){
            const d=z+.205;
            z=-.205+d*ct-x*st;x=x*ct+d*st
          }
          const weight=clamp((y-.24)/1.16,0,1);
          x+=weight*sway;y+=weight*breath;z+=weight*(.013*sin(t*2.7+p)-.046*kick);
          out[i-base]=a.x+x*C+z*S;out[i-base+1]=y;out[i-base+2]=a.z+z*C-x*S
        }
      }
      let limbEnd;
      for(let [i,j,side] of a.legs){limbEnd=j;segment(i,1,side)}
      for(let [i,j,side,y,z] of a.arms){limbEnd=j;segment(i,2,side,y,z)}
      limbEnd=a.neck;segment(a.chest,3);limbEnd=a.end;segment(a.neck,4)
    }
  }
  m.dirtyFigures=[start,end]
}
let motionTimer=0,sceneTime=0;
function animateScene(m){
  const moving=immersed&&!document.hidden&&!lightbox.open&&!proofActive&&!dialog.open&&!reduceMotion.matches;
  const active=moving&&!district&&crowd&&live().year!==1922;
  sceneTime=moving?performance.now()*.001:0;
  stagePlayers(m,active?sceneTime:null);
  const avenue=moving&&district&&Math.abs((pos[0]-40)*.8503+(pos[2]-155)*.5264)<38;
  animateWalkers(m,avenue?sceneTime:null);
  clearTimeout(motionTimer);ciclo=false;
  // Cap the idle cost. A software-only device animates bodies as it
  // navigates, and uses a cached colour + depth pass while it is still.
  if(moving&&!stroll&&!drag.size&&!keys.size&&!dx&&!dz&&(active||avenue||!render.soft&&(district||live().year===1922))){
    ciclo=true;
    motionTimer=setTimeout(()=>{if(!frame&&immersed&&!document.hidden)frame=requestAnimationFrame(animate)},render.soft?96:54)
  }
}

// The stance foot stays on the gravel as the body moves past it. During
// the swing phase both the thigh and shin turn about separate joints.
function animateWalkers(m,t){
  if(t==null&&!m.strolling)return;
  const start=m.walkers[0].first,A=m.v,base=m.base||0;
  if(!m.walkRest)m.walkRest=A.slice(start-base,m.count-base);
  const rest=m.walkRest;
  A.set(rest,start-base);m.strolling=t!==null;
  if(t!==null)for(let w of m.walkers){
    const s=((w.s+w.speed*t*w.d-7)%340+340)%340+7;
    const along=s-w.s,C=cos(w.a),S=sin(w.a);
    const phase=t*w.speed*2*PI/1.344+w.seed*.912;
    const sway=.024*sin(phase),lift=.032*cos(2*phase),yaw=.052*sin(phase);
    let u=w.x+.5264*along,v=w.z-.8503*along;
    // Leave room around the visitor and give way before reaching the camera.
    if(typeof pos!=='undefined'&&pos&&pos.length>=3){
      const cross=(pos[0]-u)*.8503+(pos[2]-v)*.5264;
      const approach=Math.abs((pos[0]-u)*.5264-(pos[2]-v)*.8503);
      if(approach<3.86&&Math.abs(cross)<1.17){
        const q=clamp((3.86-approach)/2.75,0,1);
        const step=(cross>=0?-1:1)*(1.17-Math.abs(cross))*q*q*(3-2*q);
        u+=.8503*step;v+=.5264*step
      }
    }
    w.now=[u,v];
    function rotate(first,end,angle=0,pivot=.987,shin=0,foot=false){
      const c=cos(angle),r=sin(angle),cs=cos(shin),sn=sin(shin),cy=cos(yaw),sy=sin(yaw);
      for(let i=first;i<end;i+=8){
        const j=i-start,dx=rest[j]-w.x,dz=rest[j+2]-w.z;
        let x=dx*C-dz*S,y=rest[j+1],z=dx*S+dz*C;
        const original=y;
        if(shin){
          const h=y-.54,b=z+.01;
          y=.54+cs*h-sn*b;z=-.01+sn*h+cs*b
        }
        if(angle){
          const h=y-pivot,b=z;
          y=pivot+c*h-r*b;z=r*h+c*b
        }
        if(foot){
          const k=sin(angle+shin),b=rest[j+2]-w.z;
          y+=k*(dx*S+b*C+.04)
        }
        if(first===w.body){const dx=x; x=x*cy+z*sy;z=z*cy-dx*sy}
        x+=sway*clamp(original/.93,0,1);
        y+=lift*clamp(original/.8,0,1);
        if(first<w.body&&pivot===.987)y=Math.max(.023,y-.048*(1-clamp(original/.74,0,1)));
        A[i-base]=u+x*C+z*S;A[i-base+1]=y;A[i-base+2]=v+z*C-x*S
      }
    }
    for(let [a,b,c,end,k] of w.legs){
      const q=phase+(k===1?0:PI),bend=.066+.703*Math.max(0,cos(q))**2;
      const swing=.347*sin(q)+.37*bend;
      rotate(a,b,swing);rotate(b,c,swing,.987,-bend);rotate(c,end,swing,.987,-bend,true)
    }
    for(let [a,b,k,y] of w.arms)rotate(a,b,-.235*k*sin(phase),y);
    rotate(w.body,w.end)
  }else for(let w of m.walkers)w.now=null;
  m.dirtyFigures=[Math.min(start,m.dirtyFigures?.[0]??start),m.count]
}

