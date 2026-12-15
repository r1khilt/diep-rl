import {latency} from './latency/index.js'
// A visible-only override for two projectile patterns. Preserve the base
// action everywhere else, including while observing an unconfirmed track.
import {search} from './search.js'
import {fanClock} from '../striker/index.js'
import {accel,z} from '../builds.js'

const dirs=Array.from({length:8},(_,i)=>{
  const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0
  const h=Math.hypot(dx,dy)
  return [dx,dy,dx/h,dy/h]
})
const clamp=(x,r=1)=>Math.max(-r,Math.min(r,x))
const coast=Array.from({length:51},(_,i)=>9*(1-.9**i))
export const defaults={
  gap:120,orbit:0,chase:.6,lead:.75,extra:2,stack:1,wing:0,center:.1,
  danger:6,horizon:26,margin:16,pace:17,delay:2,maintain:.8
}

function evade(p,tracks,old,dt,x,y,ux,uy,speed,base){
  const risk=new Float64Array(8)
  let incoming=false
  for(const q of tracks){
    let cost=(dt*31)**2,match
    for(const r of old){
      if(r.used)continue
      const d=(r.x+r.u*dt-q.x)**2+(r.y+r.v*dt-q.y)**2
      if(d<cost){cost=d;match=r}
    }
    if(!match)continue
    match.used=true
    q.u=(q.x-match.x)/dt;q.v=(q.y-match.y)/dt
    const h=Math.hypot(q.u,q.v),rx=q.x-x,ry=q.y-y
    if(h<4||rx*q.u+ry*q.v>=0||rx*rx+ry*ry>720**2)continue
    const safe=(52+p.margin)**2,cruise=p.pace/h
    const path=new Float64Array(8)
    for(let j=2;j<=p.horizon;j+=2){
      const k=coast[j],m=Math.max(0,j-p.delay)
      const flight=k+(j-k)*cruise,travel=speed*(m-coast[m])
      const ax=rx+q.u*flight-ux*k,ay=ry+q.v*flight-uy*k
      if(ax*ax+ay*ay>(travel+115)**2)continue
      for(let i=0;i<8;i++){
        const d=dirs[i],r=((ax-d[2]*travel)**2+(ay-d[3]*travel)**2)/safe
        if(r<1.8)path[i]=Math.max(path[i],(1-j/50)*(1.8-r)/(.3+r))
      }
    }
    for(let i=0;i<8;i++){
      risk[i]+=path[i]
      if(path[i]>.04)incoming=true
    }
  }
  if(!incoming)return base
  let best=-Infinity,move
  for(let i=0;i<8;i++){
    const d=dirs[i]
    const score=p.maintain*(d[2]*base.dx+d[3]*base.dy)-p.danger*risk[i]
    if(score>best){best=score;move=d}
  }
  return {...base,dx:move[0],dy:move[1]}
}

export function createTransfer({transfer,build},side,pilot){
  if(build.tank!==42||build.stats[1]!==7)throw Error('Transfer requires full reload Spread Shot')
  if(transfer.latency){
    const {latency:settings,...base}=transfer
    return latency(build,side,settings,createTransfer({build,transfer:base},side,pilot))
  }
  const p={...defaults,...transfer},clock=fanClock()
  const edge=z*side/2,speed=10*accel(build.stats[0]),bullet=z*(20+3*build.stats[4])
  const recover=p.after&&search(edge,p.after)
  let last,first,body,vx=0,vy=0,old=[],action,seen=-Infinity,hint
  return f=>{
    if(!f?.alive)return pilot(f)
    const {tick,gridX:x,gridY:y}=f
    if(tick===last?.tick)return action
    const base=pilot(f)
    first??=tick
    const t=tick-first,dt=last?tick-last.tick:1
    const ux=last?(x-last.x)/dt:0,uy=last?(y-last.y)/dt:0
    last={x,y,tick}
    let center=false,wings=0,rival,sx=0,sy=0,n=0
    const tracks=[]
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.x*o.x+o.y*o.y<76**2){
        if(o.radius===14)center=true
        if(o.radius===10)wings++
      }
      if(o.color!==15)continue
      if(o.sides===1&&o.radius===34)rival={x:x+o.x,y:y+o.y,t}
      if(o.sides===1&&o.radius===18)tracks.push({x:x+o.x,y:y+o.y,u:0,v:0})
      if(o.sides===3&&o.radius===7){n++;sx+=o.x;sy+=o.y}
    }
    const {group}=clock(t,dt,center,wings)
    const roam=recover&&recover(f,t,dt,x,y,group)
    if(rival){
      const h=body?t-body.t:Infinity
      if(h<=6){
        const w=1-.5**h
        vx+=w*((rival.x-body.x)/h-vx);vy+=w*((rival.y-body.y)/h-vy)
      }else vx=vy=0
      body=rival
    }
    if(n>=2){
      if(t-seen>70)hint={x:x+sx/n,y:y+sy/n}
      seen=t
    }
    if(t-seen<90&&p.small!==false){
      // A cloud of fragile triangles is replenished faster than isolated
      // targets. Keep a barrel on the source instead of chasing stragglers.
      const target=body&&t-body.t<90?body:hint
      const age=target===body?t-body.t:90
      const a=target.x-x,b=target.y-y,d=Math.max(1,Math.hypot(a,b))
      const nx=a/d,ny=b/d,drive=age?1.5:clamp((d-p.gap)/95)
      const side=p.orbit*(Math.floor(t/47)%2?1:-1)
      const mx=nx*drive-ny*side+p.chase*vx/9-p.center*(x/edge)**3
      const my=ny*drive+nx*side+p.chase*vy/9-p.center*(y/edge)**3
      let best=-Infinity,move
      for(const dir of dirs){
        const score=mx*dir[2]+my*dir[3]
        if(score>best){best=score;move=dir}
      }
      const lead=age>=40?0:clamp(age+p.extra+p.lead*Math.max(0,(d-140)/bullet),38)
      const ax=clamp(x+a+vx*lead,edge)-x,ay=clamp(y+b+vy*lead,edge)-y
      const wing=p.wing||((nx*sy-ny*sx)>0?1:-1)
      const angle=Math.atan2(ay,ax)+wing*group*Math.PI/12*p.stack
      action={dx:move[0],dy:move[1],aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle),fire:true}
    }else action=tracks.length&&p.danger?evade(p,tracks,old,dt,x,y,ux,uy,speed,roam||base):roam||base
    old=tracks
    return action
  }
}
