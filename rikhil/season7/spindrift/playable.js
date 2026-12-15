import {aim} from './aim.js'
import {gauge} from '../knot/gauge.js'
import {evade} from './evade.js'

// Apply the response to an existing camera-only pilot.
export function wrap(p,side,base){
 if(!p.delay&&!p.response&&!p.tactic)return base
 const watch=gauge(),route=evade(side),align=p.aim&&aim(side)
 let level=0
 let first,last,out,active=false,one=false,two=false,trigger,changed=0
 const act=f=>{
  if(!f?.alive)return base(f)
  if(last===f.tick)return out
  const t=f.tick-(first??=f.tick)
  if(last!==undefined){
   if(f.tick-last!==1)one=true
   if(f.tick-last!==2)two=true
  }
  last=f.tick
  const a=base(f)
  out=a
  if(t<(p.delay??0))out={...a,fire:false}
  if(p.response){
   const q=watch(f)
   if(!active&&q?.confirmed&&q.accepted>=3&&q.level<=(p.max??2.35)){
    level=q.level;active=true
   }
   if(active&&one&&two)trigger??=t
  }else trigger??=0
  if(trigger!==undefined&&p.evade)out=route(f,out,p.assume??level,p.evade)
  if(trigger!==undefined&&p.tactic&&t>=(p.start??0)){
   const b=f.entities.find(q=>q.color===15&&!q.self&&q.sides===1&&q.radius===34)
   if(b)out=steer(out,b,p.tactic,t)
  }
  if(align)out=align(f,out,trigger!==undefined&&p.aim)
  if(out.dx!==a.dx||out.dy!==a.dy||out.fire!==a.fire||out.aimX!==a.aimX||out.aimY!==a.aimY)changed++
  return out
 }
 act.log=()=>[trigger??-1,changed]
 return act
}
function steer(a,b,p,t){
 const d=Math.hypot(b.x,b.y)||1,nx=b.x/d,ny=b.y/d
 const spin=Math.floor(t/(p.period??42))%2?1:-1
 const side=(p.sweep??0)*spin
 const drive=(p.drive??0)*Math.max(-1,Math.min(1,(d-(p.gap??150))/100))
 const x=a.dx+nx*drive-ny*side,y=a.dy+ny*drive+nx*side,r=Math.hypot(x,y)||1
 return {...a,dx:Math.round(x/r),dy:Math.round(y/r)}
}
