// Counter a pursuit with a lateral reversal. Everything is measured from
// delivered camera observations. Aim comes from the existing pilots.
import {observe} from '../vtrace/index.js'
import {recognize} from '../pulse/index.js'
import {track,forecast,coast} from '../ripple/lanes.js'
import {corridor,slit} from '../ripple/index.js'
import {accel,z} from '../builds.js'

const dirs=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,m=Math.hypot(dx,dy)||1
  return {dx,dy,x:dx/m,y:dy/m}
})
const clip=(v,r=1)=>Math.max(-r,Math.min(r,v))
export const defaults={gap:300,drive:2.4,orbit:1.7,turn:39,margin:22,danger:8,hold:.25,follow:.1,
 wall:.65,center:.4,shield:.12,rate:.56,adaptive:1,lock:14,trigger:1.25,pursuit:.3,brake:1.3,
 snap:1,cut:.6,trap:.8,guard:.7,spin:1,warm:45,retreat:0,recover:.54,aim:0}
export function lure(p,edge){
  let sign=p.spin,last=-Infinity,flip=-Infinity,roll=0,chase=0
  return s=>{
    const {x,y,nx,ny,rx,ry,vx,vy,ux,uy,t,d}=s
    const rival=nx*vy-ny*vx,ours=nx*uy-ny*ux
    roll+=.28*(rival-roll)
    chase+=.24*(-nx*vx-ny*vy-chase)
    const rim=edge-Math.max(Math.abs(x),Math.abs(y))
    const trapped=edge-Math.max(Math.abs(x+rx),Math.abs(y+ry))
    const bait=sign*roll>p.trigger&&sign*ours>0&&chase>p.pursuit&&d<495
    if(t-last>p.turn||t-last>=p.lock&&bait){
      if(bait)flip=t
      const home=ny*x-nx*y
      sign=rim<90&&Math.abs(home)>.25*edge?Math.sign(home):-sign
      last=t
    }
    const recent=Math.max(0,1-(t-flip)/p.lock)
    return {sign,roll,chase,recent,corner:clip((190-trapped)/180),rim:clip((160-rim)/120)}
  }
}

export function createUndertow({build,undertow},side,pilot){
  const stats=build.stats
  if(build.tank!==42||stats[1]!==7)throw Error('Undertow expects full-reload Spread Shot')
  const p={...defaults,...undertow},edge=side*z/2,speed=10*accel(stats[0])
  const watch=observe(edge),confirm=recognize(),pattern=lure(p,edge)
  // The existing forecast assumes nominal cruise. Adjust the incoming
  // speed parameter for our own rounds to match their six-tick distance.
  const correction=3*z*(stats[4]-7)*(6-coast[6])/coast[6]
  const health=(2+1.5*stats[3])/12.5,power=(7+3*stats[2])/28
  let first,last,action,old=[],previous,report
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(f.tick===last)return action
    last=f.tick
    const a=pilot(f),t=f.tick-(first??=f.tick),s=watch(f,t,a),seen=confirm(f,t)
    if(!seen||!s||s.lag||t<p.warm)return action=a
    old=track(f,previous===t-1?old:[])
    previous=t
    if(!old.some(q=>q.u||q.v))return action=a
    for(const q of old)if(q.ally){
      const m=Math.hypot(q.u,q.v)
      if(m>6){q.u+=q.u*correction/m;q.v+=q.v*correction/m}
      q.power*=power
      q.left=Math.min(q.left,q.power*health)
    }
    const field=forecast(old,p.rate)
    const {risk,pressure,threat}=corridor(s,field,p,speed)
    const {x,y,nx,ny,vx,vy,d}=s
    const {sign,roll,chase,recent,corner,rim}=pattern(s)
    const k=p.adaptive
    const spin=k?sign:(Math.floor(t/p.turn)%2?1:-1)
    const rest=p.retreat*Math.max(0,clip((p.recover-f.healthFraction)/.3))
    const forward=p.drive*clip((d-p.gap-rest)/135)+p.guard*clip(pressure-threat)+
      k*(p.trap*Math.max(0,corner)-p.brake*clip(chase/3)*(1-recent)+p.snap*recent)
    const slide=spin*p.orbit+p.center*clip((ny*x-nx*y)/400)-k*p.cut*clip(roll/3)
    const wall=p.wall*(1+k*Math.max(0,rim))
    const mx=nx*forward-ny*slide+p.follow*vx+p.hold*a.dx-wall*(x/edge)**3
    const my=ny*forward+nx*slide+p.follow*vy+p.hold*a.dy-wall*(y/edge)**3
    let top=-Infinity,pick
    for(let i=0;i<9;i++){
      const q=dirs[i],value=q.x*mx+q.y*my-p.danger*risk[i]
      if(value>top){top=value;pick=q}
    }
    if(p.collect)report={sign,roll,chase,recent,corner,rim}
    return action={...slit(s,a,field.foes,p),dx:pick.dx,dy:pick.dy}
  }
  if(p.collect)act.pull=()=>{const q=report;report=undefined;return q}
  return act
}
