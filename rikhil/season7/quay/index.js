// Factory. All distances use default level-45 zoom. The controller only
// sees the rounded frame and knows its own build and public arena side.
import {flank} from './cross.js'
import {build,z,accel} from '../builds.js'
import {createCitadel} from '../citadel/index.js'
import {silhouette} from '../guidance.js'

const scale=1/.9,clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const coast=t=>9*(1-.9**t)
const directions=Array.from({length:8},(_,i)=>{
  const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0,n=Math.hypot(dx,dy)
  return {dx,dy,x:dx/n,y:dy/n}
})
export const defaults={aim:1,walk:0,guard:0,observe:true,lead:.87,delay:2,extra:0,smooth:.48,
  precision:31,volley:8,window:0,pressure:1,follow:1,flank:94,depth:96,brake:5,look:8,
  avoid:1,spin:0,range:515,hold:.8,wall:1,horizon:24,cross:1.4,escape:1,trust:1}
export const quay=(stats=[5,7,7,7,7,0,0,0],params={})=>({build:build(52,stats),quay:params})

export function associate(row,previous,dt){
  for(const q of row){
    let best=(dt*(q.r===16?23:43))**2,match
    for(const p of previous){
      if(p.used||p.r!==q.r||p.friend!==q.friend)continue
      const e=(p.x+dt*p.u-q.x)**2+(p.y+dt*p.v-q.y)**2
      if(e<best){match=p;best=e}
    }
    if(!match)continue
    match.used=true
    q.u=(q.x-match.x)/dt
    q.v=(q.y-match.y)/dt
    q.known=true
    q.birth=match.birth
    q.last=match.last
    q.sign=match.sign
  }
}

// A newly visible pellet should lie near the muzzle at the prior tick.
// Match at most one pellet to each turret and vice versa.
export function observeShots(group,pellets,t,period){
  for(const b of pellets){
    if(b.known)continue
    let score=Infinity,best
    for(const q of group){
      if(q.last!==undefined&&t-q.last<period-1)continue
      const d=Math.hypot(b.x-q.x+q.u,b.y-q.y+q.v)
      if(d<12||d>44)continue
      const cost=Math.abs(d-29)
      if(cost<score){score=cost;best=q}
    }
    if(best)best.last=t
  }
}

// Forecast pressure at a minion's future location. A nearby stream
// suggests which side of its path the minion should break toward.
function evasion(q,rounds){
  let dx=0,dy=0
  for(const b of rounds){
    if(!b.known)continue
    const a=q.x-b.x,c=q.y-b.y
    if(a*a+c*c>350**2)continue
    const u=b.u-q.u,v=b.v-q.v
    const h=(a*u+c*v)/(u*u+v*v+1)
    if(h<1||h>17)continue
    const x=a-u*h,y=c-v*h,d=x*x+y*y
    if(d>56**2)continue
    const gain=(1-d/56**2)*90/Math.max(5,Math.sqrt(d))
    dx+=gain*x;dy+=gain*y
  }
  return [dx,dy]
}

function cursor(s,p,base){
  const {x,y,body:a,group,rounds,t,period,edge}=s
  const d=Math.max(1,Math.hypot(a.x-x,a.y-y)),nx=(a.x-x)/d,ny=(a.y-y)/d
  const candidates=[[base.aimX*960*scale+x,base.aimY*540*scale+y],[a.x,a.y]]
  let ready=0
  for(const q of group){
    const observed=p.observe&&q.last!==undefined
    const phase=(t+p.delay-(observed?q.last:q.birth-1)+period*2)%period
    const due=phase<=p.window||phase>=period-p.window
    if(due)ready++
    const cx=q.x+q.u*(p.delay-1),cy=q.y+q.v*(p.delay-1)
    let fx=a.x,fy=a.y,h
    for(let i=0;i<2;i++){
      h=Math.max(1,Math.hypot(fx-cx,fy-cy))
      const flight=Math.max(0,(h-30-115*(1-Math.exp(-h/220)))/14.5)
      const lead=p.delay+p.extra+p.lead*flight
      fx=clip(a.x+a.u*lead,edge)
      fy=clip(a.y+a.v*lead,edge)
    }
    q.rx=cx;q.ry=cy
    q.aimX=fx-cx;q.aimY=fy-cy
    q.mass=(due?p.volley:p.guard)*Math.min(1,390/h)
    const side=q.sign*p.flank
    const [du,dv]=p.avoid?evasion(q,rounds):[0,0]
    let dx=a.x+a.u*p.look*p.follow-q.x-q.u*p.brake-ny*side-nx*p.depth+du*p.avoid
    let dy=a.y+a.v*p.look*p.follow-q.y-q.v*p.brake+nx*side-ny*p.depth+dv*p.avoid
    if(p.crossfire){
      const [fx,fy]=flank(q,a,p,nx,ny,d,t)
      dx=fx+a.u*p.look*p.follow-q.x-q.u*p.brake+du*p.avoid
      dy=fy+a.v*p.look*p.follow-q.y-q.v*p.brake+dv*p.avoid
    }
    const r=Math.max(1,Math.hypot(dx,dy))
    q.dx=dx/r;q.dy=dy/r
    candidates.push([fx,fy],[cx+420*q.dx,cy+420*q.dy],[cx+230*q.dy,cy-230*q.dx],
      [cx-91*q.dx,cy-91*q.dy])
  }
  if(p.fireOnly&&!ready||p.steerOnly&&ready)return base
  let best=-Infinity,pick
  for(const [a,b] of candidates){
    const ax=clip(a-x,960*scale),ay=clip(b-y,540*scale)
    let score=0
    for(const q of group){
      const u=x+ax-q.rx,v=y+ay-q.ry,h=Math.max(1,Math.hypot(u,v))
      const direct=(u*q.dx+v*q.dy)/h
      const turn=h>800*z?direct:h<800*z/Math.sqrt(7)?-direct:(u*q.dy-v*q.dx)/h
      const along=(u*q.aimX+v*q.aimY)/h,across=(u*q.aimY-v*q.aimX)/h
      const precision=p.precision+.035*Math.max(0,along)
      const aim=along>10?1/(1+(across/precision)**2):0
      score+=q.mass*aim+p.pressure*turn
    }
    if(score>best){best=score;pick={aimX:ax/(960*scale),aimY:ay/(540*scale)}}
  }
  return pick
}

