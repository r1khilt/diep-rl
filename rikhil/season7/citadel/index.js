// Factory controller. A common cursor aims all turrets, but the same
// cursor also decides whether each minion retreats, circles, or advances.
import {build,z} from '../builds.js'
import {createFlock} from '../flock/index.js'
import {silhouette} from '../guidance.js'

export const base={
  gap:820,drive:3,orbit:1.35,swap:63,avoid:7,horizon:26,margin:12,sticky:.1,
  center:.4,vision:1.2,shadow:.15,smooth:.57,
  lead:.8,extra:2,guard:350,pressure:.6,ram:1,trim:.35,volley:6
}
export const escort={
  guard:440,screen:1.6,radius:100,ram:.26,pulse:1,phase:0,minimum:1,
  margin:0,avoid:2,gap:375,drive:4,orbit:1.2,vision:3
}
export const citadel=(stats=[3,7,7,7,7,1,1,0],params={})=>({build:build(52,stats),citadel:params})
const limit=(x,b=1)=>Math.max(-b,Math.min(x,b))
const scale=1/.9
const distance=(a,b)=>Math.sqrt(a*a+b*b)
function follow(list,old,dt){
  for(const q of list){
    let cost=(dt*27)**2,prev
    for(const r of old){
      if(r.used)continue
      const d=(q.x-r.x-r.u*dt)**2+(q.y-r.y-r.v*dt)**2
      if(d<cost){cost=d;prev=r}
    }
    if(!prev)continue
    prev.used=true
    q.u=(q.x-prev.x)/dt;q.v=(q.y-prev.y)/dt
    q.start=prev.start
  }
}

