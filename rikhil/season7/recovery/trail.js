// Track trail direction using only reported screen coordinates. Incoming
// projectiles move across the grid even if the observer is stationary.
const clamp=(v,r)=>Math.min(r,Math.max(-r,v))
export function trail(edge,p){
  let old=[],waypoint,until=-1,goal,lastSeen=0,prior,visited=0
  let hinted=false,plume=false
  // Scan in alternating vertical strips. Horizontal camera coverage is
  // wider, so a vertical crossing covers a larger fraction of the map.
  const strips=[[0,-1],[0,1],[1,1],[1,-1],[-1,-1],[-1,1],[0,-1],[1,0],[-1,0]]
  return (t,dt,x,y,body,objects,group)=>{
    if(body){
      lastSeen=t
      prior={x:x+body.x,y:y+body.y,t}
      waypoint=null
      goal=null
      old=[]
      return
    }
    let weight=0,sx=0,sy=0
    const current=[]
    for(const o of objects){
      if(o.sides===1&&o.radius===8)plume=true
      const trap=o.sides===3&&o.radius===12
      if(p.trapsOnly&&!trap)continue
      if(!trap&&!(o.sides===1&&(o.radius===24||o.radius===33||o.radius===18)))continue
      const q={x:x+o.x,y:y+o.y,r:o.radius}
      current.push(q)
      hinted=true
      let score=(dt*42)**2,match
      for(const v of old){
        if(v.r!==q.r||v.used)continue
        const d=(q.x-v.x)**2+(q.y-v.y)**2
        if(d<score){match=v;score=d}
      }
      let ax=q.x,ay=q.y,w=.2
      if(match){
        match.used=true
        const u=match.x-q.x,v=match.y-q.y,h=Math.hypot(u,v)
        if(h>dt*2&&u*o.x+v*o.y>h*130){
          const r=trap?130:315
          ax+=u*r/h
          ay+=v*r/h
          w=2
        }else continue
      }else if(!trap)continue
      sx+=ax*w;sy+=ay*w;weight+=w
    }
    old=current
    if(weight)waypoint={x:clamp(sx/weight,edge),y:clamp(sy/weight,edge),t}
    if(p.keepPlume&&plume)return
    if(t-lastSeen<(hinted||prior?p.after:p.blind))return
    let focus
    if(waypoint&&t-waypoint.t<p.memory&&Math.hypot(x-waypoint.x,y-waypoint.y)>95)focus=waypoint
    else if(p.trapsOnly)return
    else if(prior&&t-prior.t<p.memory&&Math.hypot(x-prior.x,y-prior.y)>95)focus=prior
    if(!focus){
      if(!goal||t>=until||Math.hypot(x-goal.x,y-goal.y)<108){
        const point=strips[(p.start+visited++)%strips.length]
        goal={x:point[0]*p.width*edge,y:point[1]*p.height*edge}
        until=t+Math.ceil(Math.hypot(x-goal.x,y-goal.y)/4.6)+32
      }
      focus=goal
    }
    const a=focus.x-x,b=focus.y-y,d=Math.max(1,Math.hypot(a,b))
    const angle=Math.atan2(b,a)+(Math.floor(t/8)%2?1:-1)*group*Math.PI/12
    return {dx:Math.abs(a)>.4*d?Math.sign(a):0,dy:Math.abs(b)>.4*d?Math.sign(b):0,
      aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle),fire:true}
  }
}
