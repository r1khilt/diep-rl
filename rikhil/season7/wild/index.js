// A common legal-camera pilot. Coordinates use level-45 Spread Shot units
// so spacing can exploit a different class's field of view. All trajectories
// come from matching two rounded camera frames.
import {types,accel,z,size} from '../builds.js'
import {cadence} from '../pilot.js'
import {silhouette} from '../guidance.js'
const dirs=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,n=Math.hypot(dx,dy)||1
  return {dx,dy,x:dx/n,y:dy/n}
})
const coast=Array.from({length:50},(_,h)=>9*(1-.9**h))
const clamp=(v,d=1)=>Math.min(d,Math.max(-d,v))
export const defaults={
  gap:445,drive:1.7,orbit:1.2,turn:42,chase:.6,center:.1,wall:1.75,avoid:5,margin:24,
  horizon:21,lead:.55,extra:1,stack:1,drift:0,arc:0,vertical:0,strafe:0,offset:0,
  coast:70,reverse:0,spin:0,guard:0,shelter:0,finish:0,commit:0,rest:0
}
function link(row,old,dt){
  for(const q of row){
    let cost=(47*dt)**2,match
    for(const b of old){
      if(b.r!==q.r||b.used||b.kind!==q.kind)continue
      const e=(b.x+dt*b.u-q.x)**2+(b.y+dt*b.v-q.y)**2
      if(e<cost){cost=e;match=b}
    }
    if(match){
      q.u=(q.x-match.x)/dt;q.v=(q.y-match.y)/dt;match.used=true
    }
  }
}
function risks(row,p,x,y,ux,uy,drive){
  const risk=new Float64Array(9)
  for(const q of row){
    const a=q.x-x,b=q.y-y,v=Math.hypot(q.u,q.v)
    const drone=q.kind===3||q.kind===4
    if(!v&&!drone||a*a+b*b>690**2||!drone&&a*q.u+b*q.v>=0)continue
    const speed=drone?0:Math.min(1,(q.r>22?13:18)/v)
    const chase=drone?13/Math.max(1,Math.hypot(a,b)):0
    const safe=(size+q.r+p.margin)**2,penalty=new Float64Array(9)
    for(let h=3;h<=p.horizon;h+=3){
      const c=coast[h],step=c+speed*(h-c),travel=drive*(h-2-coast[h-2])
      const ax=a+q.u*step-ux*c-a*chase*(h-c)
      const ay=b+q.v*step-uy*c-b*chase*(h-c)
      if(ax*ax+ay*ay>(travel+155)**2)continue
      for(let i=0;i<9;i++){
        const w=dirs[i],e=((ax-travel*w.x)**2+(ay-travel*w.y)**2)/safe
        if(e<2)penalty[i]=Math.max(penalty[i],(1-h/48)*(2-e)/(.45+e))
      }
    }
    for(let i=0;i<9;i++)risk[i]+=penalty[i]*(q.r>=13?1.2:1)
  }
  return risk
}
export function createWild({wild,build:{tank,stats}},side){
  const p={...defaults,...wild},def=types[tank],scale=1/def.fieldFactor
  const edge=z*side/2,run=accel(stats[0])*10*def.speed
  const speed=z*(20+3*stats[4])*(def.barrels[0]?.bullet.speed??1)
  const cycle=cadence(tank,stats[1])
  const guided=[11,12,17,26,48,52].includes(tank)
  const trap=[31,33,34,35,44].includes(tank)
  let prev,start,action,last,old=[],vx=0,vy=0,sideSign,lag=false
  return f=>{
    if(!f?.alive)return {}
    if(f.tick===prev?.tick)return action
    const {tick}=f,x=f.gridX*scale,y=f.gridY*scale
    start??=tick
    const t=tick-start,dt=prev?tick-prev.tick:1
    if(dt>1)lag=true
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    prev={tick,x,y}
    let body,shield
    const row=[]
    for(const o of f.entities){
      if(o.self)continue
      const a=x+o.x*scale,b=y+o.y*scale
      if(o.color===2&&p.shelter&&o.sides===3){
        if(!shield||Math.hypot(o.x,o.y)<shield.dist)shield={x:a,y:b,dist:Math.hypot(o.x,o.y)}
      }
      if(o.color!==15)continue
      const shape=silhouette(o,scale)
      if(shape==='body'||shape==='box'){body={a,b,t};continue}
      if(o.radius*scale<=34)row.push({x:a,y:b,r:o.radius*scale,kind:o.sides,u:0,v:0})
    }
    if(body){
      const h=last?t-last.t:100
      if(h<=6){
        vx+=(1-.48**h)*((body.a-last.a)/h-vx)
        vy+=(1-.48**h)*((body.b-last.b)/h-vy)
      }else vx=vy=0
      last=body
      if(!sideSign||Math.abs(body.b-y)>270)sideSign=Math.sign(body.b-y)||1
    }
    const seen=last&&t-last.t<p.coast
    const rx=(seen?last.a:0)-x,ry=(seen?last.b:0)-y,r=Math.max(1,Math.hypot(rx,ry))
    const nx=rx/r,ny=ry/r
    const spin=p.spin||((Math.floor(t/p.turn)%2)?-1:1)
    const close=p.finish&&t>=p.finish&&f.healthFraction>.48?p.commit:0
    const radial=body?p.drive*clamp((r-p.gap+close)/120):2
    const wall=v=>p.center*(v/edge)**3+p.wall*Math.sign(v)*Math.max(0,(Math.abs(v)+115-edge)/115)
    let mx=radial*nx-spin*p.orbit*ny+(seen?p.chase*vx/9:0)
    let my=radial*ny+spin*p.orbit*nx+(seen?p.chase*vy/9:0)
    if(seen&&p.vertical){
      const dy=ry-sideSign*p.vertical
      mx+=p.strafe*spin+p.offset*clamp(rx/260)
      my+=p.drive*clamp(dy/75)
    }
    if(shield&&seen&&shield.dist<320){
      mx+=p.shelter*clamp((shield.x-x-nx*86)/95)
      my+=p.shelter*clamp((shield.y-y-ny*86)/95)
    }
    mx-=wall(x);my-=wall(y)
    link(row,old,dt)
    old=row
    const risk=risks(row,p,x,y,ux,uy,run)
    let best=-Infinity,move
    for(let i=0;i<9;i++){
      const d=dirs[i],score=d.x*mx+d.y*my-risk[i]*p.avoid
      if(score>best){best=score;move=d}
    }
    const flight=trap?Math.min(21,r/20):guided?r/speed:Math.max(0,(r-62-125*(1-Math.exp(-r/260)))/speed)
    const lead=clamp(p.lead*flight+p.extra+(lag?3:1),38)
    const future=seen?(t-last.t)+lead:0
    const leadX=clamp(x+rx+vx*future,edge)-x-ux
    const leadY=clamp(y+ry+vy*future,edge)-y-uy
    const sign=Math.floor(t/8)%2?1:-1
    const line=Math.atan2(leadY,leadX)+sign*cycle(t)*p.stack+
      p.arc*spin+p.drift*clamp((nx*vy-ny*vx)/4)/r
    let aimX=.55*Math.cos(line),aimY=.55*960/540*Math.sin(line)
    if(guided){
      aimX=clamp((leadX-ny*p.drift*spin)/scale/960)
      aimY=clamp((leadY+nx*p.drift*spin)/scale/540)
    }else if(p.reverse&&r>p.reverse){
      aimX=-aimX;aimY=-aimY
    }
    return action={dx:move.dx,dy:move.dy,aimX,aimY,fire:t>=p.rest&&(!p.guard||r<=p.guard)}
  }
}
