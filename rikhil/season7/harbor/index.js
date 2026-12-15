// Defense for elongated Factory chases. Estimate the next firing pair
// from visible friendly rounds. Candidate angles cover a minion, two
// minions, or a minion and the body, keeping the base action as an option.
import {calibrator,groupAt} from '../phase/lock.js'
import {z,accel} from '../builds.js'

const dirs=Array.from({length:8},(_,i)=>{
  const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0
  const n=Math.hypot(dx,dy)
  return [dx,dy,dx/n,dy/n]
})
const drag=Array.from({length:50},(_,t)=>9*(1-.9**t))
export const defaults={focus:.6,lead:.8,save:.12,tilt:.65,min:2,range:250,dodge:0,horizon:18,body:.65,offset:1,drag:0,feint:0,period:17}
const clip=(v,r=1)=>Math.min(r,Math.max(-r,v))

function link(row,old,dt){
  for(const o of row){
    let best=(dt*(o.r===9?40:24))**2,m
    for(const q of old){
      if(q.used||o.r!==q.r)continue
      const cost=(q.x+dt*q.u-o.x)**2+(q.y+dt*q.v-o.y)**2
      if(cost<best){best=cost;m=q}
    }
    if(m){
      m.used=true
      o.u=(o.x-m.x)/dt;o.v=(o.y-m.y)/dt;o.known=true
    }
  }
}

function dodge(p,base,row,x,y,u,v,speed,delay){
  const risk=new Float64Array(8)
  for(const o of row){
    if(!o.known||o.r!==9)continue
    const a=o.x-x,b=o.y-y,d=Math.hypot(a,b)
    if(d>490||a*o.u+b*o.v>=0)continue
    const factor=Math.min(1,15/Math.max(1,Math.hypot(o.u,o.v)))
    const worst=new Float64Array(8)
    for(let t=2;t<=p.horizon;t+=2){
      const m=Math.max(0,t-delay),travel=speed*(m-drag[m]),flight=drag[t]+factor*(t-drag[t])
      const ax=a+flight*o.u-drag[t]*u,ay=b+flight*o.v-drag[t]*v
      if(ax*ax+ay*ay>(travel+80)**2)continue
      for(let i=0;i<8;i++){
        const q=dirs[i],gap=((ax-q[2]*travel)**2+(ay-q[3]*travel)**2)/2350
        if(gap<2)worst[i]=Math.max(worst[i],(2-gap)/(gap+1))
      }
    }
    for(let i=0;i<8;i++)risk[i]+=worst[i]
  }
  let gain=0,choice=base
  const n=Math.hypot(base.dx,base.dy)||1
  const original=dirs.findIndex(q=>q[0]===base.dx&&q[1]===base.dy)
  if(original<0)return base
  for(let i=0;i<8;i++){
    const q=dirs[i]
    const improve=p.dodge*(risk[original]-risk[i])+(base.dx*q[2]+base.dy*q[3])/n-1
    if(improve>gain+.0001){gain=improve;choice={...base,dx:q[0],dy:q[1]}}
  }
  return choice
}

function cover(p,base,units,body,x,y,u,v,group,delay){
  const angle=Math.atan2(base.aimY*540,base.aimX*960),wing=group*Math.PI/12
  const targets=[],choices=[angle]
  for(const o of [...units,body]){
    const square=o===body
    const a=o.x-x,b=o.y-y
    let d=Math.hypot(a,b),ax,ay
    for(let k=0;k<2;k++){
      const flight=p.drag?Math.max(0,(d-65+4*group-115*(1-Math.exp(-d/275)))/18.1):Math.max(0,d-148)/18.1
      const t=delay+p.offset+(square?p.body:p.lead)*flight
      ax=a+t*o.u-u*(delay-1)
      ay=b+t*o.v-v*(delay-1)
      d=Math.max(1,Math.hypot(ax,ay))
    }
    const direction=Math.atan2(ay,ax)
    const weight=square?1:p.focus*(1+p.tilt*clip((350-d)/160))
    targets.push({ax,ay,d,weight,width:square?42:27})
    for(const sign of wing?[-1,1]:[1])choices.push(direction+sign*wing)
  }
  let best=-Infinity,chosen
  for(const phi of choices){
    let score=phi===angle?p.save:0
    for(const offset of wing?[-wing,wing]:[0]){
      const nx=Math.cos(phi+offset),ny=Math.sin(phi+offset)
      let value=0
      for(const q of targets){
        const fwd=nx*q.ax+ny*q.ay
        if(fwd<34)continue
        const e=(nx*q.ay-ny*q.ax)/q.width
        value=Math.max(value,q.weight/(1+e*e))
      }
      score+=value
    }
    if(score>best){best=score;chosen=phi}
  }
  if(angle===chosen)return base
  return {...base,aimX:.55*Math.cos(chosen),aimY:.55*960/540*Math.sin(chosen)}
}

export function createHarbor({build,harbor},side,pilot){
  if(build.tank!==42||build.stats[1]!==7)throw Error('Harbor requires full reload Spread Shot')
  const p={...defaults,...harbor},clock=calibrator(),speed=10*accel(build.stats[0])
  let first,prev,prior=[],action,onTime=false,continuous=true
  return f=>{
    if(!f?.alive)return pilot(f)
    if(f.tick===prev?.tick)return action
    const base=pilot(f)
    const {tick,gridX:x,gridY:y}=f
    first??=tick
    const t=tick-first,dt=prev?tick-prev.tick:1
    const u=prev?(x-prev.x)/dt:0,v=prev?(y-prev.y)/dt:0
    prev={tick,x,y}
    const shots=[],row=[],units=[]
    let body
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.sides===1&&o.x*o.x+o.y*o.y<73**2)shots.push(o)
      if(o.color!==15)continue
      const box=o.sides===4&&o.radius===31
      if(!box&&!(o.sides===1&&(o.radius===17||o.radius===9)))continue
      const q={x:x+o.x,y:y+o.y,r:o.radius,u:0,v:0,known:false}
      if(box)body=q
      else if(o.radius===17)units.push(q)
      row.push(q)
    }
    link(row,prior,dt);prior=row
    const phase=clock.observe(t,shots)
    action=base
    // With irregular gaps, a guessed barrel group can displace a
    // better baseline command. The clock detects this from frame ticks.
    if(p.onTimeOnly){
      if(dt!==1)continuous=false
      if(t===2&&shots.some(o=>o.radius===14))onTime=true
      if(!continuous||!onTime)return clock.remember(t,action)
    }
    if(p.regularOnly&&phase.jitter)return clock.remember(t,action)
    if(base.fire&&body&&units.length>=p.min&&Math.hypot(body.x-x,body.y-y)>=p.range){
      const group=groupAt(phase,t,{center:1}),delay=Math.round(phase.delay)
      if(p.focus)action=cover(p,base,units,body,x,y,u,v,group,delay)
      if(p.feint){
        const a=body.x-x,b=body.y-y,d=Math.hypot(a,b)
        const spin=Math.floor(t/p.period)%2?1:-1
        const tx=(a-spin*p.feint*b)/d+.08*body.u
        const ty=(b+spin*p.feint*a)/d+.08*body.v
        const q=dirs.reduce((a,b)=>a[2]*tx+a[3]*ty>b[2]*tx+b[3]*ty?a:b)
        action={...action,dx:q[0],dy:q[1]}
      }
      if(p.dodge)action=dodge(p,action,row,x,y,u,v,speed,delay)
    }
    return clock.remember(t,action)
  }
}
