// Overlord controller. Distances are in level-45 screen units at default zoom.
// All tracks are reconstructed from the rounded observer frame.
import {accel,build,size,types,z} from '../builds.js'
import {silhouette} from '../guidance.js'
import {escapePlanner} from '../escape.js'
import {weave} from './weave.js'

const clip=(v,r=1)=>Math.max(-r,Math.min(r,v))
const dirs=Array.from({length:8},(_,i)=>{
  const x=Math.round(Math.cos(i*Math.PI/4)),y=Math.round(Math.sin(i*Math.PI/4)),d=Math.hypot(x,y)
  return [x,y,x/d,y/d]
})
const glide=Array.from({length:64},(_,k)=>9*(1-.9**k))
export const defaultStats=[4,7,7,7,7,1,0,0]
export const model=(params={},stats=defaultStats)=>({build:build(12,stats),flock:params})
export const defaults={
  gap:670,drive:2,orbit:1.2,swap:115,center:.8,shadow:.4,avoid:5,margin:20,
  horizon:23,pursuit:1,forecast:10,sticky:.15,vision:1.8,
  lead:6,anticipate:6,smooth:.5,trim:.35,flank:0,release:340,opener:0
}
export const adapt={
  wall:{gap:730,orbit:1.7,flank:0,release:285,lead:6,trim:.2,horizon:21,margin:15,
    gather:7,standoff:410,bearing:1.2,commit:52},
  heavy:{gap:680,horizon:29,margin:36,avoid:13},
  rush:{gap:900,lead:7,anticipate:5,trim:.25,pace:11.5,ahead:7,round:6}
}

function track(group,old,dt) {
  for(const a of group){
    let dist=(dt*40)**2,match
    for(const b of old){
      if(b.used||b.r!==a.r||b.tri!==a.tri)continue
      const d=(a.x-b.x-dt*b.u)**2+(a.y-b.y-dt*b.v)**2
      if(d<dist){match=b;dist=d}
    }
    if(!match)continue
    match.used=true
    a.u=(a.x-match.x)/dt
    a.v=(a.y-match.y)/dt
    a.known=true
  }
}

// Estimate an intercept from the most advanced drones. Limit the lateral
// velocity correction when only a straggler would benefit from a turn.
function intercept(team,p,x,y,a,b,u,v,t,edge) {
  const d=Math.max(1,Math.hypot(a-x,b-y)),nx=(a-x)/d,ny=(b-y)/d
  let near=d,tx=0,ty=0,total=0
  for(const q of team){
    const dx=a-q.x,dy=b-q.y,h=Math.max(1,Math.hypot(dx,dy))
    near=Math.min(near,h)
    if(!q.known||h>320)continue
    const side=((q.u-u)*dy-(q.v-v)*dx)/h
    const approach=((q.u-u)*dx+(q.v-v)*dy)/h
    const weight=Math.exp(-h/85)*clip(Math.max(0,approach+2)/13)
    tx-=weight*side*dy/h
    ty+=weight*side*dx/h
    total+=weight
  }
  const lead=p.lead+p.anticipate*Math.min(1,near/400)
  const arc=t<2?p.opener:p.flank*clip(Math.max(0,near-p.release)/125)
  const brake=p.trim*8/(.08+total)
  return [clip(a+u*lead+tx*brake-ny*arc,edge)-x,clip(b+v*lead+ty*brake+nx*arc,edge)-y]
}

// Compare eight paths against both ballistic rounds and guided pursuers.
// The latter turn toward our extrapolated position as our own velocity
// changes, so a turn which avoids a bullet can still lose to a drone.
function dodge(p,x,y,u,v,a,b,vx,vy,hostile,speed,edge,t,prev,seen) {
  const d=Math.max(1,Math.hypot(a-x,b-y)),nx=(a-x)/d,ny=(b-y)/d
  const push=seen?p.drive*clip((d-p.gap)/105):3
  const orbit=seen?p.orbit*(Math.floor(t/p.swap)%2?-1:1):0
  const mx=push*nx-orbit*ny-p.center*(x/edge)**3+p.shadow*vx/8
  const my=push*ny+orbit*nx-p.center*(y/edge)**3+p.shadow*vy/8
  const paths=[]
  for(const q of hostile){
    if(!q.known)continue
    const h=q.x-x,k=q.y-y
    if(h*h+k*k>570**2)continue
    if(!q.tri&&h*q.u+k*q.v>0&&h*h+k*k>185**2)continue
    const s=Math.max(1,Math.hypot(q.u,q.v))
    const cruise=Math.min(1,(q.r>21?12.5:16)/s)
    const guided=q.tri?p.pursuit:0
    const safe=(size+q.r+p.margin)**2
    paths.push({h,k,u:q.u,v:q.v,cruise,guided,safe})
  }
  let best=-Infinity,chosen
  for(const dir of dirs){
    const [, ,ex,ey]=dir,ax=ex*speed,ay=ey*speed
    const rx=x+glide[27]*u+ax*(27-glide[27]),ry=y+glide[27]*v+ay*(27-glide[27])
    let score=ex*mx+ey*my+(dir===prev?p.sticky:0)
      -Math.max(0,Math.abs(rx)-edge,Math.abs(ry)-edge)/43
      -p.vision*Math.max(0,Math.abs(ry-b-vy*12)-545,Math.abs(rx-a-vx*12)-1000)/100
    for(const q of paths){
      let risk=0,h=q.h,k=q.k,s=q.u,w=q.v
      for(let i=3;i<=p.horizon;i+=3){
        const coast=glide[i],thrust=i-2-glide[i-2]
        const bx=u*coast+ax*thrust,by=v*coast+ay*thrust
        if(q.guided){
          const blend=1-.9**(i-2)
          const dx=bx+p.forecast*(u+(ax-u)*blend)-h,dy=by+p.forecast*(v+(ay-v)*blend)-k
          const m=14.5/Math.max(1,Math.sqrt(dx*dx+dy*dy))
          const du=(dx*m-s)*q.guided,dv=(dy*m-w)*q.guided
          h+=s*3+du*(3-glide[3]);k+=w*3+dv*(3-glide[3])
          s+=du*.271;w+=dv*.271
        }else{
          const duration=coast+q.cruise*(i-coast)
          h=q.h+q.u*duration;k=q.k+q.v*duration
        }
        const dd=((h-bx)**2+(k-by)**2)/q.safe
        if(dd<2.3)risk=Math.max(risk,(1-i/50)*(2.3-dd)/(.26+dd))
      }
      score-=p.avoid*risk
    }
    if(score>best){best=score;chosen=dir}
  }
  return chosen
}

