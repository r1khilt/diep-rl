// Predict the other player's dodge by testing eight possible directions
// against friendly rounds already visible in our camera. Compare shot lines
// through the moving gaps between the incoming pellets.
import {createVTrace} from '../vtrace/index.js'
import {fanClock} from '../striker/index.js'
import {z,accel} from '../builds.js'
import {plan,option} from './lanes.js'
import {opening} from './finish.js'
const dirs=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)])
const clamp=(v,k=1)=>Math.min(k,Math.max(-k,v))
const coast=Array.from({length:65},(_,i)=>9*(1-.9**i))
const len=(x,y)=>Math.sqrt(x*x+y*y)
export const defaults={
  inertia:.56,evade:3.5,step:7,lead:.95,drift:1,spread:1.055,block:1,
  pressure:0,pace:6.2,guard:70,range:290,slide:0
}
export function project(p,s,group,lag,edge,shotSpeed){
  const {a,b,x,y,ux,uy,vx,vy,tracks}=s
  const d=Math.max(1,len(a,b)),nx=a/d,ny=b/d
  const delay=lag?3:1,muzzle=65-4*group
  const flight=Math.min(58,Math.round(delay+1+Math.max(0,(d-muzzle-115*(1-Math.exp(-d/275)))/shotSpeed)))
  const h=Math.max(1,flight),k=coast[h]
  const paths=dirs.map(([u,v])=>({u,v,score:p.inertia*(vx*u+vy*v)/6}))
  const obstacles=[]
  for(const q of tracks){
    const dx=q.x-x,dy=q.y-y
    const ahead=nx*dx+ny*dy,side=nx*dy-ny*dx
    if(ahead<10||ahead>d+40||Math.abs(side)>310)continue
    const rad=nx*q.u+ny*q.v,lat=nx*q.v-ny*q.u
    if(q.ally&&rad>6){
      // Estimate time to closest approach to each hypothetical dodge.
      const ta=Math.min(25,Math.max(1,Math.round((d-ahead)/rad)))
      const speed=len(q.u,q.v)
      const advance=coast[ta]+(ta-coast[ta])*Math.min(1,shotSpeed/speed)
      const px=dx+q.u*advance-a-vx*coast[ta],py=dy+q.v*advance-b-vy*coast[ta]
      const travel=p.pace*(ta-coast[ta])
      if(Math.abs(px)>travel+150||Math.abs(py)>travel+150)continue
      for(const route of paths){
        const r=((px-route.u*travel)**2+(py-route.v*travel)**2)/p.guard**2
        if(r<2.5)route.score-=p.evade*(1-ta/35)*(2.5-r)/(.75+r)
      }
    }else if(!q.ally&&rad< -4&&p.block){
      const ta=(ahead-muzzle+(delay+1)*27)/(27-rad)
      const foot=ahead+rad*ta
      if(foot>muzzle-4){
        const across=side+lat*ta
        if(Math.abs(across)<foot*.34+55)obstacles.push([foot,across,q.r+13])
      }
    }
  }
  let tx=0,ty=0,mass=0
  const max=Math.max(...paths.map(r=>r.score))
  const n=Math.min(h,Math.max(0,Math.round(p.step)))
  const drive=p.pace*(n-coast[n]+(1-.9**n)*coast[h-n])
  for(const route of paths){
    const w=Math.exp(route.score-max)
    const u=clamp(x+a+(vx*k+route.u*drive*p.drift)*p.lead,edge)-x-ux*delay
    const v=clamp(y+b+(vy*k+route.v*drive*p.drift)*p.lead,edge)-y-uy*delay
    tx+=u*w;ty+=v*w;mass+=w
  }
  const line=Math.atan2(ty,tx)
  const focus=(nx*ty-ny*tx)/mass
  let adjust=0,top=-Infinity
  const offsets=[0,-.035,.035,-.07,.07,-.11,.11,-.15,.15]
  for(const off of offsets){
    let score=-.5*(off*d/(35+.05*d))**2
    for(const [at,cross,safe] of obstacles){
      const miss=Math.abs(cross-at*(focus/d+off))
      score-=p.block*Math.max(0,1-miss/(safe+at*.06))
    }
    if(score>top){top=score;adjust=off}
  }
  return line+adjust
}

