// A moving trap slows down quickly. A stationary trap can persist for
// hundreds of frames. Match in absolute grid coordinates after camera
// motion, including zero displacement. These are all rounded sightings.
export function traps(){
  let old=[],target,confirmed=false,gun=false,escort=false
  let gapped=0,full=0,turn=0
  return (f,l,edge)=>{
    const {x,y,t,dt}=l
    if(dt===1)full++
    if(dt>1)gapped++
    const shots=[]
    let body
    for(const q of f.entities){
      if(q.self||q.color!==15)continue
      if(q.sides===1&&q.radius===34){body=q;continue}
      // Ordinary, Tri-, Over- and Auto Trapper share this silhouette.
      // The larger Gunner Trapper has a dedicated response elsewhere.
      if(q.sides===3&&q.radius===12)confirmed=true
      if(q.sides===3&&q.radius===14)escort=true
      if(q.sides===1&&q.radius<16)gun=true
      if(q.sides!==3&&(q.sides!==1||q.radius>=17))continue
      shots.push({x:x+q.x,y:y+q.y,r:q.radius,sides:q.sides,u:0,v:0,steps:0})
    }
    if(!confirmed)return
    for(const q of shots){
      let winner,loss=1e8
      for(const p of old){
        if(p.used||p.sides!==q.sides||p.r!==q.r)continue
        const drag=q.sides===3&&q.r===12?9*(1-.9**dt):dt
        const miss=(q.x-p.x-drag*p.u)**2+(q.y-p.y-drag*p.v)**2
        if(miss<loss){loss=miss;winner=p}
      }
      const p=winner
      if(!dt||dt>12||!p||loss>((p.steps?9:26)*dt+3)**2)continue
      p.used=true
      const w=p.steps?.25:0
      q.u=(q.x-p.x)/dt*(1-w)+w*p.u
      q.v=(q.y-p.y)/dt*(1-w)+w*p.v
      q.steps=p.steps+1
    }
    old=shots
    if(!body)return
    const X=x+body.x,Y=y+body.y,h=t-target?.t
    const w=h>0&&h<=8?.6**h:0
    const vx=w?w*target.vx+(1-w)*(X-target.x)/h:0
    const vy=w?w*target.vy+(1-w)*(Y-target.y)/h:0
    turn=w?Math.hypot(vx-target.vx,vy-target.vy):0
    target={x:X,y:Y,t,vx,vy}
    const d=Math.max(1,Math.hypot(body.x,body.y)),nx=body.x/d,ny=body.y/d
    const mines=shots.filter(q=>q.sides===3&&q.r===12)
    let left=0,right=0,blocked=0
    for(const q of mines){
      const u=q.x-x,v=q.y-y,on=u*nx+v*ny,off=v*nx-u*ny
      if(on<0||on>d+80)continue
      const mass=Math.max(0,1-Math.abs(off)/240)
      if(off>=0)left+=mass
      else right+=mass
      if(Math.abs(off)<50)blocked++
    }
    return {...l,shots,age:0,turn,edge,gapped,full,nx,ny,vx,vy,d,left,right,blocked,
      count:mines.length,gun,escort,target}
  }
}
