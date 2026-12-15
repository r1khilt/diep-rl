import {dirs} from '../../breakwater/plan.js'
import {accel,z} from '../../builds.js'
const coast=Array.from({length:49},(_,j)=>9*(1-.9**j))
const limit=x=>Math.max(-1,Math.min(1,x))
// Each minion is projected under two control hypotheses. It can continue
// its current motion or chase the observed player position. Correlated
// approach directions make a distant flank cheaper than crossing a pack.
export function course(s,a,prior,edge,setting,hand){
 const {x,y,ux,uy,nx,ny,d,shots,dt}=s
 const [gap,drive,slide,trust,avoid,delay=0]=setting
 const speed=10*accel(1)
 const horizon=36
 const risk=new Float64Array(9),peak=new Float64Array(9)
 let seen=0,close=0
 for(const p of shots){
  if(p.r!==17||p.sides!==1)continue
  const dx=p.x-x,dy=p.y-y,r=Math.max(1,Math.hypot(dx,dy))
  if(r>680)continue
  seen++
  if(r<250)close++
  const toward=Math.max(0,-(p.u*dx+p.v*dy)/r)
  const u=-dx*11/r,v=-dy*11/r
  peak.fill(0)
  const latency=delay||Math.min(7,dt),norm=Math.hypot(prior.dx,prior.dy)||1
  for(let j=2;j<=horizon;j+=2){
   const h=Math.max(0,j-latency),move=speed*(h-coast[h])
   const commit=(speed*(j-coast[j])-move)/norm
   const X=dx-ux*coast[j]-commit*prior.dx,Y=dy-uy*coast[j]-commit*prior.dy
   const w=1-j/55
   for(let i=0;i<9;i++){
     const b=dirs[i],tx=X-move*b.x,ty=Y-move*b.y
     const A=(tx+p.u*j)**2+(ty+p.v*j)**2
     const B=(tx+p.u*coast[j]+u*(j-coast[j]))**2+(ty+p.v*coast[j]+v*(j-coast[j]))**2
     const harm=.4/(1+(A/6300)**2)+.6/(1+(B/7200)**2)
     peak[i]=Math.max(peak[i],w*harm)
   }
  }
  for(let i=0;i<9;i++)risk[i]+=peak[i]*(.65+.35*limit(toward/10))
 }
 if(!seen)return a
 const push=drive*limit((d-gap)/160)
 const turn=slide*hand
 let best=-Infinity,id=4
 for(let i=0;i<9;i++){
   const q=dirs[i]
   const rim=Math.max(Math.abs(x+ux*8+q.x*118),Math.abs(y+uy*8+q.y*118))
   const score=push*(q.x*nx+q.y*ny)+turn*(q.y*nx-q.x*ny)+trust*(q.x*a.dx+q.y*a.dy)
    -Math.max(0,rim-edge+50)/35-avoid*risk[i]+.28*(q.dx===prior.dx&&q.dy===prior.dy)
   if(score>best){best=score;id=i}
 }
 const {dx,dy}=dirs[id]
 return dx===a.dx&&dy===a.dy?a:{...a,dx,dy}
}
export const tactics={
   Break:[155,4,.5,1,10],Orbit:[320,3,3.2,.7,9],Flee:[530,2,2.8,.8,12],Guard:[380,0,0,2.1,9],
   Crush:[130,6,1.4,.5,5],Range:[420,2.5,1.7,1.5,15],Glide:[180,2.6,2.7,1.5,14],Sweep:[270,3.7,1.4,.7,4]
}
export const applyOrbit=(base,side,observe,setting)=>{
 const edge=side*z/2
 let out,last,changes=0,hand
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return out
   last=f.tick
   const a=base(f),s=observe(f)
   if(!out||s?.family!=='factory')return out=a
   hand??=Math.sign(s.nx*a.dy-s.ny*a.dx)||1
   const b=course(s,a,out,edge,setting,hand)
   if(b!==a)changes++
   return out=b
 }
 act.usage=()=>changes
 return act
}
