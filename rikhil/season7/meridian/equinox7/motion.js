import {dirs} from '../../breakwater/plan.js'
import {accel,z} from '../../builds.js'
import {tracker} from './tracker.js'
const limit=(x,l=1)=>Math.max(-l,Math.min(l,x))
const coast=Array.from({length:51},(_,i)=>9*(1-.9**i))
const reach=coast.map((c,j)=>10*accel(0)*(j-c))
// Project a held movement into nine candidate paths. Each projectile
// contributes at most its largest exposure along each path.
export function exposure(s,prior){
 const {shots,x,y,ux,uy,dt}=s
 const risk=new Float64Array(9),peak=new Float64Array(9)
 const norm=Math.hypot(prior.dx,prior.dy)||1
 for(const p of shots){
  const drone=p.sides!==1,large=p.r>=24
  const dx=p.x-x,dy=p.y-y
  if(!p.steps&&!drone||dx*p.u+dy*p.v>70&&!drone)continue
  const speed=Math.hypot(p.u,p.v)
  const radius=p.r+34+(large?17:drone?12:5)
  peak.fill(0)
  const horizon=large||drone?37:22
  for(let j=2;j<=horizon;j+=2){
   const free=Math.max(0,j-Math.min(6,dt)),shift=reach[free],coastTime=coast[j]
   const priorMove=(reach[j]-shift)/norm
   const slow=large?Math.min(1,12/Math.max(speed,1)):drone?.7:1
   const travel=slow*j+(1-slow)*coastTime
   const u=dx+p.u*travel-ux*coastTime-priorMove*prior.dx
   const v=dy+p.v*travel-uy*coastTime-priorMove*prior.dy
   if(u*u+v*v>(shift+2*radius)**2)continue
   for(let i=0;i<9;i++){
    const a=u-shift*dirs[i].x,b=v-shift*dirs[i].y
    const dist=(a*a+b*b)/(radius*radius)
    peak[i]=Math.max(peak[i],(1-j/56)/(1+dist*dist))
   }
  }
  const weight=large?1.35:drone?.66:p.r<9?.15:.36
  for(let i=0;i<9;i++)risk[i]+=peak[i]*weight
 }
 return risk
}
export const rules={
 Close:[170,4,.25,6,1],Surge:[280,3.2,1,10,.8],Arc:[365,2.6,3.1,10,1.2],
 Skirt:[545,3.5,2.1,13,.7],Dodge:[400,0,0,19,2],Block:[340,1,.4,7,2.6],
 Sweep:[310,3.2,-3.2,12,.65],Ram:[70,6,.2,3,.5]
}
export function steer(s,prior,a,params,edge,hand){
 const [gap,drive,orbit,danger,trust]=params
 const {x,y,ux,uy,nx,ny,d,t}=s
 const risks=exposure(s,prior)
 const radial=drive*limit((d-gap)/145)
 const turn=orbit<0?hand*(Math.floor(t/70)%2?1:-1):hand
 const dx=nx*radial-ny*turn*Math.abs(orbit)+trust*a.dx,dy=ny*radial+nx*turn*Math.abs(orbit)+trust*a.dy
 let choice=4,best=-Infinity
 for(let i=0;i<9;i++){
   const q=dirs[i]
   const rim=Math.max(Math.abs(x+ux*8+q.x*88),Math.abs(y+uy*8+q.y*88))
   const cost=Math.max(0,(rim-edge+54)/38)
   const score=dx*q.x+dy*q.y-danger*risks[i]-cost+.22*(prior.dx===q.dx&&prior.dy===q.dy)
   if(score>best){best=score;choice=i}
 }
 const {dx:u,dy:v}=dirs[choice]
 return u===a.dx&&v===a.dy?a:{...a,dx:u,dy:v}
}
export function pilot(base,side,config,log){
 const see=tracker(config.exact),edge=side*z/2
 let prior,last,hand,changes=0
 const act=f=>{
  if(!f?.alive)return base(f)
  if(last===f.tick)return prior
  last=f.tick
  const a=base(f),s=see(f)
  if(!s||!prior||s.d<40||!a.fire)return prior=a
  const k=config[s.family]??config.all
  if(!rules[k])return prior=a
  hand??=Math.sign(s.nx*a.dy-s.ny*a.dx)||1
  const command=steer(s,prior,a,rules[k],edge,hand)
  if(command!==a)changes++
  if(log)log(s,command)
  return prior=command
 }
 act.usage=()=>changes
 return act
}