// Compare straight and turning routes. The second leg estimates whether
// the first move leaves space for escape when the opponent cuts a corner.
function motion(s,p,base){
  const {x,y,u,v,body:a,edge,speed,rounds}=s
  const h=p.horizon,m=h-2,k=coast(h),travel=speed*(m-coast(m))
  const tx=clip(a.x+a.u*h*.8,edge),ty=clip(a.y+a.v*h*.8,edge)
  let best=-Infinity,pick
  for(const dir of directions){
    const rx=x+u*k+dir.x*travel,ry=y+v*k+dir.y*travel
    const ax=clip(rx,edge),ay=clip(ry,edge),d=Math.max(1,Math.hypot(tx-ax,ty-ay))
    let danger=0
    for(const q of rounds){
      if(!q.known||(q.x-x)**2+(q.y-y)**2>490**2)continue
      const factor=Math.min(1,18/Math.max(1,Math.hypot(q.u,q.v)))
      let risk=0
      for(let t=3;t<h;t+=3){
        const r=coast(t),flight=r+factor*(t-r),step=speed*(t-2-coast(t-2))
        const ex=q.x+flight*q.u-x-u*r-dir.x*step,ey=q.y+flight*q.v-y-v*r-dir.y*step
        risk=Math.max(risk,1-(ex*ex+ey*ey)/64**2)
      }
      danger+=risk
    }
    let exit=-Infinity
    const angle=Math.atan2(ty-ay,tx-ax)
    for(const side of [-1,1]){
      const ex=ax+side*(-Math.sin(angle))*speed*h,ey=ay+side*Math.cos(angle)*speed*h
      const opening=edge-Math.max(Math.abs(ex),Math.abs(ey))
      exit=Math.max(exit,Math.min(165,opening)/165)
    }
    const align=(dir.x*base.dx+dir.y*base.dy)
    const lateral=(dir.x*(ty-ay)-dir.y*(tx-ax))/d
    const score=p.trust*align-p.hold*Math.abs(d-p.range)/145-p.wall*Math.max(0,Math.abs(rx)-edge+60,Math.abs(ry)-edge+60)/72+
      p.escape*exit+p.spin*lateral+p.cross*Math.abs(lateral)-p.walk*danger
    if(score>best){best=score;pick=dir}
  }
  return pick
}

export function createQuay({build,quay},side){
  if(build.tank!==52)throw Error('Quay requires Factory')
  const p={...defaults,...quay},period=Math.ceil(15*.914**build.stats[1])
  const base=createCitadel({build,citadel:{pressure:.05,volley:10,guard:0,...p.base}},side)
  const speed=10*accel(build.stats[0]),edge=side*z/2
  let first,prev,prior=[],action,last,serial=0,irregular=false
  return f=>{
    if(!f?.alive)return {}
    if(f.tick===prev?.tick)return action
    const ordinary=base(f),{tick}=f,t=tick-(first??=tick),dt=prev?tick-prev.tick:1
    const x=f.gridX*scale,y=f.gridY*scale,u=prev?(x-prev.x)/dt:0,v=prev?(y-prev.y)/dt:0
    prev={x,y,tick}
    if(dt>1)irregular=true
    if(p.fallback&&irregular)return action=ordinary
    const group=[],pellets=[],rounds=[],row=[]
    let body
    for(const o of f.entities){
      if(o.self||o.sides!==1||o.color!==15&&o.color!==2)continue
      const q={x:x+o.x*scale,y:y+o.y*scale,u:0,v:0,r:o.radius,birth:t,friend:o.color===2}
      if(q.friend){
        if(o.radius===16)group.push(q)
        else if(o.radius===8)pellets.push(q)
        else continue
      }else if(silhouette(o,scale)==='body'){body=q;continue}
      else if(o.radius===9||o.radius===13)rounds.push(q)
      else continue
      row.push(q)
    }
    associate(row,prior,dt);prior=row
    for(const q of group)q.sign??=serial++%2?1:-1
    observeShots(group,pellets,t,period)
    if(!body)return action=ordinary
    if(last&&t-last.birth<=6){
      const h=t-last.birth,w=1-(1-p.smooth)**h
      body.u=last.u+w*((body.x-last.x)/h-last.u)
      body.v=last.v+w*((body.y-last.y)/h-last.v)
    }
    last=body
    const state={x,y,u,v,body,group,rounds,t,period,edge,speed}
    const move=p.walk?motion(state,p,ordinary):ordinary
    const command=irregular&&p.timing?{...p,...p.timing}:p
    const aim=command.aim&&group.length?cursor(state,command,ordinary):ordinary
    return action={dx:move.dx,dy:move.dy,aimX:aim.aimX,aimY:aim.aimY,fire:true}
  }
}
