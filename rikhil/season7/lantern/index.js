import {createTrim} from '../trim/index.js'
import {createLuff} from '../luff/index.js'
import {createArc} from '../spindle/rock/index.js'

// Equidistant releases at 45 and 90 degrees around the visible body.
// Require both angles on separate ticks to exclude parallel streams.
export function penta(){
  let narrow=-Infinity,wide=-Infinity,locked=false
  return (f,b)=>{
    if(locked||!b)return locked
    const near=[]
    for(const q of f.entities){
      if(q.self||q.color!==15||q.sides!==1||q.radius!==14)continue
      const x=q.x-b.x,y=q.y-b.y,d=Math.hypot(x,y)
      if(d>=42&&d<=104)near.push({x,y,d})
    }
    if(near.length!==2)return false
    const [a,c]=near
    if(Math.abs(a.d-c.d)>7)return false
    const angle=Math.atan2(Math.abs(a.x*c.y-a.y*c.x),a.x*c.x+a.y*c.y)
    if(Math.abs(angle-Math.PI/4)<.106)narrow=f.tick
    if(Math.abs(angle-Math.PI/2)<.106)wide=f.tick
    return locked=f.tick-Math.min(narrow,wide)<=64
  }
}

// Run Vortex once. The tap exposes the same camera pilot before Trim
// and Luff. Both residuals observe every unique frame, even when vetoed.
export function createLantern(p,side,vortex,create){
  const {trim,luff,...plain}=vortex.pilot
  const level=plain.build.stats[4],pilot=create(plain,side),detect=penta()
  let safe
  const wrapped=createTrim(trim,side,f=>safe=pilot(f),level)
  const full=createArc(vortex.arc,side,createLuff(luff,side,wrapped,level))
  let first,last,out,hp=1,hit=-Infinity,until=-Infinity,next=0,changed=0,lock=null,bursts=0
  let gap=1
  const act=f=>{
    if(!f?.alive)return full(f)
    if(f.tick===last)return out
    first??=f.tick
    if(last!==undefined)gap=Math.max(gap,f.tick-last)
    last=f.tick
    const t=last-first,a=out=full(f)
    const b=f.entities.find(o=>!o.self&&o.color===15&&o.sides===1&&o.radius===34)
    if(!detect(f,b))return a
    lock??=t
    if(gap>p.gap)return a
    if(hp-f.healthFraction>=.02)hit=t
    hp=f.healthFraction
    if(t-hit<p.cool||hp<p.floor)until=-Infinity
    if(b&&t>=p.warm&&t>=next&&t-hit>=p.cool&&hp>=p.floor&&Math.hypot(b.x,b.y)>=p.range){
      bursts++
      until=t+p.duration
      next=until+p.rest
    }
    if(t<until||a===safe)return a
    if(a.dx!==safe.dx||a.dy!==safe.dy||a.aimX!==safe.aimX||a.aimY!==safe.aimY)changed++
    return out=safe
  }
  act.usage=()=>changed
  act.stats=()=>({lock,bursts})
  return act
}
