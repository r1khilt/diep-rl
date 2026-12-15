import {createWild} from '../wild/index.js'
import {escapePlanner} from '../escape.js'
import {route} from './route.js'
import {spiral} from './spiral.js'
import {accel,z} from '../builds.js'

export const defaults={
  mix:1.2,pace:6,ahead:4,round:7,lead:0,guard:0,orbit:0,
  tangential:0,far:560,blind:85,turn:95,commit:0,wall:0,
  future:.45,centerWeight:2,reverse:false,pattern:false,wait:0,sector:0
}
const clamp=(v,k=1)=>Math.max(-k,Math.min(k,v))
export function createTyphoon(weights,side){
  const {typhoon,build}=weights
  if(build.tank!==54)throw Error('Typhoon requires Skimmer')
  const base=createWild(weights,side),p={...defaults,...typhoon},box={...p,...typhoon.box}
  if(p.wide)p.wide={...defaults,...p.wide}
  if(p.jitter)p.jitter={...defaults,...p.jitter}
  const edge=z*side/2,planner=escapePlanner(edge,accel(build.stats[0]))
  const speed=z*(20+3*build.stats[4])*.5
  const move=route(edge,10*accel(build.stats[0]))
  const solve=spiral(build.stats[4]),period=Math.ceil(60*.914**build.stats[1])
  let ready=0
  let first,prev,action,irregular=false,factory=false,body,vx=0,vy=0,way=0
  return f=>{
    if(!f?.alive)return {}
    const {tick}=f
    if(prev?.tick===tick)return action
    first??=tick
    const t=tick-first,dt=prev?tick-prev.tick:1
    if(dt!==1)irregular=true
    const ordinary=base(f)
    const x=f.gridX/.9,y=f.gridY/.9
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    prev={x,y,tick}
    let seen=false,nearest=Infinity,drone
    for(const q of f.entities){
      if(q.self)continue
      if(q.color===2&&q.radius===22&&q.x**2+q.y**2<64**2)ready=t+period-2
      if(q.color!==15)continue
      if(q.sides===1&&q.radius===16){
        const distance=Math.hypot(q.x,q.y)/.9
        if(distance<nearest){nearest=distance;drone=q}
      }
      if(q.sides===4&&q.radius===28)factory=true
      else if(q.sides!==1||q.radius!==31)continue
      const a=x+q.x/.9,b=y+q.y/.9,h=body?t-body.t:100
      if(h<6){
        vx+=(1-.52**h)*((a-body.x)/h-vx)
        vy+=(1-.52**h)*((b-body.y)/h-vy)
      }else vx=vy=0
      body={x:a,y:b,t}
      seen=true
    }
    if((irregular||t<15||p.onlyBox)&&!factory)return action=ordinary
    const cfg=factory?(irregular&&p.jitter?p.jitter:side>=3500&&p.wide?p.wide:box):p
    if(!body||t-body.t>cfg.blind)return action=ordinary
    const age=t-body.t
    const a=clamp(body.x+vx*Math.min(age,14),edge),b=clamp(body.y+vy*Math.min(age,14),edge)
    const rx=a-x,ry=b-y,d=Math.max(1,Math.hypot(rx,ry)),nx=rx/d,ny=ry/d
    way||=Math.sign(ny*x-nx*y)||1
    const plan=cfg.mix?planner(t,cfg,x,y,ux,uy,a,b,vx,vy):[0,0]
    const spin=cfg.orbit?way:(Math.floor(t/cfg.turn)%2?1:-1)
    const forward=cfg.commit*clamp((d-cfg.far)/130)
    const mx=ordinary.dx+cfg.mix*plan[0]-ny*spin*cfg.tangential+nx*forward-cfg.wall*(x/edge)**3
    const my=ordinary.dy+cfg.mix*plan[1]+nx*spin*cfg.tangential+ny*forward-cfg.wall*(y/edge)**3
    const angle=Math.atan2(my,mx)
    action={...ordinary,dx:Math.round(Math.cos(angle)),dy:Math.round(Math.sin(angle))}
    if(cfg.route)Object.assign(action,move(f,cfg.route,{x,y,ux,uy,a,b,vx,vy,t},ordinary))
    if(cfg.rim){
      const ahead=cfg.bend??11
      const dx=x+ux*ahead,dy=y+uy*ahead
      const r=Math.max(1,Math.hypot(dx,dy))
      const radial=clamp((cfg.rim*edge-r)/130)
      const mix=cfg.mixWild??.2
      const mx=(dx*radial-dy*way)/r+ordinary.dx*mix
      const my=(dy*radial+dx*way)/r+ordinary.dy*mix
      const moveDir=Math.atan2(my,mx)
      action.dx=Math.round(Math.cos(moveDir))
      action.dy=Math.round(Math.sin(moveDir))
    }
    if(cfg.lead){
      const lead=seen?2+clamp(cfg.lead*Math.max(0,(d-175)/speed),28):0
      const aim=Math.atan2(ry+vy*lead-uy,rx+vx*lead-ux)
      action.aimX=.55*Math.cos(aim);action.aimY=.55*960/540*Math.sin(aim)
    }
    if(factory&&drone&&nearest<cfg.block){
      const aim=Math.atan2(drone.y,drone.x)
      action.aimX=.55*Math.cos(aim)
      action.aimY=.55*960/540*Math.sin(aim)
      if(cfg.push){
        const u=action.dx-cfg.push*Math.cos(aim)
        const v=action.dy-cfg.push*Math.sin(aim)
        const angle=Math.atan2(v,u)
        action.dx=Math.round(Math.cos(angle))
        action.dy=Math.round(Math.sin(angle))
      }
      return action
    }
    if(cfg.wait&&t>=ready&&t-ready<cfg.wait&&d>cfg.guard)action.fire=false
    if(cfg.pattern&&t>=ready-2&&action.fire){
      const best=solve({x,y,tx:a,ty:b,vx,vy,ux,uy,edge},cfg)
      const angle=best.angle+cfg.sector*spin
      action.aimX=.55*Math.cos(angle)
      action.aimY=.55*960/540*Math.sin(angle)
      action.alternate=best.alternate
    }
    return action
  }
}
