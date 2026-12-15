// An empty part of the delivered viewport is evidence too. A possible
// source must lie outside the visible rectangle and inside the arena.
import {accel,z,size} from '../builds.js'
import {survey} from '../sextile/observe.js'
import {silhouette} from '../guidance.js'

// Factory and Necromancer have square bodies, unlike the original
// Rocketeer observer. Adapt only the private tracker input, never the camera.
export function observe(){
  const read=survey()
  return f=>{
    const square=f.entities.find(o=>!o.self&&o.color===15&&silhouette(o,1)==='box')
    if(!square)return read(f)
    return read({...f,entities:f.entities.map(o=>o===square?{...o,sides:1,radius:Math.round(size)}:o)})
  }
}

const norm=Math.hypot
const clip=(x,r)=>Math.max(-r,Math.min(r,x))
const axis=(x,d,lo,hi)=>d>1e-8?(hi-x)/d:d< -1e-8?(lo-x)/d:Infinity
export function bearing(s,q,edge){
  if(q.count<2||q.r<5||q.r>33||q.dt>9)return
  const v=norm(q.u,q.v),px=q.x-s.x,py=q.y-s.y,d=norm(px,py)
  if(v<5||v>55||d<120)return
  const nx=-q.u/v,ny=-q.v/v,inbound=(px*nx+py*ny)/d
  if(inbound<.55)return
  const enter=Math.max(0,Math.min(axis(px,nx,-984,984),axis(py,ny,-564,564)))
  const exit=Math.min(axis(q.x,nx,-edge,edge),axis(q.y,ny,-edge,edge))
  // An old origin can since have moved behind a wall of the viewport.
  // Reject tracks that would need a large, unsupported sideways jump.
  if(exit<enter-48||enter>1050||exit<0)return
  const step=Math.max(0,Math.min(exit,enter+Math.min(260,Math.max(0,exit-enter)*.43)))
  const w=(.3+.7*inbound**2)*Math.min(1,d/420)*Math.min(1,v*q.dt/14)/(1+enter/400)
  return {x:q.x+nx*step,y:q.y+ny*step,w,r:q.r,t:s.t}
}
export function tracker(side){
  if(!Number.isFinite(side)||side<2500||side>30000)throw Error('Invalid Overlook arena')
  const edge=side*z/2,read=observe()
  let recent=[],last,previous
  return f=>{
    if(!f?.alive||f.tick<=last)return previous
    const s=read(f)
    last=s.t
    if(s.visible){
      recent=[]
      return previous={s}
    }
    const age=s.body?s.t-s.body.t:Infinity
    recent=recent.filter(q=>s.t-q.t<=110)
    let now=0
    for(const q of s.row){
      const h=bearing(s,q,edge)
      if(!h)continue
      now++
      recent.push(h)
    }
    if(recent.length>48)recent=recent.slice(-48)
    let sx=0,sy=0,weight=0,strong=0
    const newest=recent.at(-1)
    for(const q of recent){
      const dx=q.x-s.x,dy=q.y-s.y,r=norm(dx,dy)
      if(r<120)continue
      const w=q.w*Math.exp((q.t-s.t)/24)
      sx+=w*dx/r;sy+=w*dy/r;weight+=w
      strong=Math.max(strong,w)
    }
    const total=norm(sx,sy)
    const cue=total<.0001?null:{nx:sx/total,ny:sy/total,confidence:total/weight,
      mass:weight,top:strong,latest:s.t-newest.t,radius:newest.r,count:recent.length,now}
    const dx=s.body?s.body.x+clip(s.body.u*age,240)-s.x:0
    const dy=s.body?s.body.y+clip(s.body.v*age,240)-s.y:0
    const d=norm(dx,dy)
    const prior=d>160&&age<=110?{nx:dx/d,ny:dy/d,age,d}:null
    return previous={s,cue,prior,age}
  }
}

