// Project rounded camera coordinates along their present bearings. No world
// state, generated opponent inputs or rollouts are used in this forecast.
import {z} from '../builds.js'
export const horizon=18
export const coast=Array.from({length:horizon+1},(_,i)=>9*(1-.9**i))
const cruise=41*z

// Relative capacity is estimated health times impact strength. A central
// pellet and a wing have the same nominal health. Contact spends the same
// capacity on both sides, capped by the weaker remaining pellet.
export function resolve(a,b,rate=.56){
  const spent=Math.min(a.left,b.left,rate*a.power*b.power)
  a.left-=spent
  b.left-=spent
  return spent
}

export function track(f,old){
  const list=[]
  for(const o of f.entities){
    if(o.self||o.sides!==1||o.radius!==10&&o.radius!==14||o.color!==15&&o.color!==2)continue
    if(o.x*o.x+o.y*o.y>710**2)continue
    const x=o.x+f.gridX,y=o.y+f.gridY,ally=o.color===2,r=o.radius,power=r===14?1:.6
    let best=Infinity,prev
    for(const q of old){
      if(q.used||q.r!==r||q.ally!==ally)continue
      const dx=x-q.x,dy=y-q.y,k=dx*dx+dy*dy
      if(k<7**2||k>39**2)continue
      const err=q.u||q.v?(dx-q.u)**2+(dy-q.v)**2:25+(Math.sqrt(k)-31)**2
      if(err<best&&err<280){best=err;prev=q}
    }
    if(prev)prev.used=true
    const u=prev?x-prev.x:0,v=prev?y-prev.y:0
    const left=prev?Math.max(.08*power,prev.carry??power):power
    list.push({x,y,r,power,left,u,v,ally,ax:o.x,ay:o.y})
  }
  return list
}

// Each projection is a closed-form function of elapsed time. Sample overlaps
// on integer camera ticks so trajectories crossing between ticks can miss.
export function forecast(list,rate=.56){
  const allies=[],foes=[]
  for(const q of list){
    const m=Math.hypot(q.u,q.v)
    if(m<6)continue
    const k=cruise/m
    q.px=new Float64Array(horizon+1)
    q.py=new Float64Array(horizon+1)
    q.bank=new Float64Array(horizon+1)
    for(let h=0;h<=horizon;h++){
      const step=coast[h]+k*(h-coast[h])
      q.px[h]=q.ax+q.u*step
      q.py[h]=q.ay+q.v*step
    }
    ;(q.ally?allies:foes).push(q)
  }
  const contacts=[]
  if(rate)for(const a of allies)for(const b of foes){
    const dx=a.ax-b.ax,dy=a.ay-b.ay,safe=(a.r+b.r)**2
    if(dx*dx+dy*dy>safe&&dx*(a.u-b.u)+dy*(a.v-b.v)>=0)continue
    for(let h=0;h<=horizon;h++){
      const x=a.px[h]-b.px[h],y=a.py[h]-b.py[h]
      if(x*x+y*y<=safe)(contacts[h]??=[]).push([a,b])
    }
  }
  for(let h=0;h<=horizon;h++){
    if(contacts[h])for(const [a,b] of contacts[h])resolve(a,b,rate)
    for(const q of list)if(q.bank){
      q.bank[h]=q.left
      if(!h)q.carry=q.left
    }
  }
  return {allies,foes}
}
