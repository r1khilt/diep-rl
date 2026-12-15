// Add a short-horizon Factory response on top of the two-tick specialist.
import {watch} from '../bastion/index.js'
import {z,accel,build as legal} from '../builds.js'

const clip=(v,r=1)=>Math.max(-r,Math.min(r,v))
const dirs=Array.from({length:8},(_,i)=>{
  const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0
  const h=Math.hypot(dx,dy)
  return {dx,dy,x:dx/h,y:dy/h}
})
const glide=t=>9*(1-.9**Math.max(0,t))
const releases=[0,3,6,8,11,14]
export const defaults={seek:45,range:120,drive:1.5,axis:1,cut:.7,dodge:2.6,avoid:.8,
  orbit:0,swing:0,period:20,wall:1,trust:.45,smooth:.5,
  aim:true,focus:1.1,near:.45,lead:.8,unitLead:.76,curve:.55,stack:1,delay:6,
  spread:.8,extra:.35,guard:330,save:.1,turn:0}

function link(now,old,h){
  for(const q of now){
    let best=(h*42)**2,m
    for(const b of old){
      if(b.used)continue
      const d=(b.x+b.u*h-q.x)**2+(b.y+b.v*h-q.y)**2
      if(d<best){m=b;best=d}
    }
    if(m){m.used=true;q.u=(q.x-m.x)/h;q.v=(q.y-m.y)/h;q.known=true}
  }
}
// Penalize routes where an observed round crosses our path. A minion's
// future approach is uncertain, so give it a wider exclusion radius.
export function route(s,p,base,edge,speed,delay){
  const {x,y,u,v,a,b,vx,vy,t}=s
  const risk=new Float64Array(8)
  for(const [items,radius,weight] of [[s.pellets,49,p.dodge],[s.units,102,p.avoid]]){
    if(!weight)continue
    for(const q of items){
      if(!q.known)continue
      const dx=q.x-x,dy=q.y-y
      if(dx*dx+dy*dy>530**2)continue
      const slow=Math.min(1,15/Math.max(1,Math.hypot(q.u,q.v)))
      const peak=new Float64Array(8)
      for(let j=3;j<=24;j+=3){
        const coast=glide(j),f=coast+slow*(j-coast),dt=Math.max(0,j-delay)
        const step=speed*(dt-glide(dt))
        const X=dx+q.u*f-u*coast,Y=dy+q.v*f-v*coast
        if(X*X+Y*Y>(step+1.6*radius)**2)continue
        for(let i=0;i<8;i++){
          const e=((X-step*dirs[i].x)**2+(Y-step*dirs[i].y)**2)/radius**2
          if(e<2.5)peak[i]=Math.max(peak[i],(1-j/50)*(2.5-e)/(.8+e))
        }
      }
      for(let i=0;i<8;i++)risk[i]+=weight*peak[i]
    }
  }
  const h=21,r=glide(h),step=speed*(h-delay-glide(h-delay))
  const tx=clip(a+vx*p.cut*h,edge),ty=clip(b+vy*p.cut*h,edge)
  const spin=Math.floor(t/p.period)%2?1:-1
  let best=-Infinity,pick
  for(const [i,q] of dirs.entries()){
    const rx=x+u*r+step*q.x,ry=y+v*r+step*q.y
    const dx=tx-clip(rx,edge),dy=ty-clip(ry,edge),d=Math.max(1,Math.hypot(dx,dy))
    const side=(q.y*dx-q.x*dy)/d
    const vertical=Math.max(0,Math.abs(dy)-330)
    const wall=Math.max(0,Math.abs(rx)-edge+42,Math.abs(ry)-edge+42)
    const gain=p.trust*(base.dx*q.x+base.dy*q.y)-risk[i]-p.wall*wall/74
      -p.drive*Math.abs(d-p.range)/85-p.axis*vertical/85
      +p.orbit*Math.abs(side)+p.swing*side*spin
    if(gain>best){best=gain;pick=q}
  }
  return {...base,dx:pick.dx,dy:pick.dy}
}

