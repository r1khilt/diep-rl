// Recurrent residual tactics in Spread Shot mirrors. A fixed-build player
// uses only its own equipped stats, map size and delivered camera history.
import {accel,z} from '../builds.js'
import {lagFilter} from '../drift/filter.js'
import {sensor} from '../sextant/sense.js'
import {scene,predictor} from '../gust/index.js'
import {gauge} from './gauge.js'

export const actions=['Keep','Guard','Press','Wide','Shadow','Sweep','Cut','Dart','Away','Lead','Trail']
const clip=(x,r=1)=>Math.min(r,Math.max(-r,x))
const packed=x=>Math.round(60*clip(x,2))
const coast=Array.from({length:42},(_,i)=>9*(1-.9**i))
const directions=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,r=Math.hypot(dx,dy)||1
  return {dx,dy,u:dx/r,v:dy/r}
})
export function travel(d,level){
  const v=20+3*level,k=295+.9*v
  const r=Math.max(0,(d-53)/z)
  let t=r/v
  for(let i=0;i<4;i++){
    const a=.9**t
    t=Math.max(0,t-(v*t+k*(1-a)-r)/(v-k*a*Math.log(.9)))
  }
  return t
}

// Use separate speed estimates for the observed fan and our own. The
// track speed tends towards its steady velocity over the next 30 ticks.
export function exposure(s,level,move,delay){
  const costs=new Float64Array(9),peak=new Float64Array(9)
  const steady=(20+3*level)*z,acceleration=10*accel(move)
  for(const q of s.shots){
    if(!q.steps||q.sides!==1||q.r!==14&&q.r!==10)continue
    const x=q.x-s.x,y=q.y-s.y,v=Math.hypot(q.u,q.v)
    if(!v||x*q.u+y*q.v>=0||x*x+y*y>720**2)continue
    const ratio=Math.min(1.12,steady/v),radius=(q.r+41)**2
    peak.fill(0)
    for(let h=delay+1;h<=30;h+=2){
      const path=coast[h]+ratio*(h-coast[h]),reach=acceleration*(h-delay-coast[h-delay])
      const px=x+path*q.u-coast[h]*s.ux,py=y+path*q.v-coast[h]*s.uy
      if(px*px+py*py>(reach+115)**2)continue
      for(let i=0;i<9;i++){
        const {u,v}=directions[i],e=((px-reach*u)**2+(py-reach*v)**2)/radius
        if(e<2.1)peak[i]=Math.max(peak[i],(1-h/47)*(2.1-e)/(.42+e))
      }
    }
    for(let i=0;i<9;i++)costs[i]+=peak[i]*(q.r===14?1:.64)
  }
  return costs
}
// spacing, pressure, orbit, avoidance, pilot trust, velocity matching,
// extra lead, reversal period. Spacing here is in visible camera pixels.
const rules=[null,
  [352,2.7,.6,4.8,2,.25,0,0],[187,4.4,.7,1.5,.85,.15,0,0],
  [478,3.9,1.8,5,.55,.24,0,0],[306,3.8,0,3,.45,.57,0,0],
  [326,3.6,3.8,3.2,.47,.18,0,0],[246,4.4,-3.3,2,.45,.08,0,0],
  [245,4.9,3.4,2.5,.8,.13,.65,36],[420,4.5,2.7,5,.45,.18,.32,56],
  [0,0,0,0,0,0,1,0],[0,0,0,0,0,0,-1,0]]
export function command(code,s,l,a,stats,level,heat){
  if(!code||!s||!a.fire||s.age>7||s.d<80||heat>.21)return a
  const own=stats[4],{nx,ny,x,y,edge,d,ux,uy,vx,vy}=s
  const [gap,drive,orbit,avoid,trust,follow,lead,period]=rules[code]
  const delay=Math.min(11,Math.max(1,Math.round(l.c.jitter?l.mean:l.c.half?4:2)))
  let out=a
  if(lead){
    const extra=travel(d,own)-travel(d,7)+2
    const phi=Math.atan2(540*a.aimY,960*a.aimX)+clip(lead*Math.atan2(extra*(nx*vy-ny*vx),d),.24)
    out={...a,aimX:.54*Math.cos(phi),aimY:.96*Math.sin(phi)}
  }
  if(!drive)return out
  const costs=exposure(s,level,stats[0],delay)
  const radial=(vx-ux)*nx+(vy-uy)*ny
  const spin=nx*(vy-uy)-ny*(vx-ux)
  const sign=period?(Math.floor(l.t/period)%2?1:-1):Math.sign(Math.abs(spin)>1?spin:nx*a.dy-ny*a.dx||1)
  const p=drive*clip((d-gap+7*radial)/115)
  const wall=v=>-3.6*Math.sign(v)*Math.max(0,1-(edge-Math.abs(v))/128)
  const mx=p*nx-orbit*sign*ny+trust*a.dx+follow*vx+wall(x)
  const my=p*ny+orbit*sign*nx+trust*a.dy+follow*vy+wall(y)
  let best=-Infinity,id=4
  for(let i=0;i<9;i++){
    const q=directions[i],score=q.u*mx+q.v*my-avoid*costs[i]
    if(score>best){best=score;id=i}
  }
  const {dx,dy}=directions[id]
  return dx===out.dx&&dy===out.dy?out:{...out,dx,dy}
}

export function createKnot(cfg,side,base,stats,policy){
  const {stride=112,warm=48,constant,min=3}=cfg
  if(!Number.isInteger(stride)||stride<32||stride>240||!Number.isInteger(warm)||warm<28||
    !Number.isInteger(min)||min<1||min>48||!Array.isArray(stats)||stats.length!==8)
    throw Error('Invalid Knot configuration')
  const choose=policy??(constant===undefined?predictor(cfg):()=>constant)
  const observe=gauge(),watch=sensor(side*z/2),lag=lagFilter()
  let last=-Infinity,out,choice=0,next=warm,maxGap=0,hp=1,heat=0,visits=0,changes=0
  let measured=0,recognized=false
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return out
    last=f.tick
    const a=base(f),q=observe(f)
    if(!q.confirmed||!q.accepted||q.accepted<min)return out=a
    recognized=true
    measured=q.level
    const l=lag.observe(f),s=watch(f,l)
    maxGap=Math.max(maxGap,l.dt)
    heat=heat*.956**l.dt+Math.max(0,hp-f.healthFraction)
    hp=f.healthFraction
    if(s&&s.t>=next&&s.age<=2&&s.d>=100&&hp>.24&&heat<.14&&s.turn!==undefined&&a.fire){
      const x=scene(s,l,a,hp,heat,visits?choice:-1,maxGap)
      const r=cfg.blind?5:measured
      x[24]=packed(stats[4]/7)
      x[25]=packed(r/7)
      x[26]=packed((stats[4]-r)/5)
      x[27]=packed(stats[0]/4)
      x[28]=packed(Math.min(1,q.accepted/20))
      choice=choose(x,s.t,visits)
      if(!Number.isSafeInteger(choice)||!actions[choice])throw Error('Invalid Knot option')
      next=s.t+stride
      visits++
    }
    const b=command(choice,s,l,a,stats,cfg.blind?5:measured,heat)
    if(b!==a)changes++
    return out=lag.remember(l,b)
  }
  act.sample=()=>({visits,changes,measured,recognized})
  return act
}