export function createFlock({build:{tank,stats},flock},side){
  const scale=1/types[tank].fieldFactor,edge=side*z/2,drive=accel(stats[0])
  const base={...defaults,...flock.base}
  const profiles={swarm:base}
  for(const k of Object.keys(adapt))profiles[k]={...base,...adapt[k],...flock[k]}
  const escape=escapePlanner(edge,drive)
  let prev,target,action,dir,first,swarm=-500,heavy=-500,wall=-500,seen
  let friends=[],enemies=[],vx=0,vy=0,attack=-1
  return f=>{
    if(!f?.alive)return {}
    if(f.tick===prev?.tick)return action
    const {tick}=f,x=f.gridX*scale,y=f.gridY*scale,dt=prev?tick-prev.tick:1
    const u=prev?(x-prev.x)/dt:0,v=prev?(y-prev.y)/dt:0
    prev={tick,x,y}
    first??=tick
    const t=tick-first,next=[],red=[]
    let body
    for(const o of f.entities){
      if(o.self||o.color!==15&&o.color!==2)continue
      const q={x:x+o.x*scale,y:y+o.y*scale,r:o.radius*scale,tri:o.sides===3,u:0,v:0,known:false}
      if(o.color===2){
        if(q.tri&&q.r<15)next.push(q)
        continue
      }
      const kind=silhouette(o,scale)
      if(kind==='body'||kind==='box'){body=q;continue}
      if(kind==='large')heavy=t
      else if(q.tri)swarm=t
      else if(o.sides===1&&q.r<19)wall=t
      if(q.tri&&q.r>15)continue
      red.push(q)
    }
    track(next,friends,dt);track(red,enemies,dt)
    friends=next;enemies=red
    const mode=t-heavy<110?'heavy':t-swarm<155?'swarm':t-wall<60?'wall':
      seen!==undefined&&t-seen>=6?'rush':'swarm'
    const p=profiles[mode]
    if(body){
      seen??=t
      if(target&&tick-target.tick<6){
        const h=tick-target.tick,w=1-(1-p.smooth)**h
        vx+=w*((body.x-target.x)/h-vx);vy+=w*((body.y-target.y)/h-vy)
      }else vx=vy=0
      target={x:body.x,y:body.y,tick}
    }
    const age=target?tick-target.tick:Infinity
    const a=age<75?clip(target.x+vx*Math.min(15,age),edge):0
    const b=age<75?clip(target.y+vy*Math.min(15,age),edge):0
    if(age>=15)vx=vy=0
    dir=mode==='rush'&&body?escape(t,p,x,y,u,v,a,b,vx,vy):
      p.weave?weave(dirs,p,x,y,u,v,a,b,vx,vy,red,drive*10,edge,t,dir,!!body):
      dodge(p,x,y,u,v,a,b,vx,vy,red,drive*10,edge,t,dir,!!body)
    let [ax,ay]=intercept(next,p,x,y,a,b,vx,vy,t,edge)
    // Keep the first four drones outside a shooter's interception range.
    // Send both waves at once from an angle clear of the incoming stream.
    if(mode==='wall'&&p.gather>0&&t>attack){
      const angle=Math.atan2(y-b,x-a)+p.bearing
      const cx=clip(a+vx*12+Math.cos(angle)*p.standoff,edge)
      const cy=clip(b+vy*12+Math.sin(angle)*p.standoff,edge)
      let ready=0,close=0
      for(const q of next){
        if((cx-q.x)**2+(cy-q.y)**2<195**2)ready++
        if((a-q.x)**2+(b-q.y)**2<225**2)close++
      }
      if(ready>=p.gather||close>=3||Math.hypot(a-x,b-y)<245)attack=t+p.commit
      else{ax=cx-x;ay=cy-y}
    }
    action={dx:dir[0],dy:dir[1],aimX:clip(ax/(960*scale)),aimY:clip(ay/(540*scale)),fire:true}
    return action
  }
}
