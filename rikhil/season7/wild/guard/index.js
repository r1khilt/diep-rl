// Only switch after seeing a large moving hub and its small escorts.
// The original controller keeps all of its own observation history.
import {z,accel} from '../../builds.js'
import {calibrator,groupAt} from '../../phase/lock.js'
const dirs=Array.from({length:8},(_,i)=>{
  const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0
  const n=Math.hypot(dx,dy)
  return {dx,dy,x:dx/n,y:dy/n}
})
const coast=Array.from({length:41},(_,i)=>9*(1-.9**i))
const clamp=(v,k=1)=>Math.min(k,Math.max(-k,v))
export const defaults={
  gap:130,drive:2.5,orbit:.52,turn:48,chase:.9,center:.1,wall:1,
  avoid:3,margin:12,horizon:19,pellet:.04,forecast:.1,aim:0,guard:270,
  lead:.55,stack:1.04,coast:100,replace:24,focus:.14
}
export function link(row,old,dt){
  for(const q of row){
    let match,best=(47*dt)**2
    for(const b of old){
      if(q.r!==b.r||b.used)continue
      const e=(b.x+b.u*dt-q.x)**2+(b.y+b.v*dt-q.y)**2
      if(e<best){best=e;match=b}
    }
    if(!match)continue
    match.used=true
    q.u=(q.x-match.x)/dt
    q.v=(q.y-match.y)/dt
    if(q.r===24){q.axis=match.axis;q.born=match.born}
  }
}
export function identify(hubs,pellets,t){
  let confirmed=false
  for(const q of hubs){
    for(const a of pellets){
      const dx=a.x-q.x,dy=a.y-q.y,r=dx*dx+dy*dy
      if(r<21**2||r>52**2)continue
      for(const b of pellets){
        if(a===b||(b.x-q.x+dx)**2+(b.y-q.y+dy)**2>20**2)continue
        q.axis=Math.atan2(dy,dx)
        q.born=t
        confirmed=true
        break
      }
      if(q.born===t)break
    }
  }
  return confirmed
}
function cost(row,x,y,ux,uy,t,speed,p,delay){
  const risk=new Float64Array(8)
  for(const q of row){
    const dx=q.x-x,dy=q.y-y,v=Math.hypot(q.u,q.v)
    if(v<3||dx*dx+dy*dy>540**2)continue
    const hub=q.r===24
    const weight=hub?1:p.pellet
    if(!weight||!hub&&q.u*dx+q.v*dy>=0)continue
    const rate=Math.min(1,(hub?8.8:19)/v)
    const safe=(34+q.r+p.margin)**2
    const path=new Float64Array(8)
    for(let h=3;h<=p.horizon;h+=3){
      const k=coast[h],step=k+(h-k)*rate,m=Math.max(0,h-delay)
      const travel=speed*(m-coast[m])
      const a=dx+q.u*step-ux*k,b=dy+q.v*step-uy*k
      if(a*a+b*b>(travel+220)**2)continue
      // A recent opposite pair marks the rotating axis modulo pi.
      // Forecast the centerline of the next few short-lived sprays.
      const age=q.born===undefined?99:t-q.born
      const axis=age<14&&p.forecast?q.axis+.1*(age+h-3):null
      const c=axis!==null?Math.cos(axis):0,s=axis!==null?Math.sin(axis):0
      for(let i=0;i<8;i++){
        const d=dirs[i],u=a-d.x*travel,v=b-d.y*travel
        const e=(u*u+v*v)/safe
        let penalty=e<2?(2-e)/(.45+e):0
        if(axis!==null&&Math.abs(c*u+s*v)<173)
          penalty+=p.forecast*Math.max(0,1-((c*v-s*u)/54)**2)
        path[i]=Math.max(path[i],penalty*(1-h/46))
      }
    }
    for(let i=0;i<8;i++)risk[i]+=weight*path[i]
  }
  return risk
}
export function createGuard({guard,build},side,pilot){
  if(build.tank!==42||build.stats[1]!==7)throw Error('Guard requires full reload Spread Shot')
  const p={...defaults,...guard},clock=calibrator(),edge=z*side/2
  const run=10*accel(build.stats[0]),speed=z*(20+build.stats[4]*3)
  let opening,regular=true
  let prev,first,action,old=[],target,detected=-Infinity,hint,vx=0,vy=0
  return f=>{
    if(!f?.alive)return pilot(f)
    if(f.tick===prev?.tick)return action
    const base=pilot(f)
    const {gridX:x,gridY:y,tick}=f
    first??=tick
    const t=tick-first,dt=prev?tick-prev.tick:1
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    prev={tick,x,y}
    const hubs=[],pellets=[],ours=[]
    let body
    for(const o of f.entities){
      if(o.self||o.sides!==1)continue
      if(o.color===2&&o.x*o.x+o.y*o.y<73**2)ours.push(o)
      if(o.color!==15)continue
      if(o.radius===34)body={x:x+o.x,y:y+o.y,t}
      else if(o.radius===24||o.radius===9){
        const q={x:x+o.x,y:y+o.y,u:0,v:0,r:o.radius}
        if(o.radius===24)hubs.push(q)
        else pellets.push(q)
      }
    }
    let state=clock.observe(t,ours),settings=p
    // The old clock used two ticks on every regular stream. Estimate
    // command-to-emission delay from the first visible central round.
    if(p.resync){
      if(dt!==1)regular=false
      if(regular&&opening===undefined&&t>=2&&t<=10&&ours.some(o=>o.radius===14))opening=t
      if(regular&&opening>2){
        if(p.resync.disable)return action=clock.remember(t,base)
        state={...state,delay:opening}
        settings={...p,...p.resync}
        if(p.resync.long&&opening>=5)Object.assign(settings,p.resync.long)
      }
    }
    if(body){
      const h=target?t-target.t:Infinity
      if(h<7){
        vx+=(1-.5**h)*((body.x-target.x)/h-vx)
        vy+=(1-.5**h)*((body.y-target.y)/h-vy)
      }else vx=vy=0
      target=body
    }
    const row=hubs.concat(pellets)
    link(row,old,dt)
    old=row
    if(identify(hubs,pellets,t))detected=t
    if(t-detected>140)return action=clock.remember(t,base)
    let nearest,dist=Infinity
    for(const q of hubs){
      const dx=q.x-x,dy=q.y-y,v=Math.hypot(q.u,q.v),d=Math.hypot(dx,dy)
      if(dx*q.u+dy*q.v>=0||v<4)continue
      if(d<dist){dist=d;nearest=q}
      if(d>220||!hint)hint={x:clamp(q.x-q.u*370/v,edge),y:clamp(q.y-q.v*370/v,edge),t}
    }
    const known=target&&t-target.t<=p.coast
    const goal=known?target:hint&&t-hint.t<100?hint:target
    if(!goal)return action=clock.remember(t,base)
    const age=t-goal.t
    const rx=goal.x-x,ry=goal.y-y,d=Math.max(1,Math.hypot(rx,ry)),nx=rx/d,ny=ry/d
    const spin=Math.floor(t/settings.turn)%2?1:-1
    const radial=body?settings.drive*clamp((d-settings.gap)/120):settings.drive
    const border=v=>settings.center*(v/edge)**3+settings.wall*Math.sign(v)*Math.max(0,(Math.abs(v)+105-edge)/105)
    const mx=radial*nx-settings.orbit*ny*spin+(known?settings.chase*vx/9:0)-border(x)
    const my=radial*ny+settings.orbit*nx*spin+(known?settings.chase*vy/9:0)-border(y)
    const delay=state.delay
    const risk=cost(row,x,y,ux,uy,t,run,settings,Math.round(delay))
    let move,best=-Infinity
    for(let i=0;i<8;i++){
      const u=dirs[i],score=mx*u.x+my*u.y-settings.avoid*risk[i]
      if(score>best){best=score;move=u}
    }
    const group=groupAt(state,t,{center:1})
    const lead=known&&age<settings.replace?Math.min(32,age+delay+(settings.extra??0)+settings.lead*Math.max(0,(d-150)/speed)):0
    let ax=clamp(goal.x+lead*vx,edge)-x-ux*(delay-1)*(settings.self??1)
    let ay=clamp(goal.y+lead*vy,edge)-y-uy*(delay-1)*(settings.self??1)
    if(nearest&&dist<settings.guard&&(settings.aim===2||settings.aim===1&&group===0||settings.aim===3&&!body)){
      const h=delay+(dist-58)/32
      ax=nearest.x+nearest.u*h-x-ux*(delay-1)*(settings.self??1)
      ay=nearest.y+nearest.v*h-y-uy*(delay-1)*(settings.self??1)
    }
    const wing=Math.floor(t/8)%2?1:-1
    const line=Math.atan2(ay,ax)+wing*group*Math.PI/12*settings.stack
    return action=clock.remember(t,{dx:move.dx,dy:move.dy,aimX:.55*Math.cos(line),aimY:.55*960/540*Math.sin(line),fire:true})
  }
}
