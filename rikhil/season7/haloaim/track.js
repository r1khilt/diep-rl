import {z,accel} from '../builds.js'
import {clip} from '../intercept/network.js'

const cruise=41*z*1.4,run=10*accel(0)
const coast=Array.from({length:48},(_,i)=>9*(1-.9**i))
const directions=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,d=Math.hypot(dx,dy)||1
 return {dx,dy,u:dx/d,v:dy/d}
})

// Retain size identity across images. A fixed-speed tail and a decaying
// launch impulse give an estimate of the last firing position.
export function watch(edge){
 let previous,body,origin
 return f=>{
   const t=f.tick,x=f.gridX,y=f.gridY,dt=t-previous?.t
   const ux=dt?(x-previous.x)/dt:0,uy=dt?(y-previous.y)/dt:0
   const shots=[]
   for(const q of f.entities){
     if(q.self||q.color!==15||q.sides!==1)continue
     const a=x+q.x,b=y+q.y
     if(q.radius===34){
       const h=t-body?.t
       const u=h<=6 ? .4*body.u+.6*(a-body.x)/h:0
       const v=h<=6 ? .4*body.v+.6*(b-body.y)/h:0
       body={x:a,y:b,u,v,t}
     }else if([10,14,17].includes(q.radius))shots.push({x:a,y:b,r:q.radius})
   }
   if(dt>=1&&dt<=6)for(const q of shots){
     for(const p of previous.shots){
       if(q.r!==p.r||p.used)continue
       const u=(q.x-p.x)/dt,v=(q.y-p.y)/dt,m=Math.hypot(u,v)
       if(m<21||m>46)continue
       p.used=true
       const speed=cruise+(m-cruise)*dt*.9**dt/coast[dt]
       q.u=u/m*speed;q.v=v/m*speed
       if((q.x-x)*u+(q.y-y)*v>=0)continue
       const age=clip(Math.round(Math.log(Math.max(.04,(speed-cruise)/18)) / Math.log(.9)),30)
       const h=Math.max(1,age)
       const d=75+cruise*h+18*coast[h]
       const born=t-h
       if(!origin||born>=origin.born){
         origin={x:clip(q.x-d*u/m,edge),y:clip(q.y-d*v/m,edge),born}
       }
       break
     }
   }
   previous={x,y,t,shots}
   const age=t-body?.t
   let ax,ay
   if(age<36&&(!origin||age<=9||origin.born<body.t)){
     ax=body.x+body.u*coast[age];ay=body.y+body.v*coast[age]
   }else if(origin&&t-origin.born<=90){
     ax=origin.x;ay=origin.y
   }else return
   const rx=ax-x,ry=ay-y,d=Math.max(1,Math.hypot(rx,ry))
   return {x,y,t,ux,uy,age,shots,d,nx:rx/d,ny:ry/d}
 }
}

// Roll out each legal move against every approaching track. Preserve
// the worst crossing per track, so a slow crossing only counts once.
export function steer(s,a,p){
 const {drive=3,gap=90,avoid=7,slide=.5,turn=30,margin=14,hold=.25,delay=2}=p
 const lateral=slide*(Math.floor(s.t/turn)%2?1:-1)
 const thrust=drive*clip((s.d-gap)/130)
 const mx=thrust*s.nx-lateral*s.ny+hold*a.dx
 const my=thrust*s.ny+lateral*s.nx+hold*a.dy
 const scores=directions.map(q=>q.u*mx+q.v*my)
 const peak=new Float64Array(9)
 for(const q of s.shots){
   if(!Number.isFinite(q.u))continue
   const x=q.x-s.x,y=q.y-s.y
   if(x*q.u+y*q.v>=0)continue
   const k=cruise/Math.hypot(q.u,q.v),safe=(34+q.r+margin)**2
   peak.fill(0)
   for(let h=delay+1;h<=29;h++){
     const travel=coast[h]+k*(h-coast[h])
     const ax=x+q.u*travel-s.ux*coast[h],ay=y+q.v*travel-s.uy*coast[h]
     const reach=run*(h-delay-coast[h-delay])
     if(ax*ax+ay*ay>(reach+140)**2)continue
     for(let i=0;i<9;i++){
       const d=directions[i]
       const risk=((ax-reach*d.u)**2+(ay-reach*d.v)**2)/safe
       if(risk<2)peak[i]=Math.max(peak[i],(1-h/44)*(2-risk)/(.55+risk))
     }
   }
   for(let i=0;i<9;i++)scores[i]-=avoid*peak[i]
 }
 const {dx,dy}=directions[scores.indexOf(Math.max(...scores))]
 if(p.recover&&s.age!==0&&(s.nx*a.aimX*960+s.ny*a.aimY*540)<.2*Math.hypot(a.aimX*960,a.aimY*540))
   return {...a,dx,dy,aimX:s.nx*.5,aimY:s.ny*480/540}
 return dx===a.dx&&dy===a.dy?a:{...a,dx,dy}
}
