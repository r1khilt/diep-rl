import {z} from '../builds.js'
import {coast} from '../ripple/lanes.js'
const cruise=41*z

// Invert the distance integral across the observed gap to recover the
// current speed. A displacement over two ticks is not a one-tick velocity.
export function endSpeed(mean,dt){
  return cruise+(mean-cruise)*dt*.9**dt/coast[dt]
}

export function tracks(f,previous,dt,body,p){
  const now=[],edges=[]
  if(!Number.isInteger(dt)||dt<1||dt>5)previous=[]
  for(const o of f.entities){
    if(o.self||o.sides!==1||o.radius!==10&&o.radius!==14||o.color!==2&&o.color!==15||o.x**2+o.y**2>715**2)continue
    const ally=o.color===2,power=o.radius===14?1:.6
    const q={ally,power,left:power,r:o.radius,x:o.x+f.gridX,y:o.y+f.gridY,ax:o.x,ay:o.y,u:0,v:0}
    now.push(q)
    for(const old of previous){
      if(old.ally!==ally||old.r!==q.r)continue
      const a=q.x-old.x,b=q.y-old.y,m=Math.hypot(a,b)/dt
      if(m<10||m>36)continue
      const prior=Math.hypot(old.u,old.v)
      const step=prior?coast[dt]+(dt-coast[dt])*cruise/prior:0
      const cost=prior?(a-old.u*step)**2+(b-old.v*step)**2:50+(m-29)**2
      if(cost<150*dt)edges.push({q,old,a,b,m,cost})
    }
  }
  edges.sort((a,b)=>a.cost-b.cost)
  for(const {q,old,a,b,m} of edges){
    if(q.paired||old.used)continue
    q.paired=old.used=true
    const scale=endSpeed(m,dt)/(dt*m)
    q.u=a*scale
    q.v=b*scale
    // Contacts before the current observation have already occurred.
    // Never debit a future collision twice if its target remains visible.
    const carried=old.bank?.[dt-1]??q.power
    q.left=Math.max(.1*q.power,carried)
  }
  if(p.fresh)for(const q of now){
    if(q.paired)continue
    const x=q.ax-(q.ally?0:body.rx),y=q.ay-(q.ally?0:body.ry)
    const r=Math.hypot(x,y)
    if(r<37||r>108)continue
    const ux=q.ally?body.ux:body.vx,uy=q.ally?body.uy:body.vy
    const age=r>74?2:1
    const a=x+age*ux,b=y+age*uy,v=(age===1?32.6:31.1)/Math.max(1,Math.hypot(a,b))
    q.u=a*v
    q.v=b*v
  }
  return now
}
