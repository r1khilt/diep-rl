import {z,accel} from '../builds.js'
import {observe} from '../vtrace/index.js'
import {recognize} from '../pulse/index.js'
import {defaults as ripple,corridor} from '../ripple/index.js'
import {forecast} from '../ripple/lanes.js'
import {timing} from './clock.js'
import {tracks} from './track.js'
import {residual} from '../gyre/policy.js'

export const defaults={...ripple,aim:0,lead:.35,stack:1.08,extra:0,own:1,fresh:true,queue:1}
const clamp=(v,r=1)=>Math.max(-r,Math.min(r,v))
const dirs=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,m=Math.hypot(dx,dy)||1
  return {dx,dy,x:dx/m,y:dy/m}
})
function steer(a,s,clock,p,edge){
  if(!p.aim||!clock.active||!a.fire)return a
  const {rx,ry,d,vx,vy,ux,uy,t,x,y}=s
  const {delay,group}=clock
  const wing=Math.floor(t/8)%2?1:-1
  const flight=Math.max(0,(d-66+4*group-115*(1-Math.exp(-d/275)))/(41*z))
  const lead=delay+p.extra+p.lead*flight
  const ax=clamp(x+rx+vx*lead,edge)-x-ux*p.own*(delay-1)
  const ay=clamp(y+ry+vy*lead,edge)-y-uy*p.own*(delay-1)
  const angle=Math.atan2(ay,ax)+wing*group*Math.PI/12*p.stack
  return {...a,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
}
export function createSwell({build,swell,ripple:parent},side,pilot,continuous=false){
  if(build.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0')throw Error('Expected Helm build')
  const common={...defaults,...parent,aim:0,...swell}
  const stable={...common,...swell.stable},jitter={...common,...swell.jitter}
  const edge=side*z/2,speed=10*accel(build.stats[0]),watch=observe(edge),confirm=recognize(),timer=timing()
  let first,last,action,health=1,damage=-Infinity,open=-Infinity,old=[],previous,report,regular=true
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(f.tick===last)return action
    if(continuous&&last!==undefined&&f.tick!==last+1)regular=false
    last=f.tick
    const base=pilot(f),t=f.tick-(first??=f.tick),s=watch(f,t,base),seen=confirm(f,t)
    // Under full-rate testing, only the stable movement law is reused.
    // No skipped command enters the queue and aim stays with the pilot.
    const when=continuous?(regular?{kind:'stable',delay:2,active:false}:null):timer.observe(f,t)
    const finish=q=>action=timer.remember(t,q)
    if(f.healthFraction<health)damage=t
    health=f.healthFraction
    if(!s||!seen||!when)return finish(base)
    let p=when.kind==='stable'?stable:jitter
    if(p.skip||t<p.warm)return finish(base)
    const a=steer(base,s,when,p,edge)
    const dt=t-previous
    old=tracks(f,old,dt,s,p)
    previous=t
    if(p.collect)report={kind:when.kind,delay:when.delay,matched:old.filter(q=>q.paired).length,group:when.group}
    if(!p.move)return finish(a)
    const field=forecast(old,p.rate)
    const {x,y,nx,ny,vx,vy,d,ux,uy}=s
    // The last command remains in the queue. Estimate how much it will
    // change lateral velocity before a new command can take effect.
    const k=p.queue*(1-.9**Math.max(0,when.delay-2)),m=Math.hypot(action.dx,action.dy)||1
    const state={...s,ux:ux+k*(speed*action.dx/m-ux),uy:uy+k*(speed*action.dy/m-uy)}
    const {risk,pressure,threat,next}=corridor(state,field,p,speed)
    if(p.gyre){
      const v=residual(p.gyre,s,threat,pressure,f.healthFraction,edge)
      p={...p,gap:p.gap+v.gap,danger:p.danger*v.avoid,hold:p.hold+v.trust,lateral:v.lateral}
    }
    if(next>7&&pressure-threat>p.need&&health>.5&&t-damage>36)open=t
    const burst=t-open<p.linger&&next>4&&t-damage>10?p.burst:0
    const spin=Math.floor(t/p.turn)%2?1:-1
    const forward=burst+p.drive*clamp((d-p.gap)/135)-(t-damage<20 ? .5 : 0)-p.guard*clamp(threat-pressure)
    const slide=p.orbit*spin+.4*clamp((ny*x-nx*y)/400)+(p.lateral??0)
    const mx=nx*forward-ny*slide+p.follow*vx+p.hold*a.dx-.45*(x/edge)**3
    const my=ny*forward+nx*slide+p.follow*vy+p.hold*a.dy-.45*(y/edge)**3
    let best=-Infinity,pick
    for(let i=0;i<9;i++){
      const dir=dirs[i],score=dir.x*mx+dir.y*my-risk[i]*p.danger
      if(score>best){best=score;pick=dir}
    }
    return finish({...a,dx:pick.dx,dy:pick.dy})
  }
  if(swell.collect)act.pull=()=>{const q=report;report=undefined;return q}
  return act
}
