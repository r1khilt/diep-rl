import {z,accel} from '../builds.js'
import {observe} from '../vtrace/index.js'
import {recognize} from '../pulse/index.js'
import {coast,horizon,track,forecast} from './lanes.js'

export const defaults={gap:300,turn:44,drive:2.2,orbit:.9,hold:.275,follow:.1,
  margin:21,danger:8,burst:1.4,need:.35,linger:7,move:true,aim:0,rate:.56,shield:.1,warm:70,
  reserve:0,withdraw:155,guard:0}
const clamp=(v,b=1)=>Math.max(-b,Math.min(b,v))
const dirs=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,m=Math.hypot(dx,dy)||1
  return {dx,dy,x:dx/m,y:dy/m}
})

// Predict the next forward-facing pellet in this staggered fan. Preserve
// Summit's angular offset unless the opposing screen covers that direction.
export function slit(s,a,foes,p){
  const {t,group,d,ux,uy}=s
  if(!p.aim||!a.fire||d<130||d>570||![0,3,6,8,11,14].includes(t%16))return a
  const spin=Math.floor(t/8)%2?1:-1
  const tilt=spin*group*Math.PI/12
  const axis=Math.atan2(a.aimY*540,a.aimX*960)-tilt
  const power=group ? .6 : 1,r=group?10:14
  const clear=offset=>{
    const x=Math.cos(axis+offset),y=Math.sin(axis+offset)
    const spent=new Map()
    let left=power
    for(let h=2;h<=horizon&&left>0;h++){
      const distance=66-4*group+(h-2)*41*z+coast[h-2]*14.5
      if(distance>d-30)break
      const ax=x*distance+ux,ay=y*distance+uy
      for(const q of foes){
        if(q.bank[h]<=0)continue
        const dx=q.px[h]-ax,dy=q.py[h]-ay
        if(dx*dx+dy*dy<(q.r+r+2)**2){
          const paid=spent.get(q)??0
          const cost=Math.min(Math.max(0,q.bank[h]-paid),p.rate*q.power*power)
          spent.set(q,paid+cost)
          left-=cost
        }
      }
    }
    return Math.max(0,left/power)
  }
  let best=clear(0),chosen=0
  if(best===1)return a
  for(const shift of [-18,18,-35,35,-52,52]){
    const offset=clamp(shift/d,.19)
    const score=clear(offset)-(shift/70)**2/p.aim
    if(score>best){best=score;chosen=offset}
  }
  if(!chosen)return a
  return {...a,aimX:.55*Math.cos(axis+tilt+chosen),aimY:.55*960/540*Math.sin(axis+tilt+chosen)}
}

export function corridor(s,{allies,foes},p,speed){
  const {rx,ry,ux,uy,vx,vy}=s
  const risk=new Float64Array(9)
  let pressure=0,threat=0,next=Infinity
  for(const q of allies){
    let best=0
    for(let h=1;h<=horizon;h++){
      const x=q.px[h]-rx-coast[h]*vx,y=q.py[h]-ry-coast[h]*vy
      best=Math.max(best,q.bank[h]*(1-(x*x+y*y)/87**2)*(1-h/36))
    }
    pressure+=best
  }
  for(const q of foes){
    if(q.ax*q.u+q.ay*q.v>=0)continue
    const safe=34+q.r+p.margin,near=new Float64Array(9)
    let worst=0
    for(let h=1;h<=horizon;h++){
      const fx=q.px[h]-ux*coast[h],fy=q.py[h]-uy*coast[h]
      const move=h<2?0:speed*(h-2-coast[h-2]),r2=fx*fx+fy*fy
      if(r2>(move+safe*1.42)**2)continue
      const value=q.bank[h]+p.shield*(q.power-q.bank[h])
      if(r2<(safe+move)**2&&value>.23){
        next=Math.min(next,h)
        worst=Math.max(worst,value*(1-h/36))
      }
      for(let i=0;i<9;i++){
        const d=dirs[i],x=fx-d.x*move,y=fy-d.y*move
        const cost=(x*x+y*y)/(safe*safe)
        if(cost<2)near[i]=Math.max(near[i],value*(1-h/46)*(2-cost)/(.4+cost))
      }
    }
    threat+=worst
    for(let i=0;i<9;i++)risk[i]+=near[i]
  }
  return {risk,pressure,threat,next}
}

export function createRipple({build,ripple},side,pilot){
  if(build.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0')throw Error('Ripple requires the Summit build')
  const p={...defaults,...ripple},edge=side*z/2,speed=10*accel(build.stats[0])
  const watch=observe(edge),confirm=recognize()
  let first,last,action,old=[],previous,health=1,damage=-Infinity,open=-Infinity,report
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(f.tick===last)return action
    last=f.tick
    const base=pilot(f),t=f.tick-(first??=f.tick),s=watch(f,t,base),seen=confirm(f,t)
    if(f.healthFraction<health)damage=t
    health=f.healthFraction
    if(!s||!seen||s.lag||t<p.warm)return action=base
    old=track(f,previous===t-1?old:[])
    previous=t
    if(!old.some(o=>o.u||o.v))return action=base
    const field=forecast(old,p.rate)
    const a=slit(s,base,field.foes,p)
    if(!p.move)return action=a
    const {risk,pressure,threat,next}=corridor(s,field,p,speed)
    const {x,y,nx,ny,vx,vy,d}=s
    if(next>7&&pressure-threat>p.need&&health>.5&&t-damage>36)open=t
    const burst=t-open<p.linger&&next>4&&t-damage>10?p.burst:0
    const spin=Math.floor(t/p.turn)%2?1:-1
    const caution=p.reserve>0?clamp(Math.max(0,p.reserve-health)/.35):0
    const forward=burst+p.drive*clamp((d-p.gap-p.withdraw*caution)/135)-(t-damage<20 ? .5 : 0)
      -p.guard*clamp(threat-pressure)
    const slide=p.orbit*spin+.4*clamp((ny*x-nx*y)/400)
    const mx=nx*forward-ny*slide+p.follow*vx+p.hold*a.dx-.45*(x/edge)**3
    const my=ny*forward+nx*slide+p.follow*vy+p.hold*a.dy-.45*(y/edge)**3
    let best=-Infinity,pick
    for(let i=0;i<9;i++){
      const dir=dirs[i],score=dir.x*mx+dir.y*my-risk[i]*p.danger
      if(score>best){best=score;pick=dir}
    }
    if(p.collect)report={pressure,threat,next:Math.min(next,horizon+1),burst,aim:a!==base}
    return action={...a,dx:pick.dx,dy:pick.dy}
  }
  if(p.collect)act.pull=()=>{const r=report;report=undefined;return r}
  return act
}
