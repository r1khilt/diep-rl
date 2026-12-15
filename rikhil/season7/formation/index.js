import {race} from './race.js'
import {createCitadel} from '../citadel/index.js'
import {accel,build,types,z} from '../builds.js'
import {silhouette} from '../guidance.js'
import {move} from './steer.js'
import {cursor} from './cursor.js'

export const defaults={
  gap:820,drive:3,orbit:1.35,swap:63,avoid:7,horizon:26,margin:12,center:.4,vision:1.2,
  pressure:.05,extra:2,smooth:.57,lead:.8,turn:65,
  trust:1,range:790,stay:1.3,tangent:.65,corner:1.5,cover:.8,look:28,forecast:.55,rim:1.2,out:2,
  depth:130,brake:5,guard:.45,release:580,flank:105,delay:2,press:.33,precision:44,
  phase:1,window:2,volley:8
}
export const formation=(stats=[1,7,7,7,7,2,2,0],params={})=>({build:build(52,stats),formation:params})

function tracks(now,old,dt){
  for(const q of now){
    let best=(dt*30)**2,prev
    for(const b of old){
      if(b.used)continue
      const e=(q.x-b.x-b.u*dt)**2+(q.y-b.y-b.v*dt)**2
      if(e<best){best=e;prev=b}
    }
    if(!prev)continue
    prev.used=true
    q.u=(q.x-prev.x)/dt;q.v=(q.y-prev.y)/dt;q.birth=prev.birth
  }
}
export function createFormation({build,formation},side){
  if(build.tank!==52)throw Error('Formation requires Factory')
  const p={...defaults,...formation}
  // Only primary-click settings are exposed to the underlying controller.
  const {gap,drive,orbit,swap,avoid,horizon,margin,center,vision,pressure,extra,lead,smooth}=p
  const base=createCitadel({build,citadel:{gap,drive,orbit,swap,avoid,horizon,margin,center,vision,
    pressure,extra,lead,smooth,volley:10,guard:0}},side)
  const scale=1/types[52].fieldFactor,edge=side*z/2,speed=10*accel(build.stats[0])
  const run=p.race&&race(edge,p.race)
  const period=Math.ceil(15*.914**build.stats[1])
  let previous,origin,last,vx=0,vy=0,group=[],action,burst=-Infinity,drones=-Infinity
  return f=>{
    if(!f?.alive)return {}
    if(previous?.tick===f.tick)return action
    const ordinary=base(f)
    origin??=f.tick
    const t=f.tick-origin,dt=previous?f.tick-previous.tick:1
    const x=f.gridX*scale,y=f.gridY*scale
    const u=previous?(x-previous.x)/dt:0,v=previous?(y-previous.y)/dt:0
    previous={tick:f.tick,x,y}
    const next=[]
    let body
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.sides===1&&o.radius===16)
        next.push({x:x+o.x*scale,y:y+o.y*scale,u:0,v:0,birth:t})
      if(o.color!==15)continue
      const kind=silhouette(o,scale)
      if(kind==='body'||kind==='box')body=o
      else if(o.sides===3)drones=t
      else if(o.sides===1&&(o.radius===9||o.radius===13))burst=t
    }
    tracks(next,group,dt)
    group=next
    if(body){
      const a=x+body.x*scale,b=y+body.y*scale
      const h=last?t-last.t:Infinity
      if(h<7){
        const w=1-(1-smooth)**h
        vx+=w*((a-last.a)/h-vx);vy+=w*((b-last.b)/h-vy)
      }else vx=vy=0
      last={a,b,t}
    }
    if(!last||t-last.t>10)return action=ordinary
    const q=t-drones<85&&p.swarm?{...p,...p.swarm}:t-burst<70&&p.fan?{...p,...p.fan}:p
    const a=last.a+vx*(t-last.t),b=last.b+vy*(t-last.t)
    const state={x,y,u,v,a,b,vx,vy,speed,edge,group,t,period,scale}
    const movement=run&&t-burst<55?run(x,y,u,v,body,scale,t,ordinary):q.steer===false?ordinary:move(q,state,ordinary)
    const target=!group.length||q.cursor===false?ordinary:cursor(q,state,ordinary)
    action={dx:movement.dx,dy:movement.dy,aimX:target.aimX,aimY:target.aimY,fire:true}
    return action
  }
}
