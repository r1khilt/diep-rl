// Spread Shot override, activated only after both a square body and a
// round Factory minion have been observed. A Necromancer is square too.
import {fanClock} from '../striker/index.js'
import {z,accel} from '../builds.js'

export const defaults={
  gap:96,chase:.68,cut:0,orbit:0,smooth:.49,lead:.62,extra:2,stack:1,
  guard:0,front:.55,minLead:1,offhand:1,strafe:.15,avoid:.1,margin:3,horizon:14,
  delay:2,fuzz:0,sync:0,offset:0
}
const clamp=(v,r=1)=>Math.max(-r,Math.min(r,v))
const length=(a,b)=>Math.sqrt(a*a+b*b)
const coast=Array.from({length:61},(_,t)=>9*(1-.9**t))
const dirs=Array.from({length:8},(_,k)=>{
  const x=Math.round(Math.cos(k*Math.PI/4)),y=Math.round(Math.sin(k*Math.PI/4)),d=length(x,y)
  return [x||0,y||0,x/d,y/d]
})
function link(objects,old,dt){
  for(const q of objects){
    let best=(dt*(q.minion?26:42))**2,last
    for(const b of old){
      if(b.used||b.minion!==q.minion)continue
      const cost=(b.x+dt*b.u-q.x)**2+(b.y+dt*b.v-q.y)**2
      if(cost<best){best=cost;last=b}
    }
    if(!last)continue
    last.used=true
    q.u=(q.x-last.x)/dt;q.v=(q.y-last.y)/dt
    q.known=true
  }
}

// Estimate a common firing cycle from newly seen rounds at a turret.
// A missed frame is tolerated. With no fresh emission there is no juke.
function cadence(){
  let last=-100,cycle=8,spin=1
  return (shots,t,p)=>{
    for(const q of shots){
      if(q.minion||q.known||t-last<6)continue
      if(!shots.some(m=>m.minion&&(m.x-q.x)**2+(m.y-q.y)**2<43**2))continue
      if(t-last<=11)cycle=clamp(t-last-8,1)+8
      last=t
      spin=-spin
    }
    return t-last<cycle+3?spin*p.sync*Math.cos((t-last+p.offset)*Math.PI/cycle):0
  }
}

function steer(p,t,shots,speed,x,y,ux,uy,rx,ry,vx,vy,d,juke){
  const nx=rx/d,ny=ry/d
  const drive=clamp((d-p.gap)/100),spin=Math.floor(t/35)%2?1:-1
  const lateral=p.orbit*spin+p.cut*(nx*vy-ny*vx)/7+juke
  const mx=nx*drive-ny*lateral+p.chase*vx/9
  const my=ny*drive+nx*lateral+p.chase*vy/9
  const danger=new Float64Array(8)
  for(const q of shots){
    if(!q.known)continue
    const a=q.x-x,b=q.y-y
    if(a*a+b*b>480**2)continue
    if(!q.minion&&a*q.u+b*q.v>=0)continue
    const safe=(q.minion?51+p.margin:43+p.margin)**2
    const cost=new Float64Array(8)
    const cruise=Math.min(1,14.5/Math.max(1,length(q.u,q.v)))
    for(let j=3;j<=p.horizon;j+=2){
      const k=coast[j],h=k+(j-k)*cruise,thrust=speed*(j-1-coast[j-1])
      const cx=a+q.u*h-ux*k,cy=b+q.v*h-uy*k
      if(cx*cx+cy*cy>(thrust+120)**2)continue
      for(let i=0;i<8;i++){
        const u=dirs[i]
        const r=((cx-thrust*u[2])**2+(cy-thrust*u[3])**2)/safe
        if(r<2)cost[i]=Math.max(cost[i],(2-r)*(1-j/45)/(r+.45))
      }
    }
    for(let i=0;i<8;i++)danger[i]+=(q.minion?p.strafe:p.avoid)*cost[i]
  }
  let best=-Infinity,move
  for(let i=0;i<8;i++){
    const u=dirs[i],score=mx*u[2]+my*u[3]-danger[i]
    if(score>best){move=u;best=score}
  }
  return move
}

