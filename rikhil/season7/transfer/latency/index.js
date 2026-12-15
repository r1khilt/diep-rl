import {z} from '../../builds.js'
import {clock,nextGroup} from './clock.js'

export const defaults={lead:.62,extra:1,phase:0,stack:1,self:1,orbit:0,turn:38,mix:0}
const clamp=(v,r)=>Math.min(r,Math.max(-r,v))
export function latency(build,side,settings,base){
  const edge=side*z/2,bullet=z*(20+3*build.stats[4])
  const p={...defaults,...settings},rock={...p,...p.rock}
  const timing=clock()
  let first,prev,target,action,vx=0,vy=0,square=false,large=-Infinity,small=-Infinity
  return f=>{
    if(!f?.alive)return base(f)
    if(prev?.tick===f.tick)return action
    first??=f.tick
    const {tick,gridX:x,gridY:y}=f,t=tick-first
    const dt=prev?tick-prev.tick:1
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    prev={x,y,tick}
    let body
    const row=[],minions=[]
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.sides===1&&o.x**2+o.y**2<73**2)row.push(o)
      if(o.color!==15)continue
      if(o.sides===4&&o.radius===31){body=o;square=true}
      if(o.sides===1&&o.radius===34)body=o
      if(o.sides===1&&o.radius===17){small=t;minions.push(o)}
      if(o.sides===1&&o.radius===18)large=t
    }
    if(body){
      const a=x+body.x,b=y+body.y,h=target?t-target.t:Infinity
      if(h<=7){
        const w=1-.5**h
        vx+=w*((a-target.a)/h-vx);vy+=w*((b-target.b)/h-vy)
      }else vx=vy=0
      target={a,b,t}
    }
    const s=timing.observe(t,x,y,row)
    action=base(f)
    const factory=square&&t-small<140
    if(!s||!body||(!factory&&t-large>=120)||!action.fire)return timing.remember(t,x,y,action)
    const q=factory?p:rock
    const delay=q.delay??s.delay
    const group=nextGroup(t,s.offset,delay+q.phase)
    const d=Math.max(1,Math.hypot(body.x,body.y))
    const flight=Math.max(0,(d-65+4*group-115*(1-Math.exp(-d/275)))/bullet)
    const lead=q.lead*flight+q.extra+delay
    const ax=clamp(x+body.x+vx*lead,edge)-x-ux*(delay-1)*q.self
    const ay=clamp(y+body.y+vy*lead,edge)-y-uy*(delay-1)*q.self
    const spread=group*Math.PI/12,main=Math.atan2(ay,ax)
    let wing=Math.floor(t/8)%2?1:-1,gain=0
    const sin=Math.sin(main),cos=Math.cos(main)
    if(spread)for(const m of minions){
      const forward=m.x*cos+m.y*sin,across=m.y*cos-m.x*sin
      const value=(Math.cos(2*spread)*forward+Math.sin(2*spread)*Math.abs(across))/Math.max(1,Math.hypot(m.x,m.y))
      if(value>gain){wing=Math.sign(across)||wing;gain=value}
    }
    const angle=main+wing*spread*q.stack
    action={...action,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
    if(q.orbit||q.mix){
      const spin=Math.floor((t+delay)/q.turn)%2?1:-1
      const mx=action.dx*(1-q.mix)+(ax*q.mix-spin*q.orbit*ay)/d
      const my=action.dy*(1-q.mix)+(ay*q.mix+spin*q.orbit*ax)/d
      const r=Math.max(.01,Math.hypot(mx,my))
      action.dx=Math.round(mx/r)
      action.dy=Math.round(my/r)
    }
    return timing.remember(t,x,y,action)
  }
}
