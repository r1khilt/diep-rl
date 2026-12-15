import {z} from '../builds.js'
// Freeze the strict two-size detector from Spoke so the standalone
// experiment can be reproduced without the other exploratory policies.
function detect(strict=false){
  let blocked=false,bursts=0
  let pattern=0,quarter=-Infinity,nine=-Infinity,ten=-Infinity
  return f=>{
    // Large projectiles and tiny satellites rule out the automatic
    // stream. They otherwise mimic it as they expand while fading.
    if(strict&&!blocked&&f.entities.some(o=>!o.self&&o.color===15&&o.sides===1&&
        (o.radius===18||o.radius===24||o.radius===8)))blocked=true
    if(pattern)return blocked&&pattern===2?0:pattern
    const body=f.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
    if(!body)return 0
    const row=[]
    for(const o of f.entities){
      if(o.self||o.color!==15||o.sides!==1)continue
      const x=o.x-body.x,y=o.y-body.y,r=Math.hypot(x,y)
      if(o.radius===9&&r>=35&&r<=90)nine=f.tick
      if(o.radius===10&&r>=22&&r<=54)ten=f.tick
      if(o.radius===14&&r>=46&&r<=112)row.push({x,y,r})
    }
    if(!blocked&&f.tick-nine<=8&&f.tick-ten<=8)return pattern=2
    for(const a of row)for(const b of row){
      if(Math.abs(a.r-b.r)>16||Math.abs(a.x*b.x+a.y*b.y)>(strict?.16:.24)*a.r*b.r)continue
      const dt=f.tick-quarter
      if(dt>=3&&dt<=6){
        if(!strict||++bursts>=2)return pattern=1
        quarter=f.tick
      }
      if(dt>6){quarter=f.tick;bursts=0}
    }
    return 0
  }
}
const clip=(v,k=1)=>Math.min(k,Math.max(-k,v))
// Project a curved intercept from the visible target's angular rate.
// Steering adjusts for our own transverse inertia before pursuit.
export function createSpindle(p,side,pilot){
  const gate=detect(true),edge=z*side/2
  let body,prev,cmd,n=0
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(f.tick===prev?.t)return cmd
    const a=cmd=pilot(f),active=gate(f)===2
    const x=f.gridX,y=f.gridY,t=f.tick,h=t-prev?.t
    const u=prev?(x-prev.x)/h:0,v=prev?(y-prev.y)/h:0
    prev={x,y,t}
    const q=f.entities.find(o=>o.sides===1&&o.color===15&&o.radius===34&&!o.self)
    if(q){
      const dt=t-body?.t,b={x:x+q.x,y:y+q.y,t,u:0,v:0,rate:0}
      if(dt<=8){
        const gain=1-.45**dt
        b.u=body.u+( (b.x-body.x)/dt-body.u)*gain
        b.v=body.v+( (b.y-body.y)/dt-body.v)*gain
        const cross=body.u*b.v-body.v*b.u
        b.rate=body.rate*.7+.3*clip(cross/(dt*(4+body.u**2+body.v**2)),.14)
      }
      body=b
    }
    if(!active||!body||t-body.t>20||!a.fire)return a
    n++
    const dt=t-body.t,ax=body.x-x,ay=body.y-y,d=Math.hypot(ax,ay)
    const lead=dt+p.look*clip(d/430)
    const angle=clip(body.rate*lead*.5,1.3)*p.bend
    const c=Math.cos(angle),s=Math.sin(angle)
    const dx=clip(body.x+lead*(c*body.u-s*body.v),edge)-x
    const dy=clip(body.y+lead*(s*body.u+c*body.v),edge)-y
    const r=Math.max(1,Math.hypot(dx,dy)),nx=dx/r,ny=dy/r
    const lateral=nx*body.v-ny*body.u
    const drift=nx*v-ny*u
    const turn=p.follow*clip(lateral/4)-p.damp*drift/6
    const chase=clip((d-p.gap)/110)
    const X=nx*chase-ny*turn+p.trust*a.dx-.62*(x/edge)**7
    const Y=ny*chase+nx*turn+p.trust*a.dy-.62*(y/edge)**7
    return cmd={...a,dx:Math.abs(X)>.414*Math.abs(Y)?Math.sign(X):0,
      dy:Math.abs(Y)>.414*Math.abs(X)?Math.sign(Y):0}
  }
  act.usage=()=>n
  return act
}