export function createCrush({crush,build},side,pilot){
  if(build.tank!==42||build.stats[1]!==7)throw Error('Crush requires Spread Shot with full reload')
  const base={...defaults,...crush},delayed={...base,...crush.lag}
  if(side>3200&&crush.space)Object.assign(base,crush.space)
  const edge=side*z/2,speed=10*accel(build.stats[0]),shotSpeed=z*(20+3*build.stats[4])
  const clock=fanClock(),wave=cadence()
  let first,prev,target,action,vx=0,vy=0,old=[],factory=false,lag=false
  let hint,roundBody=false,seenPellet=false,centerAt
  return f=>{
    if(!f?.alive)return pilot(f)
    const {tick,gridX:x,gridY:y}=f
    if(prev?.tick===tick)return action
    const ordinary=pilot(f)
    first??=tick
    const t=tick-first,dt=prev?tick-prev.tick:1
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    prev={tick,x,y}
    if(dt>1)lag=true
    const p=lag?delayed:base
    let center=false,wings=0,body
    const shots=[]
    for(const o of f.entities){
      if(o.self)continue
      if(o.color===2&&o.x*o.x+o.y*o.y<76**2){
        if(o.radius===14)center=true
        if(o.radius===10)wings++
      }
      if(o.color!==15)continue
      if(o.sides===1&&o.radius===34)roundBody=true
      if(o.sides===1&&o.radius===9)seenPellet=true
      if(o.sides===4&&o.radius===31)body={x:x+o.x,y:y+o.y,t}
      if(o.sides===1&&(o.radius===17||o.radius===9))
        shots.push({x:x+o.x,y:y+o.y,u:0,v:0,minion:o.radius===17,known:false})
    }
    let {group}=clock(t,dt,center,wings)
    if(center)centerAt=t
    if(p.phase!==undefined&&lag&&centerAt!==undefined){
      const phase=(t-centerAt+4+p.phase+16)%16
      const slot=phase<1.5||phase>=15?0:phase<4.5?1:phase<7?2:phase<9.5?3:phase<12.5?4:5
      group=slot
      if(p.interpolate&&phase<14.5){
        group+=(Math.min(5,phase*6/16)-slot)*p.interpolate
      }
    }
    if(body){
      if(target&&t-target.t<=6){
        const k=t-target.t,w=1-(1-p.smooth)**k
        vx+=w*((body.x-target.x)/k-vx);vy+=w*((body.y-target.y)/k-vy)
      }else vx=vy=0
      target=body
    }
    if(!factory&&target&&shots.some(q=>q.minion))factory=true
    if(!factory&&!p.search)return action=ordinary
    link(shots,old,dt)
    old=shots
    // A Factory can see above and below our shorter viewport. A stable
    // round minion plus its smaller projectile distinguishes this from
    // a Predator shell or a growing death animation. Remember the edge
    // where it appeared and close that way to bring the body into view.
    if(!factory&&p.search&&!roundBody){
      for(const q of shots){
        if(!q.minion)continue
        hint??={x:q.x,y:q.y,dx:q.x-x,dy:q.y-y}
        if(q.known&&seenPellet&&q.u*q.u+q.v*q.v<14**2)factory=true
      }
    }
    if(!factory)return action=ordinary
    if(!body&&(!target||t-target.t>8)){
      if(!p.search)return action=ordinary
      const tx=target?target.x+vx*10:hint.x+.4*hint.dx
      const ty=target?target.y+vy*10:hint.y+.4*hint.dy
      const dx=tx-x,dy=ty-y,r=length(dx,dy)
      if(r<90)return action=ordinary
      const move=dirs.reduce((a,b)=>dx*a[2]+dy*a[3]>dx*b[2]+dy*b[3]?a:b)
      let near=Infinity,ax=dx,ay=dy
      for(const q of shots)if(q.minion){
        const a=q.x-x,b=q.y-y,h=length(a,b)
        if(h>=near)continue
        const tau=2+Math.max(0,(h-120)/20)
        ax=a+q.u*tau;ay=b+q.v*tau;near=h
      }
      const angle=Math.atan2(ay,ax)+group*Math.PI/12
      return action={dx:move[0],dy:move[1],aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle),fire:true}
    }
    const rx=target.x-x+vx*(t-target.t),ry=target.y-y+vy*(t-target.t)
    const d=Math.max(1,length(rx,ry))
    const [dx,dy]=steer(p,t,shots,speed,x,y,ux,uy,rx,ry,vx,vy,d,p.sync?wave(shots,t,p):0)
    const muzzle=65-group*4,delay=lag?p.delay:0
    let ax=rx,ay=ry
    for(let i=0;i<3;i++){
      const h=length(ax,ay)
      const travel=2+Math.max(0,(h-muzzle-115*(1-Math.exp(-h/275)))/shotSpeed)
      const lead=clamp(travel*p.lead+p.extra+delay,50)
      ax=clamp(rx+x+vx*lead,edge)-x-ux*delay
      ay=clamp(ry+y+vy*lead,edge)-y-uy*delay
    }
    // If a minion cuts across the approach, focus the next shot at its
    // predicted intercept. Otherwise try to use the spare barrel of the
    // firing pair against one of the minions circling our tank.
    const minions=[]
    let best=p.guard,blocker
    for(const q of shots){
      if(!q.minion)continue
      const a=q.x-x,b=q.y-y
      let h=length(a,b),cx=a,cy=b
      for(let pass=0;pass<2;pass++){
        const lead=2+delay+p.minLead*Math.max(0,(h-muzzle-70)/shotSpeed)
        cx=a+q.u*lead-ux*delay;cy=b+q.v*lead-uy*delay
        h=Math.max(1,length(cx,cy))
      }
      const m={cx,cy,h}
      minions.push(m)
      if(h<best&&d>120&&(cx*rx+cy*ry)/(d*h)>p.front){
        blocker=m;best=h
      }
    }
    if(blocker){ax=blocker.cx;ay=blocker.cy}
    const main=Math.atan2(ay,ax),spread=group*Math.PI/12
    let wing=Math.floor(t/8)%2?1:-1
    if(p.offhand&&group){
      const sin=Math.sin(main),cos=Math.cos(main)
      const sx=Math.sin(2*spread),sy=Math.cos(2*spread)
      let gain=0
      for(const m of minions){
        if(m===blocker)continue
        const forward=cos*m.cx+sin*m.cy,side=cos*m.cy-sin*m.cx
        const value=(sy*forward+sx*Math.abs(side))/m.h
        if(value>gain){gain=value;wing=Math.sign(side)||wing}
      }
    }
    const angle=main+wing*spread*p.stack+p.fuzz*Math.sin(t*.51)
    return action={dx,dy,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle),fire:true}
  }
}
