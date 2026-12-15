import {everyOther} from "../haloaim/cadence.js"
import {detector} from '../haloaim/index.js'
import {watch,steer} from '../haloaim/track.js'
import {lagFilter,slots} from '../drift/filter.js'
import {z} from '../builds.js'

// Score four displacement laws when their delayed labels become visible.
export function learner(){
 let last
 const history=[],errors=[0,0,0,0]
 function predict(q,h){
   const coast=9*(1-.9**h),push=h-coast
   return [[coast*q.u,coast*q.v],[h*q.u,h*q.v],
    [h*q.u+push*q.du,h*q.v+push*q.dv],[0,0]]
 }
 return (t,x,y)=>{
   if(t<=last?.t)return last
   const dt=t-last?.t
   if(!(dt<=6))history.length=0
   const u=dt<=6?.55*last.u+.45*(x-last.x)/dt:0
   const v=dt<=6?.55*last.v+.45*(y-last.y)/dt:0
   const q=history.find(p=>t-p.t<=18)
   if(q&&t-q.t>=12)predict(q,t-q.t).forEach(([a,b],i)=>{
     errors[i]=.86*errors[i]+.14*Math.min(110,Math.hypot(x-q.x-a,y-q.y-b))
   })
   const old=history.find(p=>t-p.t<=5)
   last={t,x,y,u,v,du:old?u-old.u:0,dv:old?v-old.v:0}
   history.push(last)
   while(t-history[0].t>19)history.shift()
   const w=errors.map(e=>Math.exp(-e/8)),sum=w.reduce((a,b)=>a+b)
   const state=last
   state.offset=h=>predict(state,h).reduce(([x,y],[a,b],i)=>[x+a*w[i]/sum,y+b*w[i]/sum],[0,0])
   return last
 }
}
export function createStarling(p,side,base){
 const cadence=everyOther()
 const edge=side*z/2,detect=detector(),track=watch(edge),filter=lagFilter(),update=learner()
 let tick,out,kind=null,changes=0,last
 const act=f=>{
   if(!f?.alive)return base(f)
   if(tick===f.tick)return out
   tick=f.tick
   const raw=base(f),s=filter.observe(f),state=track(f)
   const {x,y,t,c,ux,uy}=s
   const body=f.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
   if(body)last=update(t,x+body.x,y+body.y)
   const done=a=>{
     if(a!==raw)changes++
     return out=filter.remember(s,a)
   }
   if((p.strict&&!cadence(t))||!detect(f))return done(raw)
   kind='pair'
   if(!state||(p.gapOnly&&!c.half&&!c.jitter))return done(raw)
   const fixed=c.half?(c.offset===2?2.5:4.5):c.jitter?0:2
   let a=p.move?steer(state,raw,{...p,delay:Math.round(fixed||s.mean)}):raw
   if(!last||t-last.t>8||!p.mix)return done(a)
   const {h,g}=slots(s,{fixed,sharp:1,width:c.jitter?1.45:.7,center:p.center})[0]
   const lead=t-last.t+h+p.extra+p.lead*Math.max(0,state.d-144)/18
   const [dx,dy]=last.offset(lead)
   const theta=Math.atan2(last.y+dy-y-uy*(h-1),last.x+dx-x-ux*(h-1))
     +(Math.floor(t/8)%2?1:-1)*g*Math.PI/12
   const old=Math.atan2(a.aimY*540,a.aimX*960)
   const angle=old+p.mix*Math.atan2(Math.sin(theta-old),Math.cos(theta-old))
   return done({...a,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)})
 }
 act.record=()=>({kind,changes})
 return act
}
