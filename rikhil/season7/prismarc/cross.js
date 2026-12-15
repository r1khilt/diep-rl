// Frame-to-frame projectile tracking in absolute camera coordinates. Predict
// threat assuming exponentially decaying launch speed and camera latency.
import {z,accel} from '../builds.js'
const dirs=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,n=Math.hypot(dx,dy)||1
 return {dx,dy,x:dx/n,y:dy/n}
})
const coast=Array.from({length:48},(_,h)=>9*(1-.9**h)),speed=10*accel(0)
const clip=x=>Math.max(-1,Math.min(1,x))
export function cross(p,base){
 let old=[],prev,b,clock=0,delayed=false,sign
 return f=>{
  const a=base(f)
  const {gridX:x,gridY:y,tick:t}=f
  const dt=prev?t-prev.t:1
  if(prev&&dt===0)return a
  if(dt>1)delayed=true
  const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
  prev={x,y,t}
  const row=[]
  for(const q of f.entities){
   if(q.self||q.color!==15||q.sides!==1)continue
   const u=x+q.x,v=y+q.y
   if(q.radius===34){
     const k=t-b?.t
     const vx=k<=6?.4*b.vx+.6*(u-b.x)/k:0,vy=k<=6?.4*b.vy+.6*(v-b.y)/k:0
     b={x:u,y:v,t,vx,vy}
   }
   if((q.radius===10||q.radius===14)&&q.x*q.x+q.y*q.y<810**2)row.push({x:u,y:v,r:q.radius})
  }
  const costs=new Float64Array(9),delay=delayed?p.delay:2
  for(const q of row){
    let match,cost=(38*dt)**2
    for(const w of old){
      if(w.used||w.r!==q.r)continue
      const e=(w.x+(w.dx||0)*dt-q.x)**2+(w.y+(w.dy||0)*dt-q.y)**2
      if(e<cost){cost=e;match=w}
    }
    if(!match)continue
    match.used=true
    const dx=q.dx=(q.x-match.x)/dt,dy=q.dy=(q.y-match.y)/dt
    const distance=Math.hypot(dx,dy),rx=q.x-x,ry=q.y-y
    if(distance<10||rx*dx+ry*dy>=0)continue
    const ratio=41*z/distance,risk=new Float64Array(9)
    for(let h=delay+1;h<=30;h+=2){
      const step=coast[h]+ratio*(h-coast[h])
      const u=rx+dx*step-ux*coast[h],v=ry+dy*step-uy*coast[h]
      const reach=speed*(h-delay-coast[h-delay])
      if(u*u+v*v>(reach+130)**2)continue
      for(let i=0;i<9;i++){
       const qd=dirs[i],err=((u-reach*qd.x)**2+(v-reach*qd.y)**2)/(q.r+34+p.margin)**2
       if(err<2)risk[i]=Math.max(risk[i],(1-h/48)*(2-err)/(.35+err))
      }
    }
    for(let i=0;i<9;i++)costs[i]+=risk[i]*(q.r===14?1:.6)
  }
  old=row
  if(!b||t-b.t>10)return a
  const d=Math.max(1,Math.hypot(b.x-x,b.y-y)),nx=(b.x-x)/d,ny=(b.y-y)/d
  sign??=Math.sign(nx*a.dy-ny*a.dx)||1
  const approach=clip((d-p.gap)/90)
  const turn=sign*p.slide*(Math.floor(t/p.turn)%2?1:-1)
  const mx=nx*approach-ny*turn+p.hold*a.dx+p.track*b.vx
  const my=ny*approach+nx*turn+p.hold*a.dy+p.track*b.vy
  let best=-Infinity,dir
  for(let i=0;i<9;i++){
    const q=dirs[i],score=q.x*mx+q.y*my-p.avoid*costs[i]
    if(score>best){best=score;dir=q}
  }
  return {...a,dx:dir.dx,dy:dir.dy}
 }
}
