// Use the observed muzzle and command history to infer which staggered
// barrel will release next. Keep the frozen pilot's movement intact.
import {lagFilter,slots} from '../drift/filter.js'
import {z} from '../builds.js'
const clip=(x,r)=>Math.max(-r,Math.min(x,r))
export function rhythm(p,side,base,detect){
 const timing=lagFilter(),edge=side*z/2
 let tick,action,last,kind,active=0,changes=0,seen=0
 const act=f=>{
   if(!f?.alive)return base(f)
   if(tick===f.tick)return action
   tick=f.tick
   const a=base(f)
   const s=timing.observe(f)
   const {t,x,y,ux,uy,dt,c}=s
   const finish=out=>action=timing.remember(s,out)
   if(dt>1)seen++
   const body=f.entities.find(o=>!o.self&&o.color===15&&o.sides===1&&o.radius===34)
   if(body){
     const dx=x+body.x,dy=y+body.y,h=last?t-last.t:100
     let u=0,v=0
     if(h<=6){
       const k=.55**h
       u=last.u*k+(1-k)*(dx-last.x)/h
       v=last.v*k+(1-k)*(dy-last.y)/h
     }
     last={x:dx,y:dy,u,v,t}
   }
   kind=detect(f)
   if(kind!=='Gunner'||seen<2||!last||t-last.t>120)return finish(a)
   active++
   const age=Math.min(t-last.t,15),rx=last.x+age*last.u-x,ry=last.y+age*last.v-y
   const d=Math.hypot(rx,ry)
   const fixed=c.half?(c.offset===2?2.5:4.5):p.delay
   const {h,g}=slots(s,{fixed,sharp:1,width:1.3,center:p.center})[0]
   const eta=h+p.extra+p.lead*Math.max(0,d-130)/18
   const dx=clip(last.x+(age+eta)*last.u,edge)-x-ux*(h-1)*p.drift
   const dy=clip(last.y+(age+eta)*last.v,edge)-y-uy*(h-1)*p.drift
   const sign=p.sign||(Math.floor(t/8)%2?1:-1)
   const theta=Math.atan2(dy,dx)+sign*g*Math.PI/12*p.stack
   const aimX=.55*Math.cos(theta),aimY=.55*960/540*Math.sin(theta)
   changes++
   return finish({...a,aimX,aimY})
 }
 act.usage=()=>kind==='Auto'&&base.usage?base.usage():{kind:kind??null,active,changes}
 return act
}
