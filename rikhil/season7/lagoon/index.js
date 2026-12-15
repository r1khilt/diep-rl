import {flight} from '../ballast/index.js'
import {z} from '../builds.js'
import {fan} from '../prismarc/fan.js'
const clip=(x,r=1)=>Math.min(r,Math.max(-r,x))

// A slower fan arrives later. Estimate the target's lateral displacement
// over just that extra time, learning how long its velocity tends to persist.
// Each delayed label uses only the two later camera positions and the
// normal and velocity saved at prediction time. No simulator feedback.
export function persistence(){
  const queue=[]
  let cross=360,square=900,updates=0
  function observe(t,x,y){
    for(let j=queue.length-1;j>=0;j--){
      const r=queue[j]
      if(t<r.mid)continue
      if(!r.first){
        if(t-r.mid>3){queue.splice(j,1);continue}
        r.first={t,x,y}
      }
      if(t<r.end)continue
      queue.splice(j,1)
      const dt=t-r.first.t
      if(t-r.end>3||dt<2)continue
      const actual=clip(r.nx*(y-r.first.y)-r.ny*(x-r.first.x),160)
      const predicted=r.velocity*dt
      cross=.975*cross+actual*predicted
      square=.975*square+predicted*predicted
      updates++
    }
  }
  return {observe,record:r=>queue.push(r),read:()=>({factor:clip(cross/square),updates})}
}

export function createLagoon(config,side,pilot){
  const edge=side*z/2,learn=persistence(),mirror=fan()
  let first,last,prev,out,disabled=false,changed=0,hp=1,hit=-Infinity,lastLabel=-Infinity
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(last===f.tick)return out
    last=f.tick
    first??=last
    const a=out=pilot(f)
    if(disabled||mirror(f)){disabled=true;return a}
    if(hp-f.healthFraction>.015)hit=last
    hp=f.healthFraction
    const target=f.entities.find(q=>!q.self&&q.color===15&&
      ((q.radius===34&&q.sides===1)||(q.radius===31&&q.sides===4)))
    if(!target)return a
    const box=target.sides===4
    const p=config.speed!==undefined?config:config[box?'box':'round']
    if(!p)return a
    const x=f.gridX+target.x,y=f.gridY+target.y
    learn.observe(last,x,y)
    const dt=last-prev?.t,known=dt>0&&dt<=5
    const alpha=known?1-.59**dt:1
    const vx=known?prev.vx+alpha*((x-prev.x)/dt-prev.vx):0
    const vy=known?prev.vy+alpha*((y-prev.y)/dt-prev.vy):0
    prev={t:last,x,y,vx,vy}
    const d=Math.hypot(target.x,target.y)
    if(!known||d<135||!a.fire)return a
    const nx=target.x/d,ny=target.y/d
    const base=flight(d,5),h=flight(d,p.speed),extra=h-base
    const velocity=nx*vy-ny*vx
    if(last-lastLabel>=3&&extra>=3&&Math.abs(velocity)>.6){
      learn.record({mid:last+Math.round(base),end:last+Math.round(h),nx,ny,velocity})
      lastLabel=last
    }
    if(last-first<48)return a
    const factor=learn.read().factor
    let command=a
    if(p.lead){
      const deltaX=clip(x+vx*h,edge)-clip(x+vx*base,edge)
      const deltaY=clip(y+vy*h,edge)-clip(y+vy*base,edge)
      const error=Math.atan2(nx*deltaY-ny*deltaX,d+nx*deltaX+ny*deltaY)
      const angle=clip(p.lead*(p.fixed?1:factor)*error,.24)
      if(Math.abs(angle)>.003){
        const theta=Math.atan2(a.aimY*540,a.aimX*960)+angle
        command={...a,aimX:.55*Math.cos(theta),aimY:.55*960/540*Math.sin(theta)}
      }
    }
    if(p.push&&last-hit>p.rest&&hp>.42){
      const trust=1-Math.abs(factor)
      const gain=p.push*clip((d-p.range)/160)*(.5+trust)
      const mx=a.dx+gain*nx,my=a.dy+gain*ny,threshold=.383*Math.hypot(mx,my)
      const dx=Math.abs(mx)>threshold?Math.sign(mx):0,dy=Math.abs(my)>threshold?Math.sign(my):0
      if(dx!==a.dx||dy!==a.dy)command={...command,dx,dy}
    }
    if(command!==a)changed++
    return out=command
  }
  act.usage=()=>changed
  act.learning=learn.read
  return act
}
