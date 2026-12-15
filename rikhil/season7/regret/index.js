// Paired action-value corrections to a frozen Spread Shot pilot.
import {observe,steer} from '../vtrace/index.js'
import {recognize} from '../pulse/index.js'
import {z} from '../builds.js'
import {select} from './ridge.js'

export const actions=['base','wide','narrow','reverse','catch','brace','pin','burst']
export const inputs=26
const clamp=(v,r=1)=>Math.max(-r,Math.min(r,v))
const direction=(x,y)=>{
  const angle=Math.round(Math.atan2(y,x)*4/Math.PI)*Math.PI/4
  return {dx:Math.round(Math.cos(angle)),dy:Math.round(Math.sin(angle))}
}

// Smooth the opponent's changes of velocity, but keep the short innovation
// variance so a shaky velocity estimate can be distinguished from a turn.
function history(){
  let prev,ax=0,ay=0,varV=0,turn=0,exposure=0
  return (s,f)=>{
    const {vx,vy,nx,ny,t,rx,ry}=s
    const dt=prev?t-prev.t:100
    if(dt>5)ax=ay=varV=turn=exposure=0
    else{
      const u=(vx-prev.vx)/dt,v=(vy-prev.vy)/dt
      varV=.91*varV+.09*((u-ax)**2+(v-ay)**2)
      ax+=.26*(u-ax);ay+=.26*(v-ay)
      turn=.86*turn+.14*(nx*ay-ny*ax)
    }
    prev={t,vx,vy}
    let hit=0
    for(const o of f.entities)if(o.color===2&&!o.self&&o.sides===1&&
      (o.radius===10||o.radius===14)&&(o.x-rx)**2+(o.y-ry)**2<52**2)hit=1
    exposure=.97*exposure+hit
    return {ax,ay,varV,turn,exposure}
  }
}

function features(s,m,edge){
  const q=s.features(0,0)
  const {x,y,nx,ny,rx,ry,vx,vy}=s
  const ex=x+rx,ey=y+ry
  const side=nx*vy-ny*vx
  const wallTurn=(Math.abs(ex)>Math.abs(ey)?-ny*Math.sign(ex):nx*Math.sign(ey))
  const nearWall=Math.max(0,1-(edge-Math.max(Math.abs(ex),Math.abs(ey)))/240)
  return [
    1,q[0],q[1],q[2],q[3],q[4],q[7],q[8],q[9],q[10],
    q[9]-q[7],q[10]-q[8],Math.abs(side)/6,m.turn*2,Math.sqrt(m.varV),
    (nx*m.ax+ny*m.ay)*2,m.exposure/3,nearWall,nearWall*wallTurn*side/6,
    q[16],q[28],q[29],q[30]-q[31],q[33]-q[32],q[34]-q[35],q[21]
  ].map(v=>clamp(v,2))
}

function correction(code,s,m,base,edge,speed,elapsed){
  if(!code)return base
  if(code===1)return steer(s,3,0,base,edge,speed,true)
  if(code===2)return steer(s,1,0,base,edge,speed,true)
  const {nx,ny,vx,vy,ux,uy,group,d,t}=s
  const lateral=nx*vy-ny*vx
  const sign=Math.sign(lateral+5*m.turn)||1
  if(code===3){
    // Switch which of the two wings tracks the target, preserving the
    // central shot. The unaligned member covers the opposite flank.
    const angle=Math.atan2(base.aimY*540,base.aimX*960)-2*(Math.floor(t/8)%2?1:-1)*group*Math.PI/12*1.08
    return {...base,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
  }
  if(code===4){
    const lead=clamp(4/(.4+Math.sqrt(m.varV)),8)
    return steer({...s,vx:vx+lead*m.ax,vy:vy+lead*m.ay},0,0,base,edge,speed,true)
  }
  const span=code===5?12:code===6?16:21
  if(elapsed>=span)return base
  const forward=code===5?-.65:code===6?clamp((d-285)/110):1.55
  const tangent=code===5?-sign:code===6?1.1*sign:.26*sign
  const drift=code===7?.25:.7
  const dx=nx*forward-ny*tangent+drift*base.dx+(vx-ux)*.06
  const dy=ny*forward+nx*tangent+drift*base.dy+(vy-uy)*.06
  return {...base,...direction(dx,dy)}
}

// The optional callback is used only inside the training harness. It can
// choose a branch using the same public vector that inference receives.
export function createRegret({build,regret},side,pilot,branch){
  if(build.tank!==42||build.stats[1]!==7)throw Error('Regret requires full-reload Spread Shot')
  const edge=side*z/2,speed=z*(20+3*build.stats[4])
  const track=observe(edge),fan=recognize(),motion=history()
  const {stride=48,warm=16,models,penalty=.7,threshold=.005,constant,collect}=regret
  let start,prev,action,next=warm,at=0,index=0,code=0,report
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(prev===f.tick)return action
    prev=f.tick
    const t=f.tick-(start??=f.tick),base=pilot(f)
    const s=track(f,t,base),seen=fan(f,t),m=s&&motion(s,f)
    if(!s||s.lag||!seen)return action=base
    if(t>=next){
      const x=features(s,m,edge)
      const proposed=constant??(models?select(models,x,penalty,threshold):0)
      code=branch?.(index,x,proposed)??proposed
      if(collect)report={index,code,x}
      index++;at=t;next=t+stride
    }
    return action=correction(code,s,m,base,edge,speed,t-at)
  }
  if(collect)act.pull=()=>{const v=report;report=undefined;return v}
  return act
}
