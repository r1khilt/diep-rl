import {lagFilter,slots} from '../drift/filter.js'

// When the body is outside the camera, intercept the wave itself.
// Require simultaneous slow r17 and r9 evidence before first body sighting.
export function scout(){
  const lag=lagFilter()
  let previous=[],round=false
  return (f,s,p,base)=>{
    const l=lag.observe(f)
    const {x,y,dt,c,ux,uy}=l
    const row=[]
    let pellet=false
    for(const o of f.entities){
      if(o.self||o.color!==15||o.sides!==1)continue
      if(o.radius===34)round=true
      if(o.radius===9)pellet=true
      if(o.radius!==17)continue
      const q={x:o.x+x,y:o.y+y,u:0,v:0,steps:0}
      let best=14**2,prev
      if(dt>0&&dt<6)for(const b of previous){
        if(b.used)continue
        const du=(q.x-b.x)/dt,dv=(q.y-b.y)/dt
        const e=(du-b.u)**2+(dv-b.v)**2
        if(e<best&&du*du+dv*dv<14**2){best=e;prev=b}
      }
      if(prev){
        prev.used=true
        q.u=(q.x-prev.x)/dt;q.v=(q.y-prev.y)/dt
        q.steps=prev.steps+1
      }
      row.push(q)
    }
    previous=row
    const breach=s&&p.depth&&s.d>p.depth&&row.some(q=>Math.hypot(q.x-x,q.y-y)<p.reach)
    if(round||s&&s.age<p.age&&!breach||!s&&(!pellet||!row.some(q=>q.steps>=3))||!row.length)return lag.remember(l,base)
    const fixed=c.half?(c.offset===2?2.5:4.5):c.jitter?l.mean:2
    const {g,h}=slots(l,{fixed,width:c.jitter?1.55:.78,center:1.25})[0]??{g:0,h:fixed}
    let best=Infinity,angle,dir
    for(const q of row){
      const dx=q.x-x,dy=q.y-y,r=Math.hypot(dx,dy)
      const t=h+p.lead*Math.max(0,(r-100)/18)
      const px=dx+t*q.u-ux*(h-1),py=dy+t*q.v-uy*(h-1)
      const value=Math.hypot(px,py)+.4*r
      if(value<best){
        best=value
        dir=Math.atan2(py,px)
        angle=dir+(Math.floor(l.t/8)%2?1:-1)*g*Math.PI/12
      }
    }
    const a={...base,fire:true,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
    if(p.move){
      const theta=dir+(p.move===2?Math.PI/2:0)
      a.dx=Math.round(Math.cos(theta))*Math.sign(p.move)
      a.dy=Math.round(Math.sin(theta))*Math.sign(p.move)
    }
    return lag.remember(l,a)
  }
}
