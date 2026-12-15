// Correct an existing controller when the new build can survive a closer
// approach. All options observe the same camera. Inference needs only the
// equipped speed level and the ordinary action returned by the pilot.
import {z,accel} from '../builds.js'
import {flight} from '../ballast/index.js'
import {fan} from '../prismarc/index.js'
import {lagFilter} from '../drift/filter.js'
import {sensor} from '../sextant/sense.js'
import {scene,predictor} from '../gust/index.js'

export const actions=['Hold','Ease','Step','Drive','Cut','Inside','Outside','Sweep','Pace','Lead','Late']
const clip=(x,n=1)=>Math.max(-n,Math.min(n,x))
const norm=Math.hypot
const dirs=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,n=norm(dx,dy)||1
  return {dx,dy,u:dx/n,v:dy/n}
})
const coast=Array.from({length:42},(_,t)=>9*(1-.9**t))
const speed=10*accel(0)
// Offset from build-specific standoff, radial gain, lateral motion,
// crossing penalty, trust in pilot, lead adjustment.
const params=[null,
  [40,2.5,.1,3.5,1.6,0],[-20,3.8,.4,4,.8,0],[-110,5.2,.7,2.3,.55,0],
  [-165,6,0,1,.1,0],[-55,3.9,2.2,4,.4,0],[105,4.2,2.8,7,.5,0],
  [-45,4.2,-2.2,5,.35,.33],[-65,4.7,.5,2.9,.55,-.42],
  [0,0,0,0,0,.63],[0,0,0,0,0,-.63]]

// Approximate the exposure of each movement command over the next second.
// Each incoming track contributes at most once, even during a long crossing.
export function risks(s,delay){
  const risk=new Float64Array(9),peak=new Float64Array(9)
  for(const q of s.shots){
    const x=q.x-s.x,y=q.y-s.y
    if(!q.steps||x*q.u+y*q.v>=0||x*x+y*y>580**2)continue
    const radius2=(q.r+46)**2,tail=Math.min(1,(q.r>=18?13:17)/Math.max(.1,norm(q.u,q.v)))
    peak.fill(0)
    for(let h=delay+2;h<=28;h+=2){
      const a=coast[h],travel=a+tail*(h-a),reach=speed*(h-delay-coast[h-delay])
      const px=x+travel*q.u-s.ux*a,py=y+travel*q.v-s.uy*a
      if(px*px+py*py>(reach+124)**2)continue
      for(let i=0;i<9;i++){
        const v=dirs[i],d2=((px-v.u*reach)**2+(py-v.v*reach)**2)/radius2
        if(d2<2.25)peak[i]=Math.max(peak[i],(2.25-d2)*(1-h/44)/(.55+d2))
      }
    }
    for(let i=0;i<9;i++)risk[i]+=peak[i]*(q.r>18?3:1)
  }
  return risk
}

