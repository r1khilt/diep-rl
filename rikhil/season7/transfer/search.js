// After an extended loss of contact, estimate the direction of incoming
// fire from the visible viewport edges. Retain a short-lived world-space
// destination rather than following each projectile as it passes.
const clamp=(v,r)=>Math.max(-r,Math.min(r,v))
const corners=[[-1,-1],[-1,1],[1,1],[1,-1]]
export function search(edge,after){
  let last=0,prior=[],waypoint,corner=0,until=0
  return (f,t,dt,x,y,group)=>{
    const shots=[]
    for(const o of f.entities){
      if(o.color!==15||o.self)continue
      if(o.sides===1&&o.radius===34||o.sides===4&&o.radius===31){
        last=t;prior=[];waypoint=null
        return
      }
      if(t-last<after-85||o.sides!==1||o.radius>27)continue
      if(Math.abs(o.x)>670||Math.abs(o.y)>310)
        shots.push({x:x+o.x,y:y+o.y,r:o.radius})
    }
    if(t-last<after-85)return
    let sx=0,sy=0,sum=0
    for(const q of shots){
      let cost=(42*dt)**2,match
      for(const b of prior){
        if(b.r!==q.r)continue
        const d=(b.x-q.x)**2+(b.y-q.y)**2
        if(d<cost){cost=d;match=b}
      }
      if(!match)continue
      const u=match.x-q.x,v=match.y-q.y,h=Math.hypot(u,v)
      if(h<dt*4||u*(q.x-x)+v*(q.y-y)<h*100)continue
      const weight=Math.min(1,Math.max(Math.abs(q.x-x)/960,Math.abs(q.y-y)/540))
      sx+=weight*(q.x+u*285/h)
      sy+=weight*(q.y+v*285/h)
      sum+=weight
    }
    prior=shots
    if(sum){
      const w=waypoint&&t-waypoint.t<60?.22:1
      const a=waypoint?.x??0,b=waypoint?.y??0
      waypoint={x:clamp(a+w*(sx/sum-a),edge),y:clamp(b+w*(sy/sum-b),edge),t}
    }
    if(t-last<after)return
    let tx,ty
    if(waypoint&&t-waypoint.t<165&&Math.hypot(x-waypoint.x,y-waypoint.y)>75){
      tx=waypoint.x;ty=waypoint.y
    }else{
      const r=edge*.62
      const here=corners[corner]
      if(t>=until||Math.hypot(x-r*here[0],y-r*here[1])<95){
        corner=(corner+1)%corners.length
        until=t+Math.ceil(2*r/4)
      }
      tx=r*corners[corner][0];ty=r*corners[corner][1]
    }
    const nx=tx-x,ny=ty-y,d=Math.max(1,Math.hypot(nx,ny))
    const angle=Math.atan2(ny,nx)+(Math.floor(t/8)%2?1:-1)*group*Math.PI/12
    return {dx:Math.abs(nx)/d>.38?Math.sign(nx):0,dy:Math.abs(ny)/d>.38?Math.sign(ny):0,
      aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle),fire:true}
  }
}
