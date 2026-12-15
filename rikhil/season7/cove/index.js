import {path} from "./path.js"
import {sprint} from './sprint.js'
import {braid} from './braid.js'
import {response} from './response.js'
import {z} from '../builds.js'
const clip=(x,b=1)=>Math.max(-b,Math.min(b,x))
export function createCove(p,side,pilot,level=2){
  if(p.path)return path(p.path,level,side,pilot)
  if(p.sprint)return sprint(p.sprint,pilot)
  if(p.aim){
    const base=p.motion?steer(p.motion,side,pilot):pilot
    const predict=braid(p.aim,level)
    let last,out
    const act=f=>{
      if(!f?.alive)return base(f)
      if(f.tick===last)return out
      last=f.tick
      return out=predict(f,base(f))
    }
    act.usage=()=>predict.usage()+(base===pilot?0:base.usage())
    act.stats=()=>({aim:predict.stats(),motion:base.stats?.()})
    return act
  }
  return steer(p.motion??p,side,pilot)
}
function steer(p,side,pilot){
  const edge=side*z/2
  const adapt=p.adapt?response():null
  let last,out,target,pack=0,offset=0,hp=1,heat=0,locked=false,first,hand=0
  let changed=0,turns=0,until=0,phase='base',allow=0,gap=1
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(last===f.tick)return out
    const t=f.tick,dt=last===undefined?1:t-last
    last=t;first??=t;gap=Math.max(dt,gap)
    const a=out=pilot(f)
    heat=heat*.964**dt+Math.max(0,hp-f.healthFraction)
    hp=f.healthFraction
    let body
    const units=[]
    for(const q of f.entities){
      if(q.self||q.color!==15)continue
      if(q.sides===4&&q.radius===31)body=q
      else if(q.sides===1&&q.radius===17)units.push(q)
    }
    if(!body)return a
    const x=f.gridX+body.x,y=f.gridY+body.y,h=t-target?.t
    const blend=1-.77**h
    const u=h<=10?target.u+blend*((x-target.x)/h-target.u):0
    const v=h<=10?target.v+blend*((y-target.y)/h-target.v):0
    target={x,y,t,u,v}
    if(!locked&&units.length)locked=true
    const d=Math.max(1,Math.hypot(body.x,body.y)),nx=body.x/d,ny=body.y/d
    let mass=0,lateral=0
    for(const q of units){
      const dist=Math.hypot(q.x,q.y)
      const w=clip((500-dist)/225,1)
      if(w<=0)continue
      mass+=w
      lateral+=w*clip((nx*q.y-ny*q.x)/230)
    }
    const weight=1-.84**dt
    pack+=weight*(mass-pack)
    offset+=weight*(lateral/Math.max(1,mass)-offset)
    if(!locked||!a.fire||t-first<p.start||d<120)return a
    const vx=clip(x+u*p.ahead,edge-36)-x,vy=clip(y+v*p.ahead,edge-36)-y
    const cross=nx*vy-ny*vx
    const nearWall=edge-Math.max(Math.abs(x),Math.abs(y))
    const pressure=pack+p.heat*heat
    if(phase==='base'||t>=until){
      const trapped=d<p.close||nearWall<90
      if(!trapped&&pressure>p.mass&&t>=allow){
        adapt?.observe(t,d,hp)
        phase='sweep';until=t+p.span
        allow=until+p.recover
        hand=Math.sign(p.pack*offset+p.track*cross/170)||Math.sign(nx*a.dy-ny*a.dx)||1
        if(adapt){
          hand=adapt.choose(t,d,hp,hand,p)
          if(!hand)phase='cut'
        }
      }else{
        phase='cut';until=t+9
      }
      turns++
    }
    if(phase==='sweep'&&d<p.close){phase='cut';until=t+p.recover}
    const fling=phase==='sweep'
    const radial=fling?p.drive:1
    const tangent=(fling?p.slide*hand:0)+clip(cross*p.gain/Math.max(170,d),1.3)
    const mx=radial*nx-tangent*ny+p.trust*a.dx,my=radial*ny+tangent*nx+p.trust*a.dy
    const r=.383*Math.hypot(mx,my)
    const dx=Math.abs(mx)>r?Math.sign(mx):0,dy=Math.abs(my)>r?Math.sign(my):0
    if(dx===a.dx&&dy===a.dy)return a
    changed++
    return out={...a,dx,dy}
  }
  act.usage=()=>changed
  act.stats=()=>({turns,phase,gap,changed})
  return act
}
