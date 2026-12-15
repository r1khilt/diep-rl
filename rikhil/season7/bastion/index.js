import {fanClock} from '../striker/index.js'
import {shot} from '../phase/lock.js'
import {z,build as legal} from '../builds.js'
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const rad=Math.PI/12
const dirs=Array.from({length:8},(_,i)=>{
  const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0
  const h=Math.hypot(dx,dy)
  return {dx,dy,x:dx/h,y:dy/h}
})
const releases=[0,3,6,8,11,14]
export const defaults={lead:.68,extra:1.2,drift:.8,stack:1,focus:0,cone:36,
  drive:0,cut:1,shove:0,smooth:.49,start:0,end:1e6,stale:8,brake:.35}
// Inputs issued between releases remain in effect. A regularly sampled
// two-tick channel can have zero or two extra ticks of delay. Identify
// that distinction by the first visible central shot or subsequent pairs.
export function clock(){
  let previous,step=0,broken=false,offset=2
  const votes=Array(16).fill(0)
  return (t,row)=>{
    if(previous!==undefined){
      const dt=t-previous
      if(step&&step!==dt||dt>2)broken=true
      step=dt
    }
    previous=t
    const q=shot(row)
    if(q){
      const i=(t+16-releases[q.group])%16
      votes[i]+=q.group===0?4:1
      if(votes[i]>votes[offset])offset=i
    }
    const delay=offset>=2&&offset<=8?offset:2
    const phase=(t+delay-offset+16)%16
    let group=0,skip=16
    for(const [i,r] of releases.entries()){
      const distance=(r-phase+16)%16
      if(distance<skip){skip=distance;group=i}
    }
    return {group,skip,step:step||1,delay,offset,broken,active:skip<(step||1),aligned:votes[offset]>0}
  }
}
function associate(now,old,h,k){
  for(const q of now){
    let best=(h*20)**2,match
    for(const b of old){
      if(b.used)continue
      const cost=(b.x+b.u*h-q.x)**2+(b.y+b.v*h-q.y)**2
      if(cost<best){match=b;best=cost}
    }
    if(match){
      match.used=true
      q.u=match.u*(1-k)+(q.x-match.x)/h*k
      q.v=match.v*(1-k)+(q.y-match.y)/h*k
      q.known=true
    }
  }
}
export function watch(smooth=.49,legacy=false){
  const oldClock=legacy&&fanClock()
  let first,last,target,round=false,unit=false,old=[]
  const timer=clock()
  return f=>{
    const x=f.gridX,y=f.gridY,t=f.tick-(first??=f.tick),h=last?t-last.t:1
    const u=last?(x-last.x)/h:0,v=last?(y-last.y)/h:0
    last={x,y,t}
    const row=[],units=[],pellets=[]
    let body
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.sides===1&&o.x*o.x+o.y*o.y<76**2)row.push(o)
      if(o.color!==15)continue
      if(o.sides===1&&o.radius===34)round=true
      const q={x:x+o.x,y:y+o.y,u:0,v:0,t}
      if(o.sides===4&&o.radius===31)body=q
      if(o.sides===1&&o.radius===17){units.push(q);unit=true}
      if(o.sides===1&&o.radius===9)pellets.push(q)
    }
    const sync=timer(t,row)
    // Diagnostic arm swaps only the selected barrel group. Leave every
    // activation, delay estimate and target choice rule untouched.
    if(oldClock)sync.group=oldClock(t,h,row.some(o=>o.radius===14),row.filter(o=>o.radius===10).length).group
    associate(units,old,h,.8);old=units
    if(body){
      const dt=target?t-target.t:100
      if(dt<8){
        const w=1-(1-smooth)**dt
        body.u=target.u+( (body.x-target.x)/dt-target.u)*w
        body.v=target.v+( (body.y-target.y)/dt-target.v)*w
        body.ax=(body.u-target.u)/dt
        body.ay=(body.v-target.v)/dt
      }
      target=body
    }
    if(!target||!unit||round)return
    const age=t-target.t,a=target.x+age*target.u,b=target.y+age*target.v
    const d=Math.max(1,Math.hypot(a-x,b-y)),nx=(a-x)/d,ny=(b-y)/d
    return {x,y,u,v,t,age,a,b,nx,ny,d,vx:target.u,vy:target.v,ax:target.ax??0,ay:target.ay??0,sync,units,pellets}
  }
}
function move(s,p,base,edge){
  if(!p.drive)return base
  const {x,y,vx,vy,d,nx,ny,t}=s
  const lateral=(vx*(-ny)+vy*nx)/7
  const spin=Math.floor(t/32)%2?1:-1
  const aim=(d-75)/90
  const sx=nx*clip(aim)-ny*(p.cut*lateral+spin*p.shove)
  const sy=ny*clip(aim)+nx*(p.cut*lateral+spin*p.shove)
  const dx=sx*p.drive+base.dx-p.brake*(x/edge)**3,dy=sy*p.drive+base.dy-p.brake*(y/edge)**3
  const best=dirs.reduce((a,b)=>a.x*dx+a.y*dy>b.x*dx+b.y*dy?a:b)
  return {...base,dx:best.dx,dy:best.dy}
}
export function aim(s,p,edge){
  const {x,y,u,v,a,b,vx,vy,d,sync,units}=s,g=sync.group
  const muzzle=65-g*4,delay=sync.delay+sync.skip
  const X=x+u*p.drift*(delay-1),Y=y+v*p.drift*(delay-1)
  const flight=h=>Math.max(0,(h-muzzle-115*(1-Math.exp(-h/265)))/(41*z))
  let ax=a-X,ay=b-Y
  for(let i=0;i<3;i++){
    const h=delay+p.extra+p.lead*flight(Math.hypot(ax,ay))
    const acceleration=(p.accel??0)*Math.min(h*h/2,53)
    const glide=p.glide?9*(1-.9**h):0
    const momentum=p.glide?h+(glide-h)*p.glide:h
    ax=clip(a+vx*momentum+(s.ax??0)*acceleration,edge)-X
    ay=clip(b+vy*momentum+(s.ay??0)*acceleration,edge)-Y
  }
  let direction=Math.atan2(ay,ax)
  const wing=g*rad*p.stack
  let spin=Math.floor(s.t/8)%2?1:-1
  let best=-Infinity
  const targets=[{x:ax,y:ay,weight:s.age>8?.4:1,sigma:p.cone}]
  for(const q of units){
    const dx=q.x-X,dy=q.y-Y,r=Math.hypot(dx,dy)
    const h=delay+(p.minLead??.85)*flight(r)
    const dx1=dx+h*q.u,dy1=dy+h*q.v
    // Measure the closest crossing under relative velocity over a short
    // horizon. An opposing minion on a closing course can take priority.
    const ux=q.u-u,uy=q.v-v
    const dt=Math.max(0,Math.min(16,-(dx*ux+dy*uy)/(ux*ux+uy*uy+1)))
    const closest=Math.hypot(dx+ux*dt,dy+uy*dt)
    const crossing=(p.cross??0)*Math.max(0,1-closest/205)
    const magnitude=p.focus*(1+clip((270-r)/180)*(p.priority??.45))+crossing
    targets.push({x:dx1,y:dy1,sigma:24,weight:magnitude})
  }
  for(const [i,target] of targets.entries()){
    if(i&&p.focus<=0)continue
    for(const sign of [spin,-spin]){
      const phi=Math.atan2(target.y,target.x)+sign*wing
      let gain=0
      for(const off of g?[-wing,wing]:[0]){
        const nx=Math.cos(phi+off),ny=Math.sin(phi+off)
        let value=0
        for(const q of targets){
          if(nx*q.x+ny*q.y<30)continue
          const miss=nx*q.y-ny*q.x
          value=Math.max(value,q.weight/(1+(miss/q.sigma)**2))
        }
        gain+=value
      }
      if(!i)gain+=.01
      if(gain>best){best=gain;direction=phi}
    }
  }
  return direction
}
export function createBastion({build,bastion},side,pilot,trace){
  legal(build.tank,build.stats)
  if(build.tank!==42||build.stats[1]!==7||build.stats[4]!==7)throw Error('Expected full-speed Spread Shot')
  const p={...defaults,...bastion},edge=side*z/2,look=watch(p.smooth,p.legacy)
  let last,action
  return f=>{
    if(!f?.alive)return pilot(f)
    if(last===f.tick)return action
    last=f.tick
    const base=pilot(f),s=look(f)
    if(!s||s.t<p.start||s.t>=p.end||!base.fire)return action=base
    if(p.onlyHalf&&s.sync.step!==2||s.sync.broken&&!p.irregular)return action=base
    if(s.age>p.stale){
      if(!p.seek||s.age>p.seek)return action=base
      s.a=clip(s.a-s.vx*Math.max(0,s.age-12),edge)
      s.b=clip(s.b-s.vy*Math.max(0,s.age-12),edge)
      s.vx=0;s.vy=0
      s.d=Math.max(1,Math.hypot(s.a-s.x,s.b-s.y))
      s.nx=(s.a-s.x)/s.d;s.ny=(s.b-s.y)/s.d
    }
    const screen=p.early&&s.t<p.early.until?{...p,...p.early}:p
    const q=move(s,screen,base,edge)
    if(!s.sync.active||p.moveOnly)return action=q
    const angle=aim(s,screen,edge)
    trace?.(s)
    return action={...q,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
  }
}
