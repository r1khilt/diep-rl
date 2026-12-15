// Spread Shot. Intercept incoming drones at the muzzle of each staggered
// shot, then return the same stream to the opponent between waves.
import {build,z,size,accel} from '../builds.js'
import {silhouette} from '../guidance.js'
import {breaker} from './breaker.js'
const dirs=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,n=Math.hypot(dx,dy)||1
  return {dx,dy,x:dx/n,y:dy/n}
})
const clamp=(a,d=1)=>Math.max(-d,Math.min(d,a))
const coast=Array.from({length:51},(_,i)=>9*(1-.9**i))
// The nominal cycle is 16 ticks. Estimate any shift from the first
// fan of friendly projectiles and re-lock to visible central rounds.
export function fanClock(){
  let period=16,offset=0,lag=false,late=false,early=false,locked=false
  return (t,dt,center,wings)=>{
    if(dt>1)lag=true
    if(!lag&&wings>=2){
      if(t===11)period=17
      if(t===14)late=true
      if(t===15)early=true
    }
    if(center){
      if(t>=3&&t<=6&&!locked)lag=true
      if(lag){
        period=16
        offset=(t-2)%16
      }else if(t===19)period=17
      locked=true
    }
    const phase=(t+period-offset+(lag?2:0))%period
    const active=[0,3,6,period===17?9:8,late?12:11,early?13:14]
    let group=0,dist=Math.min(phase,period-phase)
    for(let i=1;i<6;i++){
      const diff=Math.abs(active[i]-phase)
      if(diff<=dist){dist=diff;group=i}
    }
    return {group,lag}
  }
}
export const base={
  gap:320, orbit:.6, turn:54, chase:.6, center:.4, border:1.8,
  lead:.87, extra:1.3, smooth:.52, arc:0, avoid:3, horizon:18, margin:12,
  guard:328, retreat:1.7, curve:.8, intercept:1, stack:1, weave:0, period:9, press:0
}
export function striker(stats=[2,7,7,7,7,1,2,0],params={}){
  return {build:build(42,stats),striker:params}
}
// Associate objects in world coordinates. A dying projectile grows
// visibly, so its last radius no longer matches a live projectile.
function tracks(objects,old,dt){
  for(const q of objects){
    let best=45*45*dt*dt,match
    for(const b of old){
      if(q.r!==b.r||q.drone!==b.drone||b.used)continue
      const e=(q.x-b.x-b.vx*dt)**2+(q.y-b.y-b.vy*dt)**2
      if(e<best){match=b;best=e}
    }
    if(match){
      match.used=true
      q.vx=(q.x-match.x)/dt
      q.vy=(q.y-match.y)/dt
    }
  }
}
export function createStriker({build:{tank,stats},striker},side){
  if(tank!==42||stats[1]!==7)throw RangeError('Striker requires Spread Shot with 7 reload')
  const common={...base,...striker},swarm={...common,...striker.swarm},heavy={...common,...striker.heavy}
  const edge=side*z/2,speed=10*accel(stats[0]),shotSpeed=z*(20+3*stats[4])
  const clock=fanClock()
  const adapt=striker.breaker&&breaker(striker.breaker,common)
  let prev,last,start,action,old=[],vx=0,vy=0,drones=-1000,large=-1000
  return f=>{
    if(!f?.alive)return {}
    const {gridX:x,gridY:y,tick}=f
    if(prev?.tick===tick)return action
    start??=tick
    const t=tick-start,dt=prev?tick-prev.tick:1
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    prev={x,y,tick}
    const projectiles=[]
    let rival,center=false,wings=0
    for(const o of f.entities){
      if(o.color===2&&!o.self&&o.x*o.x+o.y*o.y<76**2){
        if(o.radius===14)center=true
        if(o.radius===10)wings++
      }
      if(o.color!==15||o.self)continue
      const shape=silhouette(o,1)
      if(shape==='body'||shape==='box'){rival={x:x+o.x,y:y+o.y,t};continue}
      if(shape==='large')large=t
      const drone=o.sides===3
      if(drone)drones=t
      if(drone&&o.radius>14||o.sides===1&&o.radius>16&&shape!=='large')continue
      if(o.x*o.x+o.y*o.y>570**2)continue
      projectiles.push({x:x+o.x,y:y+o.y,r:o.radius,drone,vx:0,vy:0})
    }
    tracks(projectiles,old,dt)
    old=projectiles
    const profile=t-large<90?heavy:t-drones<100?swarm:common
    const p=adapt?adapt(f,t,profile,rival):profile
    if(rival){
      if(last&&t-last.t<6){
        const gap=t-last.t,w=1-(1-p.smooth)**gap
        vx+=w*((rival.x-last.x)/gap-vx)
        vy+=w*((rival.y-last.y)/gap-vy)
      }else vx=vy=0
      last=rival
    }
    const known=last&&t-last.t<110
    const rx=(known?last.x:0)-x,ry=(known?last.y:0)-y
    const d=Math.max(1,Math.hypot(rx,ry)),nx=rx/d,ny=ry/d
    const spin=Math.floor(t/p.turn)%2?1:-1
    let bx=0,by=0,nearest=Infinity,target
    const risk=new Float64Array(9)
    for(const q of projectiles){
      const a=q.x-x,b=q.y-y,r=Math.max(1,Math.hypot(a,b))
      if(q.drone&&r<nearest){
        nearest=r
        target=q
        if(r<p.guard){bx=-a/r;by=-b/r}
      }
      const v=Math.hypot(q.vx,q.vy)||1
      if(!q.drone&&r>140&&a*q.vx+b*q.vy>=0)continue
      const cruise=q.r>21?12.7:Math.min(v,17.5)
      const safe=(size+q.r+p.margin)**2
      const path=new Float64Array(9)
      for(let j=3;j<=p.horizon;j+=3){
        const k=coast[j],l=j-k
        const ax=a+q.vx*k-ux*k+l*(q.drone?-14*a/r:q.vx*cruise/v)
        const ay=b+q.vy*k-uy*k+l*(q.drone?-14*b/r:q.vy*cruise/v)
        const travel=speed*(j-2-coast[j-2])
        if(ax*ax+ay*ay>(travel+125)**2)continue
        for(let i=0;i<9;i++){
          const u=dirs[i],rr=((ax-u.x*travel)**2+(ay-u.y*travel)**2)/safe
          if(rr<1.8)path[i]=Math.max(path[i],(1-j/45)*(1.8-rr)/(.4+rr))
        }
      }
      for(let i=0;i<9;i++)risk[i]+=path[i]
    }
    const border=q=>p.center*(q/edge)**3+p.border*Math.sign(q)*Math.max(0,(Math.abs(q)+126-edge)/126)
    const drive=rival?clamp((d-p.gap+p.press*Math.min(1,t/600))/120):2
    const mx=nx*drive-ny*spin*p.orbit+p.chase*vx/9-border(x)+p.retreat*bx
    const my=ny*drive+nx*spin*p.orbit+p.chase*vy/9-border(y)+p.retreat*by
    let best=-Infinity,move
    for(let i=0;i<9;i++){
      const u=dirs[i],score=mx*u.x+my*u.y-risk[i]*p.avoid
      if(score>best){best=score;move=u}
    }
    const {group,lag}=clock(t,dt,center,wings)
    const muzzle=65-group*4
    let aimX=rx,aimY=ry
    for(let pass=0;pass<3;pass++){
      const dist=Math.hypot(aimX,aimY)
      const flight=2+Math.max(0,(dist-muzzle-115*(1-Math.exp(-dist/275)))/shotSpeed)
      const lead=clamp(flight*p.lead+p.extra,38)
      aimX=clamp(x+rx+vx*lead,edge)-x
      aimY=clamp(y+ry+vy*lead,edge)-y
    }
    if(nearest<p.guard){
      const q=target,a=q.x-x,b=q.y-y
      const delay=lag?4:2
      let h=delay
      for(let i=0;i<3;i++){
        const drag=9*(1-.9**h)
        const k=(h-drag)*14*p.curve/nearest
        aimX=a*(1-k)+q.vx*drag*p.intercept-ux
        aimY=b*(1-k)+q.vy*drag*p.intercept-uy
        h=delay+Math.max(0,(Math.hypot(aimX,aimY)-muzzle)/27)
      }
    }
    const wing=Math.floor(t/8)%2?1:-1
    const angle=Math.atan2(aimY,aimX)+wing*group*Math.PI/12*p.stack+spin*p.arc+p.weave*Math.sin(t/p.period)
    action={dx:move.dx,dy:move.dy,aimX:Math.cos(angle)*.55,aimY:Math.sin(angle)*.55*960/540,fire:true}
    return action
  }
}
