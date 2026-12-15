// A triangle barrier with small round escorts needs a different response
// from a cloud of mobile triangles. Track only what the player can see.
import {fanClock} from '../striker/index.js'
import {z,accel} from '../builds.js'

const clamp=(x,r=1)=>Math.min(r,Math.max(-r,x))
const dirs=Array.from({length:8},(_,i)=>{
  const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0
  const n=Math.hypot(dx,dy)
  return {dx,dy,x:dx/n,y:dy/n}
})
const coast=Array.from({length:51},(_,i)=>9*(1-.9**i))
export const defaults={
  gap:195,drive:1.8,orbit:1,chase:.6,cut:0,period:5000,spin:0,center:.2,border:2,
  lead:.75,extra:2,stack:1,wing:0,avoid:1,wall:1,margin:5,horizon:21,delay:2,
  smooth:.5,push:0,sweep:0,offset:0
}

function predict(frame,old,dt){
  for(const q of frame){
    let best=(44*dt)**2,match
    for(const o of old){
      if(o.used||o.trap!==q.trap)continue
      const dist=(o.x+dt*o.u-q.x)**2+(o.y+dt*o.v-q.y)**2
      if(dist<best){best=dist;match=o}
    }
    if(!match)continue
    match.used=true
    q.u=(q.x-match.x)/dt
    q.v=(q.y-match.y)/dt
    q.known=true
  }
}
function costs(shots,x,y,ux,uy,speed,p){
  const risk=new Float64Array(8)
  for(const q of shots){
    if(!q.known)continue
    const a=q.x-x,b=q.y-y
    if(a*a+b*b>575**2||!q.trap&&a*q.u+b*q.v>=0)continue
    const r=(p.margin+(q.trap?46:44))**2
    const options=new Float64Array(8)
    const cruise=q.trap?0:Math.min(1,16/Math.max(1,Math.hypot(q.u,q.v)))
    for(let t=3;t<=p.horizon;t+=3){
      const k=coast[t],h=k+cruise*(t-k),m=Math.max(0,t-p.delay),travel=speed*(m-coast[m])
      const ax=a+q.u*h-ux*k,ay=b+q.v*h-uy*k
      if(ax*ax+ay*ay>(travel+125)**2)continue
      for(let i=0;i<8;i++){
        const d=dirs[i],z=((ax-travel*d.x)**2+(ay-travel*d.y)**2)/r
        if(z<2)options[i]=Math.max(options[i],(1-t/48)*(2-z)/(.4+z))
      }
    }
    for(let i=0;i<8;i++)risk[i]+=options[i]*(q.trap?p.wall:p.avoid)
  }
  return risk
}
export function createNettle({nettle,build},side,pilot){
  if(build.tank!==42||build.stats[1]!==7)throw Error('Nettle requires full reload Spread Shot')
  const common={...defaults,...nettle},auto={...common,...nettle.auto}
  const clock=fanClock(),edge=side*z/2,speed=10*accel(build.stats[0]),bullet=z*(20+3*build.stats[4])
  let last,first,action,target,old=[],vx=0,vy=0,round=-Infinity,barrier=-Infinity,spin,confirmed=false,previousTraps=[]
  return f=>{
    if(!f?.alive)return pilot(f)
    const {tick,gridX:x,gridY:y}=f
    if(last?.tick===tick)return action
    const base=pilot(f)
    first??=tick
    const t=tick-first,dt=last?tick-last.tick:1
    const ux=last?(x-last.x)/dt:0,uy=last?(y-last.y)/dt:0
    last={x,y,tick}
    let body,wings=0,center=false
    const shots=[]
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.x*o.x+o.y*o.y<76**2){
        if(o.radius===14)center=true
        if(o.radius===10)wings++
      }
      if(o.color!==15)continue
      if(o.sides===1&&o.radius===34)body={x:x+o.x,y:y+o.y,t}
      else if(o.sides===3&&o.radius===12||o.sides===1&&o.radius===10){
        const trap=o.sides===3
        if(trap)barrier=t
        else round=t
        shots.push({x:x+o.x,y:y+o.y,trap,u:0,v:0})
      }
    }
    const p=t-round<80?auto:common
    const {group,lag}=clock(t,dt,center,wings)
    if(body){
      if(target&&t-target.t<7){
        const h=t-target.t,w=1-(1-p.smooth)**h
        vx+=w*((body.x-target.x)/h-vx)
        vy+=w*((body.y-target.y)/h-vy)
      }else vx=vy=0
      target=body
    }
    if(p.all&&!confirmed){
      // A dying small triangle can expand to the radius of a trap for
      // one frame. Confirm its size and position over two distinct frames.
      const current=shots.filter(o=>o.trap)
      confirmed=current.some(o=>previousTraps.some(q=>(o.x-q.x)**2+(o.y-q.y)**2<(48*dt)**2))
      previousTraps=current
    }
    if(t-barrier>=80||(!confirmed&&t-round>=80)||!target||t-target.t>16)return action=base
    predict(shots,old,dt)
    old=shots
    const rx=target.x-x,ry=target.y-y,d=Math.max(1,Math.hypot(rx,ry)),nx=rx/d,ny=ry/d
    spin??=p.spin||Math.sign(ny*x-nx*y)||1
    const turn=spin*(Math.floor(t/p.period)%2?1:-1)
    const radial=clamp((d-p.gap+p.push*Math.min(1,t/400))/100)*p.drive
    const lateral=p.orbit*turn+p.cut*(nx*vy-ny*vx)/7
    const wall=q=>p.center*(q/edge)**3+p.border*Math.sign(q)*Math.max(0,(Math.abs(q)+122-edge)/122)
    const mx=nx*radial-ny*lateral+p.chase*vx/9-wall(x)
    const my=ny*radial+nx*lateral+p.chase*vy/9-wall(y)
    const danger=costs(shots,x,y,ux,uy,speed,p)
    let move,best=-Infinity
    for(let i=0;i<8;i++){
      const v=dirs[i],score=v.x*mx+v.y*my-danger[i]
      if(score>best){best=score;move=v}
    }
    let a=rx,b=ry
    const delay=lag?3:1
    for(let pass=0;pass<2;pass++){
      const r=Math.hypot(a,b)
      const lead=clamp(p.extra+delay+t-target.t+p.lead*Math.max(0,(r-65+4*group-115*(1-Math.exp(-r/275)))/bullet),40)
      a=clamp(target.x+vx*lead,edge)-x-ux*delay
      b=clamp(target.y+vy*lead,edge)-y-uy*delay
    }
    const wing=p.wing?turn*p.wing:(Math.floor(t/8)%2?1:-1)
    const line=Math.atan2(b,a)+wing*group*Math.PI/12*p.stack+turn*p.offset+p.sweep*Math.sin(t/6)
    return action={dx:move.dx,dy:move.dy,aimX:.55*Math.cos(line),aimY:.55*960/540*Math.sin(line),fire:true}
  }
}