// When samples are irregular, a held action may control a neighboring
// firing group. Score expected coverage across a distribution of releases.
export function groups(sync,t,p){
  if(!sync.broken)return sync.active?[[sync.group,1]]:[]
  const choices=[]
  for(const [g,r] of releases.entries()){
    const d=((sync.offset+r-t-p.delay+16008)%16)-8
    if(Math.abs(d)<=4)choices.push([g,Math.exp(-.5*(d/p.spread)**2)])
  }
  return choices
}
export function point(s,p,base,edge,delay){
  const active=groups(s.sync,s.t,p)
  if(!active.length)return base
  const X=s.x+s.u*(delay-1),Y=s.y+s.v*(delay-1),targets=[]
  for(const q of [null,...s.units]){
    const a=q?q.x:s.a,b=q?q.y:s.b,u=q?q.u:s.vx,v=q?q.v:s.vy
    let dx=a-X,dy=b-Y
    const r=Math.max(1,Math.hypot(dx,dy))
    for(let i=0;i<2;i++){
      const d=Math.hypot(dx,dy),flight=Math.max(0,(d-56-115*(1-Math.exp(-d/265)))/(41*z))
      const h=delay+p.extra+(q?p.unitLead:p.lead)*flight
      const k=q?p.curve*(h-glide(h)):0
      dx=clip(a+u*(h-k)+(s.x-a)*k*12/r,edge)-X
      dy=clip(b+v*(h-k)+(s.y-b)*k*12/r,edge)-Y
    }
    const weight=q?p.focus*(1+p.near*clip((p.guard-r)/165)):s.age>8?.25:1
    if(weight>0)targets.push({dx,dy,weight,angle:Math.atan2(dy,dx),width:q?26:39})
  }
  const prior=Math.atan2(base.aimY*540,base.aimX*960),choices=[prior]
  for(const [group] of active){
    const wing=group*Math.PI/12*p.stack
    for(const q of targets){
      choices.push(q.angle+wing)
      if(group)choices.push(q.angle-wing)
    }
  }
  let best=-Infinity,angle=prior
  for(const phi of choices){
    let gain=phi===prior?p.save:0
    for(const [group,prob] of active){
      const wing=group*Math.PI/12*p.stack
      for(const offset of group?[wing,-wing]:[0]){
        const nx=Math.cos(phi+offset),ny=Math.sin(phi+offset)
        let value=0
        for(const q of targets){
          if(nx*q.dx+ny*q.dy<25)continue
          const miss=(nx*q.dy-ny*q.dx)/q.width
          value=Math.max(value,q.weight/(1+miss*miss))
        }
        gain+=prob*value
      }
    }
    gain-=p.turn*(Math.cos(phi)*base.dx+Math.sin(phi)*base.dy)
    if(gain>best){best=gain;angle=phi}
  }
  return angle===prior?base:{...base,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
}

export function createKeel({build,keel},side,pilot,trace){
  legal(build.tank,build.stats)
  if(build.tank!==42||build.stats[1]!==7||build.stats[4]!==7)throw Error('Keel expects full-speed Spread Shot')
  const p={...defaults,...keel},look=watch(p.smooth),edge=side*z/2,speed=10*accel(build.stats[0])
  const mixed=keel.mixed&&{...defaults,...keel.mixed}
  let last,action,old=[]
  return f=>{
    if(!f?.alive)return pilot(f)
    if(last===f.tick)return action
    const h=last===undefined?1:f.tick-last
    last=f.tick
    const base=pilot(f),s=look(f)
    action=base
    if(!s||!base.fire)return action
    link(s.pellets,old,h);old=s.pellets
    if(!s.sync.broken&&s.sync.step===2)return action
    const q=s.sync.broken&&mixed?mixed:p
    if(q.off||s.age>q.seek||s.t<(q.start??0)||s.t>=(q.end??1e6))return action
    const delay=s.sync.broken?q.delay:s.sync.delay
    if(s.age>12){
      s.a=clip(s.a-s.vx*(s.age-12),edge);s.b=clip(s.b-s.vy*(s.age-12),edge)
      s.vx=0;s.vy=0
    }
    if(!q.still)action=route(s,q,base,edge,speed,delay)
    if(q.aim)action=point(s,q,action,edge,delay)
    trace?.(s,action,base)
    return action
  }
}