// Reconcile conflicting requests for the same cursor. A turret about to
// fire votes for an intercept. Between volleys each can request a steering
// point beyond the orbit radius to drive through a moving target.
function command(p,group,x,y,a,b,u,v,tick,period,edge,drone){
  const ax=limit(a+u*p.extra,edge),ay=limit(b+v*p.extra,edge)
  const points=[[ax,ay]]
  const screen=p.screen||0
  const line=Math.max(1,distance(a-x,b-y)),radius=p.radius??135
  const gx=x+(a-x)/line*radius,gy=y+(b-y)/line*radius
  if(screen)points.push([gx,gy,-1],[x,y,-1])
  for(const q of group){
    const dx=a-q.x,dy=b-q.y,d=Math.max(1,distance(dx,dy))
    const flight=p.extra+p.lead*Math.max(0,(d-90)/16)
    const fx=limit(a+u*flight,edge),fy=limit(b+v*flight,edge)
    const h=Math.max(1,distance(fx-q.x,fy-q.y))
    q.nx=(fx-q.x)/h;q.ny=(fy-q.y)/h
    const phase=(tick-q.start+1)%period
    q.fire=(1+(phase===0||phase===period-1?p.volley:0))*Math.min(1,420/d)
    // Compensate transverse momentum before requesting contact.
    const side=limit(((q.v-v)*dx-(q.u-u)*dy)/d/10)*p.trim
    const tx=q.nx+q.ny*side,ty=q.ny-q.nx*side,n=Math.max(.1,distance(tx,ty))
    q.tx=tx/n;q.ty=ty/n
    q.ram=(drone?p.ram:p.pressure)*(1+140/Math.max(d,75))
    points.push([fx,fy],[q.x+q.tx*400,q.y+q.ty*400])
    if(screen){
      // A negative button points the turret away from the cursor.
      // Offer both sides of the permitted orbit so a minion can protect
      // the tank without giving up its shot at the leading drone.
      const sx=gx-q.x-q.u*6,sy=gy-q.y-q.v*6,sd=Math.max(35,distance(sx,sy))
      q.sx=sx/sd;q.sy=sy/sd
      points.push([q.x-q.nx*95,q.y-q.ny*95,-1],[q.x-q.nx*390,q.y-q.ny*390,-1],
                  [q.x+q.sx*475,q.y+q.sy*475],[q.x+q.sx*95,q.y+q.sy*95,-1])
    }
    // Request a tangential orbit which accelerates toward the target.
    points.push([q.x+q.ty*220,q.y-q.tx*220])
  }
  let best=-Infinity,cursor
  for(const point of points){
    const cx=limit(point[0]-x,960*scale),cy=limit(point[1]-y,540*scale)
    const sign=point[2]??1
    let score=0
    for(const q of group){
      const dx=cx+x-q.x,dy=cy+y-q.y,d=Math.max(1,distance(dx,dy))
      const nx=sign*dx/d,ny=sign*dy/d,align=nx*q.nx+ny*q.ny
      const direct=nx*q.tx+ny*q.ty
      const steering=d>800*z?direct:d<800*z/Math.sqrt(7)?-direct:nx*q.ty-ny*q.tx
      if(screen){
        const toward=nx*q.sx+ny*q.sy
        score+=screen*(d>800*z?toward:d<800*z/Math.sqrt(7)?-toward:nx*q.sy-ny*q.sx)
      }
      score+=q.ram*steering+q.fire/(1+Math.max(0,1-align)*50)
    }
    if(score>best){best=score;cursor=[cx/(960*scale),cy/(540*scale),sign<0]}
  }
  return cursor
}
export function createCitadel({build,citadel},side){
  if(build.tank!==52)throw Error('Citadel requires Factory')
  const p={...base,...citadel},swarm={...p,...citadel.swarm}
  const movement=createFlock({build,flock:{base:swarm,wall:{...p,gather:0},heavy:{...p,...citadel.heavy}}},side)
  const opening=swarm.screen?createFlock({build,flock:{base:p,wall:{...p,gather:0},heavy:{...p,...citadel.heavy}}},side):null
  const period=Math.ceil(15*.914**build.stats[1]),edge=side*z/2
  let prev,start,body,irregular=false,vx=0,vy=0,group=[],hostiles=[],action,swarmTime=-1000
  return f=>{
    if(!f?.alive)return {}
    const {tick}=f
    if(tick===prev)return action
    start??=tick
    const dt=prev===undefined?1:tick-prev
    if(dt>1&&p.fallback)irregular=true
    prev=tick
    const x=f.gridX*scale,y=f.gridY*scale
    const next=[],enemy=[]
    let rival
    for(const o of f.entities){
      if(o.self||o.color!==2&&o.color!==15)continue
      const q={x:x+o.x*scale,y:y+o.y*scale,u:0,v:0,start:tick}
      if(o.color===2){
        if(o.sides===1&&o.radius===16)next.push(q)
        continue
      }
      const shape=silhouette(o,scale)
      if(shape==='body'||shape==='box')rival=q
      else if(o.sides===3&&o.radius<=13){enemy.push(q);swarmTime=tick}
    }
    follow(next,group,dt);follow(enemy,hostiles,dt)
    group=next;hostiles=enemy
    const profile=!irregular&&tick-swarmTime<140?swarm:p
    if(rival){
      const h=tick-body?.start
      if(h>0&&h<6){
        const w=1-(1-profile.smooth)**h
        vx+=w*((rival.x-body.x)/h-vx);vy+=w*((rival.y-body.y)/h-vy)
      }else vx=vy=0
      body=rival
    }
    // Retain the ordinary opening until an actual drone is seen.
    // Keep the second planner warm using only those same public frames.
    const initial=opening&&(swarmTime<0||irregular)&&opening(f)
    const escortMove=(!initial||tick-start<8)&&movement(f)
    const move=initial||escortMove
    const age=body?tick-body.start:Infinity
    if(age>=65)return action=move
    let a=body.x+vx*Math.min(15,age),b=body.y+vy*Math.min(15,age),u=vx,v=vy
    // With full reload, fresh Factory minions normally fire together.
    // Aim the synchronized volley at the body, then reform the screen.
    const phase=(tick-start+1+(profile.phase??0))%period
    if(profile.pulse&&phase<profile.pulse&&age<8&&group.length>=(profile.minimum??1)){
      const lead=profile.extra+profile.lead*Math.max(0,(distance(a-x,b-y)-(profile.radius??120)-90)/16)
      const aimX=limit((limit(a+u*lead,edge)-x)/(960*scale))
      const aimY=limit((limit(b+v*lead,edge)-y)/(540*scale))
      return action={dx:move.dx,dy:move.dy,aimX,aimY,fire:true}
    }
    let nearest=profile.guard,drone=false
    for(const q of enemy){
      const h=distance(q.x-x,q.y-y)
      if(h>=nearest)continue
      nearest=h
      a=q.x;b=q.y;u=q.u;v=q.v;drone=true
    }
    const [aimX,aimY,repel]=command(profile,group,x,y,a,b,u,v,tick,period,edge,drone)
    action={dx:move.dx,dy:move.dy,aimX,aimY,fire:!repel}
    if(repel)action.alternate=true
    return action
  }
}