export function apply(code,s,l,a,level,heat){
  if(!code||!s||s.age>10||s.d<64||!a.fire||heat>.22)return a
  const [offset,gain,slide,avoid,trust,lead]=params[code]
  const {x,y,nx,ny,vx,vy,ux,uy,d,edge}=s
  let aim=a
  if(lead){
    const extra=flight(d,level)-flight(d,7)
    const angle=Math.atan2(a.aimY*540,a.aimX*960)+clip(lead*Math.atan2(
      (nx*vy-ny*vx)*(extra+1.5),d),.26)
    aim={...a,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
  }
  if(!gain)return aim
  const delay=Math.min(11,Math.max(1,Math.round(l.c.jitter?l.mean:l.c.half?4:2)))
  const costs=risks(s,delay)
  const tangent=nx*(vy-uy)-ny*(vx-ux)
  const spin=Math.abs(tangent)>.8?Math.sign(tangent):Math.sign(nx*a.dy-ny*a.dx||1)
  const gap=Math.max(84,166+level*26+offset)
  const pressure=clip((d-gap+(vx*nx+vy*ny)*6)/105)*gain
  const boundary=v=>-3.2*Math.sign(v)*Math.max(0,1-(edge-Math.abs(v))/120)
  const mx=nx*pressure-ny*slide*spin+.14*vx+trust*a.dx+boundary(x)
  const my=ny*pressure+nx*slide*spin+.14*vy+trust*a.dy+boundary(y)
  let best=-Infinity,command
  for(let i=0;i<9;i++){
    const v=dirs[i]
    const value=v.u*mx+v.v*my-avoid*costs[i]
    if(value>best){best=value;command=v}
  }
  const {dx,dy}=command
  return dx===aim.dx&&dy===aim.dy?aim:{...aim,dx,dy}
}

// A heavy circle rules out the narrow-stream strategy for the rest of
// the game. In strict mode also require repeated evidence of a stream.
export function streamGate(mode){
  if(!['light','stream','large','rapid'].includes(mode))throw Error('Unknown Trim gate')
  const old=mode==='light'||mode==='stream'
  let denied=false,seen=0,last=-Infinity
  return f=>{
    if(denied)return -1
    let count=0
    for(const o of f.entities){
      if(o.self||o.color!==15||o.radius===34)continue
      // A fading 14-pixel disk expands through 16, 17, 19, 21 and 23.
      // Preserve the failed size threshold for exact pilot replication.
      const large=old?o.radius>=17:o.radius===18||o.radius===24||o.radius===33
      if(o.sides!==1||large){denied=true;return -1}
      if(o.radius===14)count++
    }
    if(count>=2&&f.tick>=last+5){last=f.tick;seen++}
    return +(mode==='light'||mode==='large'||seen>=4)
  }
}

export function createTrim(cfg,side,base,level,policy){
  const {stride=96,warm=72}=cfg
  if(!Number.isInteger(level)||level<0||level>7||!Number.isInteger(warm)||warm<28||
     !Number.isInteger(stride)||stride<32||stride>240)throw Error('Invalid Trim controller')
  const choose=policy??(cfg.constant===undefined?predictor(cfg):()=>cfg.constant)
  const gate=cfg.gate?streamGate(cfg.gate):null
  const lag=lagFilter(),watch=sensor(side*z/2),mirror=fan()
  let last,result,choice=0,visits=0,changes=0,next=warm,health=1,heat=0
  let retired=false,large=0,clean=0,active=0
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return result
    last=f.tick
    const a=base(f)
    const permit=gate&&!retired?gate(f):1
    if(retired||permit<0||mirror(f)){
      retired=true
      return result=a
    }
    const l=lag.observe(f),s=watch(f,l),loss=Math.max(0,health-f.healthFraction)
    heat=heat*.95**l.dt+loss
    clean=loss?0:clean+l.dt
    health=f.healthFraction
    large=Math.max(large,l.dt)
    if(s&&s.age===0)active++
    if(permit&&s&&s.t>=next&&s.age<=2&&s.d>=165&&health>.32&&heat<.13&&clean>=12&&active>4&&a.fire){
      const x=scene(s,l,a,health,heat,visits?choice:-1,large)
      // Four camera family indicators are replaced by the equipped speed,
      // extra flight time, clean streak and fraction of visible frames.
      x[24]=Math.round(60*level/7)
      x[25]=Math.round(60*clip((flight(s.d,level)-flight(s.d,7))/15,2))
      x[26]=Math.round(60*clip(clean/180))
      x[27]=Math.round(60*active/(s.t+1))
      choice=choose(x,s.t,visits)
      if(!Number.isSafeInteger(choice)||!actions[choice])throw Error('Invalid Trim option')
      next=s.t+stride
      visits++
    }
    const out=apply(choice,s,l,a,level,heat)
    if(out!==a)changes++
    return result=lag.remember(l,out)
  }
  act.sample=()=>({changes,visits})
  return act
}
