// Rounded camera stream only. At every update keep a short history of
// observable tracks. A fading circle changes radius and must not keep its ID.
import {detector} from '../haloaim/index.js'
import {clip,quantize} from '../intercept/network.js'

const velocity=(q,p,dt)=>{
  q.u=(q.x-p.x)/dt
  q.v=(q.y-p.y)/dt
  q.steps=(p.steps||0)+1
}
function link(row,previous,dt){
  if(!dt||dt>7)return
  for(const q of row){
    let best=Infinity,match
    for(const p of previous){
      if(p.used||p.r!==q.r||p.sides!==q.sides)continue
      const du=(q.x-p.x)/dt,dv=(q.y-p.y)/dt
      const speed=Math.hypot(du,dv)
      if(speed>49||speed<4)continue
      const e=p.steps?(du-p.u)**2+(dv-p.v)**2:62+.24*(speed-22)**2
      if(e<best){best=e;match=p}
    }
    if(match&&best<210){
      match.used=true
      velocity(q,match,dt)
    }
  }
}

// Each target signature uses more than a single radius test. In particular,
// staggered fans and two launch sizes from a single narrow stream can look
// alike on an isolated frame.
export function sensor(edge){
  const tandem=detector()
  let old=[],body,split=0,rapid=0,sawBig=false,sawSmall=false,blocked=false
  let heavy,prior,full=0,gapped=0,regular=0
  return (f,l)=>{
    if(blocked)return
    const {x,y,t,dt,ux,uy}=l,shots=[]
    const paired=tandem(f)
    let target
    for(const o of f.entities){
      if(o.self||o.color!==15)continue
      if(o.sides===4||o.sides===3&&o.radius!==14)blocked=true
      const q={x:x+o.x,y:y+o.y,r:o.radius,sides:o.sides,u:0,v:0,steps:0}
      if(o.sides===1&&o.radius===34)target=q
      else if(o.radius<34)shots.push(q)
    }
    if(blocked)return
    if(dt===1)full++
    if(dt===2)regular++
    if(dt>1)gapped++
    if(target){
      const h=t-body?.t
      if(h>0&&h<=8){
        const k=.47**h
        target.u=k*body.u+(1-k)*(target.x-body.x)/h
        target.v=k*body.v+(1-k)*(target.y-body.y)/h
      }
      body={...target,t}
    }
    link(shots,old,dt)
    old=shots
    let small=0,large=0,evidence=false
    for(const q of shots){
      if(q.sides!==1)continue
      if(q.r===7||q.r===8)small++
      if(q.r===9&&q.steps)large++
      if(q.r===9)sawSmall=true
      if(q.r===24||q.r===33||q.r===18&&small)sawBig=true
      if(q.steps&&(q.r===24||q.r===33||q.r===18)&&Math.hypot(q.u,q.v)>6)heavy=q.r
      if(q.r!==10)continue
      for(const p of shots){
        if(p.r!==14||p.sides!==1||paired)continue
        if((p.x-q.x)**2+(p.y-q.y)**2>62**2)continue
        if(p.steps&&q.steps&&(p.u-q.u)**2+(p.v-q.v)**2<90)evidence=true
        if(target&&(p.x-target.x)**2+(p.y-target.y)**2<105**2&&
           (q.x-target.x)**2+(q.y-target.y)**2<110**2)evidence=true
      }
    }
    if(evidence)split++
    if(large>=2&&!small&&!sawBig)rapid++
    const family=heavy?(sawSmall?'spin':'heavy'):rapid>=2?'rapid':split>=2&&!paired?'split':null
    if(!body)return
    const age=t-body.t
    if(age>60)return
    const c=9*(1-.9**age)
    const rx=clip(body.x+c*body.u,edge)-x,ry=clip(body.y+c*body.v,edge)-y
    const vx=body.u*.9**age,vy=body.v*.9**age
    const d=Math.max(1,Math.hypot(rx,ry)),nx=rx/d,ny=ry/d
    const turn=prior?nx*(vy-prior.vy)-ny*(vx-prior.vx):0
    prior={vx,vy}
    return {family,x,y,t,dt,edge,ux,uy,d,rx,ry,nx,ny,vx,vy,turn,age,shots,full,gapped,regular}
  }
}
export const features=18,items=10,depth=8,limit=10
export function encode(s,a){
  const {family,edge,x,y,ux,uy,nx,ny,d,vx,vy,t,age,turn,full,gapped,regular}=s
  const scalar=[+(family==='heavy'),+(family==='spin'),+(family==='rapid'),+(family==='split'),
    (d-440)/350,vx*nx/6+vy*ny/6,(nx*vy-ny*vx)/6,turn/2,
    (ux*nx+uy*ny)/6,(nx*uy-ny*ux)/6,(x*nx+y*ny)/edge,(nx*y-ny*x)/edge,
    (Math.min(edge-Math.abs(x),edge-Math.abs(y))-200)/300,age/8,
    gapped/Math.max(1,full+gapped),regular/Math.max(1,gapped),t/60,ny*a.dx-nx*a.dy]
  const row=s.shots.map(q=>{
    const u=q.x-x,v=q.y-y,r=Math.hypot(u,v)
    const towards=-(u*q.u+v*q.v)/Math.max(1,r)
    const token=[(u*nx+v*ny)/600,(v*nx-u*ny)/300,(q.u*nx+q.v*ny)/25,
      (q.v*nx-q.u*ny)/20,(q.r-12)/12,+(q.sides===3),towards/24,
      Math.min(q.steps,4)/4,+((q.r===24||q.r===33)&&q.sides===1),r/700]
    return {token,rank:r-5*towards-5*q.r}
  }).sort((a,b)=>a.rank-b.rank).slice(0,limit).map(q=>q.token.map(quantize))
  return [scalar.map(quantize),row]
}
