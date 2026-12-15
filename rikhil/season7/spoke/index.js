import {lanes} from './lane.js'
import {z} from '../builds.js'
import {lagFilter,slots} from '../drift/filter.js'
const clamp=(x,m=1)=>Math.min(m,Math.max(-m,x))
// Look for successive quarter-turn pairs too close in time for an ordinary
// four-way source. For the rapid stream also require a second launch size.
export function detect(strict=false){
  let blocked=false,bursts=0
  let pattern=0,quarter=-Infinity,nine=-Infinity,ten=-Infinity
  return f=>{
    // Large projectiles and tiny satellites rule out the automatic
    // stream. They otherwise mimic it as they expand while fading.
    if(strict&&!blocked&&f.entities.some(o=>!o.self&&o.color===15&&o.sides===1&&
        (o.radius===18||o.radius===24||o.radius===8)))blocked=true
    if(pattern)return blocked&&pattern===2?0:pattern
    const body=f.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
    if(!body)return 0
    const row=[]
    for(const o of f.entities){
      if(o.self||o.color!==15||o.sides!==1)continue
      const x=o.x-body.x,y=o.y-body.y,r=Math.hypot(x,y)
      if(o.radius===9&&r>=35&&r<=90)nine=f.tick
      if(o.radius===10&&r>=22&&r<=54)ten=f.tick
      if(o.radius===14&&r>=46&&r<=112)row.push({x,y,r})
    }
    if(!blocked&&f.tick-nine<=8&&f.tick-ten<=8)return pattern=2
    for(const a of row)for(const b of row){
      if(Math.abs(a.r-b.r)>16||Math.abs(a.x*b.x+a.y*b.y)>(strict?.16:.24)*a.r*b.r)continue
      const dt=f.tick-quarter
      if(dt>=3&&dt<=6){
        if(!strict||++bursts>=2)return pattern=1
        quarter=f.tick
      }
      if(dt>6){quarter=f.tick;bursts=0}
    }
    return 0
  }
}
// Match the pilot's smoothed body estimate without tracking every particle.
function observe(){
  let last,body
  return f=>{
    const t=f.tick,x=f.gridX,y=f.gridY,dt=last?t-last.t:1
    const u=last?(x-last.x)/dt:0,v=last?(y-last.y)/dt:0
    last={t,x,y}
    for(const q of f.entities){
      if(q.self||q.color!==15||q.sides!==1||q.radius!==34)continue
      const b={x:x+q.x,y:y+q.y,u:0,v:0,t,count:1}
      if(body&&t-body.t<=10){
        const h=t-body.t,g=body.count>1?1-.57**h:1
        b.u=g*(b.x-body.x)/h+(1-g)*body.u
        b.v=g*(b.y-body.y)/h+(1-g)*body.v
        b.count=body.count+1
      }
      body=b
    }
    return {t,x,y,u,v,body}
  }
}
export function createSpoke(p,side,base){
  const gate=detect(p.strict),track=observe(),edge=side*z/2
  const dodge=p.stream?.risk&&lanes()
  const lag=(p.stream?.lead!=null||p.radial?.lead!=null)&&lagFilter()
  let tick,out,active=0,first,gap,irregular=false,seen=0,fast=0
  const act=f=>{
    if(!f?.alive)return base(f)
    if(tick===f.tick)return out
    if(tick!==undefined){
      const dt=f.tick-tick
      gap??=dt
      if(dt!==gap||dt>2)irregular=true
    }
    tick=f.tick
    const t=tick-(first??=tick)
    const a=base(f),id=gate(f),s=track(f),l=lag&&lag.observe(f)
    const q=id===1?p.radial:id===2?p.stream:null
    // Estimate mobility from the smoothed, visible body track. Repeated
    // evidence protects against a one-frame displacement after occlusion.
    if(p.speed&&s.body?.t===s.t&&s.body.count>1){
      seen++
      if(Math.hypot(s.body.u,s.body.v)>p.speed)fast++
    }
    const mobile=p.speed&&id===2&&(seen<p.frames||fast>=p.hits)&&t<p.release
    const wait=q?.wait&&t<q.wait
    const keep=q?.adapt&&!irregular&&f.healthFraction>q.threshold&&t<(q.until??Infinity)
    if(!q||wait||mobile||keep||!s.body||!a.fire||s.t-s.body.t>q.stale)
      return out=lag?lag.remember(l,a):a
    active++
    const b=s.body,age=s.t-b.t
    const rx=b.x+b.u*Math.min(age,10)-s.x,ry=b.y+b.v*Math.min(age,10)-s.y
    const d=Math.max(1,Math.hypot(rx,ry)),nx=rx/d,ny=ry/d
    const raw={...a}
    if(q.drive){
      const press=q.drive*clamp((d-q.gap)/100)
      const lateral=nx*b.v-ny*b.u
      const drift=nx*s.v-ny*s.u
      const turn=(Math.floor(s.t/(q.period??33))%2?1:-1)*q.turn+(q.coast??0)*drift+(q.track??0)*lateral
      const x=nx*press-ny*turn+b.u*q.cut+a.dx*q.trust-(s.x/edge)**5
      const y=ny*press+nx*turn+b.v*q.cut+a.dy*q.trust-(s.y/edge)**5
      if(dodge&&id===2)return out=dodge(f,q,{x,y},a,edge)
      raw.dx=Math.abs(x)>.414*Math.abs(y)?Math.sign(x):0
      raw.dy=Math.abs(y)>.414*Math.abs(x)?Math.sign(y):0
    }
    if(q.lead!=null){
      const fixed=l.c.half?(l.c.offset===2?2.5:4.5):l.c.jitter?l.mean:2
      const slot=slots(l,{fixed,width:l.c.jitter?1.55:.78,center:1.24})[0]
      if(slot){
        const {g,h}=slot,t=h+q.lead*Math.max(0,(d-113)/18)
        const x=clamp(s.x+rx+t*b.u,edge)-s.x-(h-1)*s.u
        const y=clamp(s.y+ry+t*b.v,edge)-s.y-(h-1)*s.v
        const angle=Math.atan2(y,x)+(Math.floor(s.t/8)%2?1:-1)*g*Math.PI/12
        raw.aimX=.55*Math.cos(angle);raw.aimY=.55*960/540*Math.sin(angle)
      }
    }
    return out=lag?lag.remember(l,raw):raw
  }
  if(base.sample)act.sample=()=>base.sample()
  act.usage=()=>active
  return act
}
