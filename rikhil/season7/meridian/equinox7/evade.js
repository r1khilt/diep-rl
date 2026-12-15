import {accel,z} from '../../builds.js'
import {dirs} from '../../breakwater/plan.js'
import {tracker} from './tracker.js'
import {steer,rules} from './motion.js'
const coast=Array.from({length:51},(_,j)=>9*(1-.9**j))
const step=10*accel(1)
export function dodge(s,a,prior,edge,params){
 const {ux,uy,x,y,dt,shots}=s
 const {duration=36,weight=24,safety=16,commit=1,stick=.6}=params
 const risk=new Float64Array(9),peak=new Float64Array(9)
 const norm=Math.hypot(prior.dx,prior.dy)||1
 let threat=false
 for(const q of shots){
  if(q.sides!==1||q.r<24||!q.steps)continue
  const dx=q.x-x,dy=q.y-y,R=q.r+34+safety
  if(dx*q.u+dy*q.v>0)continue
  const speed=Math.max(1,Math.hypot(q.u,q.v))
  peak.fill(0)
  for(const scale of [1,Math.min(1,11/speed),Math.min(1,6/speed)]){
   for(let j=1;j<=duration;j++){
    const drag=coast[j],h=Math.max(0,j-Math.min(dt*commit,10))
    const travel=scale*j+(1-scale)*drag
    const move=step*(h-coast[h]),priorMove=(step*(j-drag)-move)/norm
    const a=dx+travel*q.u-drag*ux-priorMove*prior.dx
    const b=dy+travel*q.v-drag*uy-priorMove*prior.dy
    if(a*a+b*b>(move+2*R)**2)continue
    for(let k=0;k<9;k++){
      const dir=dirs[k],X=a-move*dir.x,Y=b-move*dir.y
      const d=(X*X+Y*Y)/(R*R)
      if(d<3)peak[k]=Math.max(peak[k],(1-j/65)/(1+d*d*d))
    }
   }
  }
  for(let k=0;k<9;k++){
    risk[k]+=peak[k]
    if(peak[k]>.06)threat=true
  }
 }
 if(!threat)return a
 let best=-Infinity,id=4
 for(let k=0;k<9;k++){
   const dir=dirs[k]
   const wall=Math.max(Math.abs(x+ux*8+120*dir.x),Math.abs(y+uy*8+120*dir.y))
   const score=a.dx*dir.x+a.dy*dir.y-weight*risk[k]+stick*(dir.dx===prior.dx&&dir.dy===prior.dy)
      -.045*Math.max(0,wall+36-edge)
   if(score>best){best=score;id=k}
 }
 const {dx,dy}=dirs[id]
 return dx===a.dx&&dy===a.dy?a:{...a,dx,dy}
}
export function evade(base,side,settings){
 const see=tracker(true),edge=side*z/2
 let last,prior,hand,changes=0
 const act=f=>{
  if(!f?.alive)return base(f)
  if(last===f.tick)return prior
  last=f.tick
  const a=base(f),s=see(f),rule=settings[s?.family]
  if(!rule||!prior||!a.fire)return prior=a
  hand??=Math.sign(s.nx*a.dy-s.ny*a.dx)||1
  const b=typeof rule==='string'?steer(s,prior,a,rules[rule],edge,hand):dodge(s,a,prior,edge,rule)
  if(a!==b)changes++
  return prior=b
 }
 act.usage=()=>changes
 return act
}