function associate(list,old,dt){
  for(const q of list){
    let match,best=(38*dt)**2
    for(const r of old){
      if(r.used||q.r!==r.r||q.ally!==r.ally)continue
      const cost=(q.x-r.x-dt*r.u)**2+(q.y-r.y-dt*r.v)**2
      if(cost<best){best=cost;match=r}
    }
    if(match){
      match.used=true
      q.u=(q.x-match.x)/dt;q.v=(q.y-match.y)/dt
    }
  }
}
export function createSight({build,sight},side){
  const core=createVTrace({build,vtrace:sight.core},side)
  const p={...defaults,...sight.params}
  const edgeWindow=sight.finish&&opening(sight.finish)
  const lane=sight.lane&&{...option,...sight.lane}
  const moveSpeed=10*accel(build.stats[0])
  const clock=fanClock(),edge=z*side/2,speed=z*(20+3*build.stats[4])
  let start,prev,body,old=[],action,exclude=false,fan=-Infinity,vx=0,vy=0
  return f=>{
    if(!f?.alive)return {}
    if(f.tick===prev?.tick)return action
    const {tick,gridX:x,gridY:y}=f
    start??=tick
    const t=tick-start,dt=prev?tick-prev.tick:1
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    prev={tick,x,y}
    action=core(f)
    if(exclude)return action
    const tracks=[]
    let wings=0,center=false,small=0,rival
    for(const o of f.entities){
      if(o.self||o.color!==15&&o.color!==2)continue
      const ally=o.color===2
      if(!ally){
        if(o.sides===3||o.sides===4||o.radius===33||o.radius===24)exclude=true
        if(o.sides===1&&o.radius===34)rival=o
        if(o.sides===1&&o.radius===10)small++
      }else if(o.x*o.x+o.y*o.y<76**2){
        if(o.radius===14)center=true
        if(o.radius===10)wings++
      }
      if(o.sides===1&&(o.radius===14||o.radius===10))
        tracks.push({x:o.x+x,y:o.y+y,r:o.radius,u:0,v:0,ally})
    }
    const {group,lag}=clock(t,dt,center,wings)
    if(small>=3)fan=t
    if(rival){
      const u=x+rival.x,v=y+rival.y
      if(body&&t-body.t<=5){
        const h=t-body.t,w=1-.45**h
        vx+=w*((u-body.x)/h-vx);vy+=w*((v-body.y)/h-vy)
      }else vx=vy=0
      body={x:u,y:v,t}
    }
    const enter=!edgeWindow||edgeWindow(f,t,rival)
    if(!rival||exclude||!enter||t-fan>60){old=tracks;return action}
    associate(tracks,old,dt)
    old=tracks
    const a=rival.x,b=rival.y,d=Math.max(1,len(a,b))
    let dx=action.dx,dy=action.dy
    if(lane){
      const picked=plan(lane,{x,y,ux,uy,a,b,vx,vy,tracks},t,edge,moveSpeed,action)
      dx=picked.dx;dy=picked.dy
    }else if(p.pressure){
      const drive=p.pressure*clamp((d-p.range)/150)
      const heading=Math.atan2(dy+(b*drive+a*p.slide)/d,dx+(a*drive-b*p.slide)/d)
      dx=Math.round(Math.cos(heading));dy=Math.round(Math.sin(heading))
    }
    if(sight.finish?.native)return action={...action,dx,dy}
    const line=project(p,{a,b,x,y,ux,uy,vx,vy,tracks},group,lag,edge,speed)
    const wing=Math.floor(t/8)%2?1:-1
    const angle=line+wing*group*Math.PI/12*p.spread
    return action={dx,dy,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle),fire:true}
  }
}
