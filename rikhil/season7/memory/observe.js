// A compact egocentric history derived entirely from the delivered camera.
// Previous positions are matched in world coordinates, never by engine ID.
import {silhouette} from '../guidance.js'
import {types,z} from '../builds.js'
export const FEATURES=40, OBJECTS=16, DIM=16, WIDTH=FEATURES+OBJECTS*DIM
const clip=v=>v>2?2:v< -2?-2:v
const dot=(x,y,n,m)=>x*n+y*m
const cross=(x,y,n,m)=>y*n-x*m

export function tracker(tank,side){
  const scale=1/types[tank].fieldFactor,edge=side*z/2
  let prev,body,first,ux=0,uy=0,vx=0,vy=0,hit=0,lag=0
  let heavy=-500,drone=-500,fan=-500,box=-500
  return (f,pilot,previous,decide)=>{
    const t=f.tick-(first??=f.tick),dt=prev?t-prev.t:1
    const x=f.gridX*scale,y=f.gridY*scale,hp=f.healthFraction
    if(prev){
      if(dt>1)lag=1
      ux+=.65*((x-prev.x)/dt-ux)
      uy+=.65*((y-prev.y)/dt-uy)
      hit=hit*.97**dt+Math.max(0,prev.hp-hp)
    }
    let target,incoming=0,own=0,close=0,danger=0,left=0,front=0,near=1000
    for(const o of f.entities){
      if(o.color!==15||o.self)continue
      const kind=silhouette(o,scale)
      if(kind==='body'||kind==='box'){
        target=o
        if(kind==='box')box=t
      }else if(kind==='large')heavy=t
      else if(o.sides===3)drone=t
      else if(o.sides===1)fan=t
    }
    if(target){
      const a=x+target.x*scale,b=y+target.y*scale
      if(body&&t-body.t<=8){
        const gap=t-body.t,rate=1-.55**gap
        vx+=rate*((a-body.x)/gap-vx)
        vy+=rate*((b-body.y)/gap-vy)
      }else vx=vy=0
      body={x:a,y:b,t}
    }
    const old=prev
    prev={x,y,hp,t,entities:f.entities}
    const known=body&&t-body.t<75
    const rx=(known?body.x:0)-x,ry=(known?body.y:0)-y
    const d=Math.hypot(rx,ry),nx=d?rx/d:1,ny=d?ry/d:0
    const basis={nx,ny,vx,vy,known:!!known}
    if(!decide)return basis
    const obs=new Float32Array(WIDTH)
    const tokens=[]
    for(const o of f.entities){
      if(o.self||o===target)continue
      const red=o.color===15,friendly=o.color===2
      const a=o.x*scale,b=o.y*scale,r=Math.hypot(a,b),end=Math.hypot(a-rx,b-ry)
      if(red){
        incoming++
        near=Math.min(r,near)
        if(r<175)close++
        const w=Math.max(0,1-r/500)
        danger+=w
        left+=w*cross(a,b,nx,ny)/(r+1)
        front+=w*dot(a,b,nx,ny)/(r+1)
      }else if(friendly)own++
      // Preserve nearby incoming contacts and allied pressure at the target.
      const cost=red?Math.min(r,400+end):friendly?140+Math.min(end,r+100):r+340
      tokens.push({o,a,b,r,end,red,friendly,cost})
    }
    tokens.sort((a,b)=>a.cost-b.cost||a.a-b.a||a.b-b.b)
    const taken=new Set()
    for(let i=0;i<Math.min(OBJECTS,tokens.length);i++){
      const {o,a,b,r,end,red,friendly}=tokens[i]
      let best=(55*dt)**2,match
      if(old)for(const v of old.entities){
        if(v.self||o.color!==v.color||o.sides!==v.sides||o.radius!==v.radius||taken.has(v))continue
        const q=(x+a-old.x-v.x*scale)**2+(y+b-old.y-v.y*scale)**2
        if(q<best){best=q;match=v}
      }
      let u=0,v=0
      if(match){
        taken.add(match)
        u=(x+a-old.x-match.x*scale)/dt
        v=(y+b-old.y-match.y*scale)/dt
      }
      const ax=u-ux,ay=v-uy
      const when=Math.max(0,Math.min(22,-(a*ax+b*ay)/(ax*ax+ay*ay+1)))
      obs.set([1,red?1:friendly?-1:0,o.sides===3?1:0,o.sides===4?1:0,
        o.radius*scale/20,dot(a,b,nx,ny)/400,cross(a,b,nx,ny)/400,r/400,end/400,
        dot(u,v,nx,ny)/20,cross(u,v,nx,ny)/20,match?1:0,
        -(a*ax+b*ay)/((r+1)*24),when/22,Math.hypot(a+ax*when,b+ay*when)/160,
        Math.exp(-r/150)].map(clip),FEATURES+i*DIM)
    }
    const dx=pilot.dx||0,dy=pilot.dy||0,ax=pilot.aimX||0,ay=(pilot.aimY||0)*540/960
    const heading=Math.atan2(ny,nx)
    const scalar=[
      (d-400)/400,+!!target,hp*2-1,hit*5,Math.exp(-t/35),Math.min(1,t/520),
      dot(ux,uy,nx,ny)/10,cross(ux,uy,nx,ny)/10,dot(vx,vy,nx,ny)/10,cross(vx,vy,nx,ny)/10,
      Math.hypot(ux,uy)/10,Math.hypot(vx,vy)/10,dot(x,y,nx,ny)/edge,cross(x,y,nx,ny)/edge,
      Math.max(Math.abs(x),Math.abs(y))/edge,Math.max(Math.abs(x+rx),Math.abs(y+ry))/edge,
      Math.cos(4*heading),Math.sin(4*heading),nx,ny,near/400,incoming/14,own/14,close/3,danger/4,
      left/2,front/3,+(t-heavy<100),+(t-drone<100),+(t-fan<50),+(t-box<150),lag,
      dot(dx,dy,nx,ny),cross(dx,dy,nx,ny),dot(ax,ay,nx,ny),cross(ax,ay,nx,ny),
      previous/10,Math.cos(t*Math.PI/8),Math.sin(t*Math.PI/8),known?(t-body.t)/75:1]
    obs.set(scalar.map(clip))
    return {...basis,obs}
  }
}

// Corrections keep the pilot's firing schedule. A no-op must be bit exact.
export const choices=['pilot','close','escape','left','right','close left','close right','retreat left','retreat right','lead more','lead less']
const moves=[[0,0],[1.55,0],[-1.55,0],[0,1.45],[0,-1.45],[1.15,1.1],[1.15,-1.1],[-1.1,1.1],[-1.1,-1.1]]
export function correct(pilot,code,{nx,ny,vx,vy,known}){
  if(!known||!code)return pilot
  if(code>=9){
    const a=(code===9?1:-1)*Math.min(.14,Math.max(-.14,(nx*vy-ny*vx)*.014))
    const c=Math.cos(a),s=Math.sin(a),x=pilot.aimX,y=pilot.aimY*540/960
    const bound=a=>Math.max(-1,Math.min(1,a))
    return {...pilot,aimX:bound(c*x-s*y),aimY:bound((s*x+c*y)*960/540)}
  }
  const [a,b]=moves[code],x=nx*a-ny*b+pilot.dx*.82,y=ny*a+nx*b+pilot.dy*.82
  const threshold=.414*Math.max(Math.abs(x),Math.abs(y))
  return {...pilot,dx:Math.abs(x)>threshold?Math.sign(x):0,dy:Math.abs(y)>threshold?Math.sign(y):0}
}
