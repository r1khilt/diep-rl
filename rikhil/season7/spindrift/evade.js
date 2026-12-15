import {z,accel} from '../builds.js'
const norm=Math.hypot
const coast=Array.from({length:61},(_,i)=>9*(1-.9**i))
const dirs=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,n=norm(dx,dy)||1
 return {dx,dy,x:dx/n,y:dy/n}
})
// Associate incoming circles using the estimated enemy cruise speed.
// Slow circles can move less than ten pixels per tick.
export function link(f,old,dt,v,color=15){
 const now=[],pairs=[]
 for(const q of f.entities){
  if(q.self||q.sides!==1||q.color!==color||q.radius!==10&&q.radius!==14)continue
  const b={x:q.x+f.gridX,y:q.y+f.gridY,r:q.radius}
  now.push(b)
  if(dt>7)continue
  for(const a of old){
   if(a.r!==b.r)continue
   const x=b.x-a.x,y=b.y-a.y,m=norm(x,y)/dt
   if(m<.7*v||m>v+17)continue
   const travel=a.speed?(dt-coast[dt])*v+coast[dt]*a.speed:0
   const cost=a.speed?norm(x-travel*a.u,y-travel*a.w)/dt:3+Math.abs(m-v-3)/12
   if(cost<5)pairs.push({a,b,cost,m,x,y})
  }
 }
 pairs.sort((a,b)=>a.cost-b.cost)
 for(const {a,b,m,x,y} of pairs){
  if(b.speed||a.used)continue
  a.used=true;b.u=x/(dt*m);b.w=y/(dt*m)
  b.speed=v+(m-v)*dt*.9**dt/coast[dt]
 }
 return now
}
export function evade(side){
 let last,old=[],prior
 const edge=side*z/2,speed=10*accel(0)
 return (f,a,level,p)=>{
  const x=f.gridX,y=f.gridY,t=f.tick
  const dt=last?t-last.t:1,ux=last?(x-last.x)/dt:0,uy=last?(y-last.y)/dt:0
  last={x,y,t}
  const cruise=(20+3*level)*z
  const shots=old=link(f,old,dt,cruise)
  const b=f.entities.find(q=>!q.self&&q.color===15&&q.radius===34&&q.sides===1)
  const previous=prior??a;prior=a
  if(!b)return a
  const risk=new Float64Array(9),peak=new Float64Array(9)
  const m=norm(previous.dx,previous.dy)||1
  const hmax=p.horizon??34,delay=p.lag??5
  const path=[]
  for(let h=delay+1;h<=hmax;h+=2){
   const reach=h-delay-coast[h-delay],commit=h-coast[h]-reach
   path.push({h,r:reach*speed,x:ux*coast[h]+commit*speed*previous.dx/m,y:uy*coast[h]+commit*speed*previous.dy/m})
  }
  for(const q of shots){
   if(!q.speed)continue
   const X=q.x-x,Y=q.y-y
   if(X*q.u+Y*q.w>=0)continue
   peak.fill(0)
   for(const s of path){
    const d=s.h*cruise+coast[s.h]*(q.speed-cruise)
    const A=X+d*q.u-s.x,B=Y+d*q.w-s.y
    if(A*A+B*B>(s.r+100)**2)continue
    for(const [i,v] of dirs.entries()){
     const sq=(A-v.x*s.r)**2+(B-v.y*s.r)**2
     const damage=(1-s.h/75)/(1+(sq/2250)**2)
     if(damage>peak[i])peak[i]=damage
    }
   }
   for(let i=0;i<9;i++)risk[i]+=peak[i]*(q.r===14?1:.6)
  }
  const d=norm(b.x,b.y)||1,nx=b.x/d,ny=b.y/d
  const drive=(p.drive??2)*Math.max(-1,Math.min(1,(d-(p.gap??530))/120))
  const turn=(p.orbit??1)*(Math.floor(t/(p.turn??45))%2?1:-1)
  const dx=nx*drive-ny*turn+a.dx*(p.trust??1)-1.7*(x/edge)**5
  const dy=ny*drive+nx*turn+a.dy*(p.trust??1)-1.7*(y/edge)**5
  let best=-Infinity
  for(const [i,v] of dirs.entries()){
   const score=dx*v.x+dy*v.y-(p.avoid??7)*risk[i]
   if(score>best){best=score;prior={...a,dx:v.dx,dy:v.dy}}
  }
  return prior
 }
}
