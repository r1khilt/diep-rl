import {silhouette} from '../guidance.js'
import {types,size} from '../builds.js'

// Factory has a square body. Ignore every setting below until the
// corresponding red square is seen. One fixed opponent per endgame.
export function response(build,side,flank,create){
  const {box,...p}=flank,ordinary=create({build,flank:p},side)
  const {continuous=false,calibrated=false,guard=0,priority=0,gain=.85,...change}=box
  const scale=1/types[build.tank].fieldFactor
  const observed=o=>!o.self&&o.color===15&&o.sides===4&&
    (silhouette(o,scale)==='box'||calibrated&&o.radius===Math.round(size*32.5*Math.SQRT2/50/scale))
  let engage,prior=[],prev,action
  return f=>{
    if(!f?.alive)return {}
    if(f.tick===prev?.tick)return action
    if(!engage){
      if(!f.entities.some(observed))return ordinary(f)
      engage=continuous?ordinary:create({build,flank:{...p,...change}},side)
    }
    // Normalize the observed 27-pixel Factory body for the old Wild
    // recognizer without changing the delivered frame.
    const frame=calibrated?{...f,entities:f.entities.map(o=>observed(o)?{...o,radius:Math.round(size*.9/scale)}:o)}:f
    const base=engage(frame)
    if(!guard)return base
    const x=f.gridX*scale,y=f.gridY*scale,dt=prev?f.tick-prev.tick:1
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    prev={tick:f.tick,x,y}
    let target,highest=0
    const units=[]
    for(const o of f.entities){
      if(o.color!==15||o.self||o.sides!==1||o.radius!==Math.round(size*21*1.2/50/scale))continue
      const a=x+o.x*scale,b=y+o.y*scale,q={a,b,vx:0,vy:0}
      let distance=(dt*23)**2,match
      for(const m of prior){
        const e=(m.a+dt*m.vx-a)**2+(m.b+dt*m.vy-b)**2
        if(!m.used&&e<distance){distance=e;match=m}
      }
      if(match){
        match.used=true
        q.vx=(a-match.a)/dt;q.vy=(b-match.b)/dt
      }
      units.push(q)
      const r=Math.max(1,Math.hypot(a-x,b-y)),close=((a-x)*(ux-q.vx)+(b-y)*(uy-q.vy))/r
      const risk=guard-r+close*priority
      if(risk>highest){highest=risk;target=q}
    }
    prior=units
    if(!target)return action=base
    const a=target.a-x,b=target.b-y,r=Math.hypot(a,b),delay=dt>1?4:2
    const h=(delay+Math.max(0,(r-100)/23))*gain
    const angle=Math.atan2(b+h*target.vy-uy*(delay-1),a+h*target.vx-ux*(delay-1))
    return action={...base,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
  }
}
