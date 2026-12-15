import {calibrator,groupAt} from './lock.js'
import {createStriker} from '../striker/index.js'
import {screen} from './screen.js'
import {curve} from './curve.js'
import {press} from './press.js'
import {z} from '../builds.js'

const clamp=(v,edge)=>Math.min(edge,Math.max(-edge,v))
export const defaults={lead:.35,stack:1.04,center:1,spin:0}
export function createPhase({phase,build},side,pilot){
  const p={...defaults,...phase}
  const clock=calibrator(),edge=side*z/2
  const challenge=p.press&&press(p.press,edge)
  const speed=z*(20+3*build.stats[4])
  const learn=p.curve&&curve(p.curve,edge,speed)
  const path=p.path&&createStriker({build,striker:p.path},side)
  const cover=p.screen&&screen(p.screen,edge,build)
  let start,prev,last,vx=0,vy=0,action,fan=-Infinity,large=-Infinity,pair=-Infinity
  return f=>{
    if(!f?.alive)return {}
    if(prev?.tick===f.tick)return action
    const {gridX:x,gridY:y,tick}=f
    start??=tick
    const t=tick-start,dt=prev?tick-prev.tick:1
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    prev={x,y,tick}
    const base=pilot(f)
    let body
    const row=[],small=[]
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.sides===1&&o.x**2+o.y**2<73**2)row.push(o)
      if(o.color!==15)continue
      if(o.sides===1&&o.radius===34)body=o
      else if(o.sides===1&&o.radius===10)small.push(o)
      else if(o.sides===1&&o.radius===14)large=t
    }
    const s=clock.observe(t,row)
    // Verify a pair of simultaneous, diverging wings near the other
    // player as well as a larger center shot. Sprayer also fires two
    // sizes but only one small pellet emerges at any given instant.
    if(body&&small.length>1&&t-pair>30){
      const near=small.filter(o=>(o.x-body.x)**2+(o.y-body.y)**2<72**2)
      for(let i=1;i<near.length;i++)for(let j=0;j<i;j++){
        if((near[i].x-near[j].x)**2+(near[i].y-near[j].y)**2>36**2)pair=t
      }
    }
    if(t-pair<60&&t-large<30)fan=t
    if(body){
      const a=x+body.x,b=y+body.y,h=last?t-last.t:1000
      if(h<=6){
        const m=1-.48**h
        vx+=m*((a-last.a)/h-vx)
        vy+=m*((b-last.b)/h-vy)
      }else vx=vy=0
      last={a,b,t}
    }
    const move=path&&path(f)
    let pilotAim=move&&!s.jitter&&!s.half&&t-fan<=60?{...base,dx:move.dx,dy:move.dy}:base
    if(cover&&!s.jitter&&!s.half&&t-fan<=60&&body)
      pilotAim=cover(pilotAim,{f,t,x,y,vx,vy,ux,uy,body})
    if(learn&&!s.jitter&&!s.half&&t-fan<=60&&body){
      const group=groupAt(s,t,p)
      return action=clock.remember(t,learn(pilotAim,{t,x,y,vx,vy,ux,uy,body,last,group}))
    }
    if(challenge&&!s.jitter&&!s.half&&t-fan<=60&&last){
      const group=groupAt(s,t,p)
      return action=clock.remember(t,challenge(base,{f,t,x,y,vx,vy,body,last,group}))
    }
    if(!body||t-fan>60||s.points<3||p.jitterOnly&&!s.jitter)
      return action=clock.remember(t,pilotAim)
    const group=groupAt(s,t,p)
    const wing=p.spin||(Math.floor(t/8)%2?1:-1)
    const delay=s.delay-1
    const r=Math.hypot(body.x,body.y)
    const flight=Math.max(0,(r-65+4*group-115*(1-Math.exp(-r/275)))/speed)
    const predict=delay+1+p.lead*flight
    const a=clamp(x+body.x+vx*predict,edge)-x-ux*delay
    const b=clamp(y+body.y+vy*predict,edge)-y-uy*delay
    const line=Math.atan2(b,a)+wing*group*Math.PI/12*p.stack
    return action=clock.remember(t,{...base,aimX:.55*Math.cos(line),aimY:.55*960/540*Math.sin(line)})
  }
}
