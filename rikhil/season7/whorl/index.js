import {detector} from '../rudder/index.js'
import {survey} from '../sextile/observe.js'
import {z} from '../builds.js'
const clip=x=>Math.min(1,Math.max(-1,x))

// Project the incoming stream onto the line through us normal to sight.
// Prefer newly released shots since these reveal the latest lead.
export function crossing(s,nx,ny){
  let sum=0,w=0
  for(const q of s.row){
    if(q.count<2||q.r!==14)continue
    const x=q.x-s.x,y=q.y-s.y,speed=-nx*q.u-ny*q.v
    if(speed<8)continue
    const h=(nx*x+ny*y)/speed
    if(h<1||h>50)continue
    const miss=nx*(y+h*q.v)-ny*(x+h*q.u)
    if(Math.abs(miss)>285)continue
    const weight=h*h
    sum+=weight*miss;w+=weight
  }
  return w?sum/w:null
}

export function createWhorl(p,side,base){
  const lock=detector(),read=survey(),edge=side*z/2
  let single=false,gap=1,last,out,hand=0,turn=-Infinity,active=0,lead=0,armed=false
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return out
    if(last!==undefined&&f.tick-last===1)single=true
    if(last!==undefined)gap=Math.max(gap,f.tick-last)
    last=f.tick
    const a=out=base(f)
    const b=f.entities.find(o=>!o.self&&o.color===15&&o.sides===1&&o.radius===34)
    if(!b||!lock(f,b))return a
    if(p.guard&&(gap===1||gap>3))return a
    if(p.mixed&&!single)return a
    const s=read(f),d=Math.hypot(b.x,b.y)
    if(!a.fire||d<50)return a
    const nx=b.x/d,ny=b.y/d
    if(!hand){hand=Math.sign(nx*a.dy-ny*a.dx)||1;turn=last}
    const miss=crossing(s,nx,ny)
    lead=miss===null?lead*.86:.6*lead+.4*miss
    const wall=nx*(s.y/edge)**5-ny*(s.x/edge)**5
    if(hand*lead<=0)armed=true
    if(last-turn>=p.min&&((armed&&hand*lead>p.width)||hand*wall>.65||last-turn>=p.max)){
      turn=last;hand=-hand;armed=false
    }
    const thrust=clip((d-p.gap)/110)
    const slip=p.orbit*hand
    const x=nx*thrust-ny*slip+p.trust*a.dx,y=ny*thrust+nx*slip+p.trust*a.dy
    const threshold=.383*Math.hypot(x,y)
    const dx=Math.abs(x)>threshold?Math.sign(x):0,dy=Math.abs(y)>threshold?Math.sign(y):0
    if(dx===a.dx&&dy===a.dy)return a
    active++
    return out={...a,dx,dy}
  }
  act.usage=()=>active
  return act
}