const drag=Array.from({length:36},(_,h)=>9*(1-.9**h))
const moves=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,d=norm(dx,dy)||1
  return {dx,dy,x:dx/d,y:dy/d}
})
export function risk(s,edge,level){
  const r=new Float64Array(9),max=10*accel(level)
  for(const q of s.row){
    const dx=q.x-s.x,dy=q.y-s.y,v=norm(q.u,q.v)
    if(q.count<2||v<5||v>55||dx*q.u+dy*q.v>=0||norm(dx,dy)>820)continue
    const pw=q.r>20?3:q.r>=14?1.5:1
    const vv=Math.min(1,18/v),width=48+q.r
    const peak=new Float64Array(9)
    for(let h=3;h<=33;h+=2){
      const t=drag[h]+(h-drag[h])*vv,step=max*(h-2-drag[h-2])
      const x=q.x+q.u*t,y=q.y+q.v*t
      const ox=s.x+s.u*drag[h],oy=s.y+s.v*drag[h]
      if(norm(x-ox,y-oy)>step+width*2+30)continue
      for(let i=0;i<9;i++){
        const a=x-clip(ox+step*moves[i].x,edge),b=y-clip(oy+step*moves[i].y,edge)
        const e=(a*a+b*b)/(width*width)
        if(e<2.8)peak[i]=Math.max(peak[i],pw*(2.8-e)/(1+e)*(1-h/60))
      }
    }
    for(let i=0;i<9;i++)r[i]+=peak[i]
  }
  return r
}

export const defaults=Object.freeze({wait:12,memory:60,trust:.18,cross:0,avoid:0,drive:1,aim:1,
  prior:0,mass:.3,confidence:.63,phase:'any',minSide:2500})
export function target({s,cue,prior,age},p){
  if(s.visible||age<p.wait||p.phase==='before'&&s.body||p.phase==='after'&&!s.body)return
  const use=cue&&cue.latest<=p.memory&&cue.mass>=p.mass&&cue.confidence>=p.confidence
  const old=prior&&p.prior>0&&prior.age<=p.memory
  if(!use&&!old)return
  const w=old?p.prior*Math.exp(-prior.age/60):0
  const dx=(use?cue.nx:0)+(old?prior.nx*w:0),dy=(use?cue.ny:0)+(old?prior.ny*w:0)
  const d=norm(dx,dy)
  return d<.1?null:{nx:dx/d,ny:dy/d}
}
export function steer(s,a,{nx,ny},p,edge,level){
  const out={...a}
  if(p.aim){
    out.aimX=.55*nx;out.aimY=.55*960/540*ny
    out.fire=true
  }
  if(p.drive||p.avoid){
    const danger=p.avoid?risk(s,edge,level):null
    const phase=Math.sign(nx*s.v-ny*s.u)||1
    const x=p.drive*nx-p.cross*phase*ny+p.trust*a.dx
    const y=p.drive*ny+p.cross*phase*nx+p.trust*a.dy
    let best=-Infinity
    for(const [i,v] of moves.entries()){
      const penalty=danger?p.avoid*danger[i]:0
      const value=x*v.x+y*v.y-penalty+(a.dx===v.dx&&a.dy===v.dy?.001:0)
      if(value>best){best=value;out.dx=v.dx;out.dy=v.dy}
    }
  }
  return out
}
export function createOverlook(weights,side,create){
  const {overlook,...pilot}=weights
  const p={...defaults,...overlook},level=pilot.build?.stats?.[0]
  if(pilot.build?.tank!==42||!Number.isInteger(level)||!['any','before','after'].includes(p.phase)||
    Object.keys(p).some(k=>!Object.hasOwn(defaults,k)||k!=='phase'&&(!Number.isFinite(p[k])||p[k]<0))||
    p.confidence>1||p.aim>1||p.memory>110||p.minSide>30000)throw Error('Invalid Overlook configuration')
  const base=create(pilot,side)
  if(side<p.minSide)return base
  const read=tracker(side),edge=side*z/2
  let last=-Infinity,action,used=0,first
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick<=last)return action
    last=f.tick
    const a=base(f),v=read(f),goal=target(v,p)
    if(!goal)return action=a
    used++
    first??=f.tick
    return action=steer(v.s,a,goal,p,edge,level)
  }
  act.overlook=()=>({used,first})
  return act
}
