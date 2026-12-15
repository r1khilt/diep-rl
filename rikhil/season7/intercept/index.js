import {camera} from '../parallax/index.js'
import {calibrator} from '../phase/lock.js'
import {z,accel} from '../builds.js'
import {field} from '../breakwater/field.js'
import {H,cruise,muzzle,rad,rhythm} from '../breakwater/fan.js'
import {paths} from '../breakwater/plan.js'
import {defaults} from '../breakwater/index.js'
import {quantize,clip,mid,bins,compile} from './network.js'

const speed=10*accel(0)
// The inherited screen forecast ends at H. A body crossing at the far
// edge of the camera can be more than 40 ticks away.
export const horizon=48
const coast=Array.from({length:horizon+1},(_,h)=>9*(1-.9**h))
const travel=coast.map((c,h)=>cruise*h+c*29.5*z/.9)
const coastOnly=Float64Array.from({length:bins},(_,i)=>Number(i===mid))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function geometry(s,g,a,arc=travel){
  const {rx,ry,ux,uy,vx,vy,d,nx,ny}=s
  let h=2
  while(h<horizon&&muzzle[g]+arc[h-2]<d+(vx*nx+vy*ny)*coast[h]-nx*ux-ny*uy)h++
  const x=rx+vx*coast[h]-ux,y=ry+vy*coast[h]-uy
  const line=Math.atan2(y,x),original=Math.atan2(a.aimY*540,a.aimX*960)
  const tilt=(wrap(original-line)<0?-1:1)*g*rad
  const base=wrap(original-tilt-line)
  // Missing a full turn costs more at longer range, so use wider bins.
  const scale=2+.95*(h-2-coast[h-2])
  return {h,g,x,y,scale,line,tilt,base,r:Math.hypot(x,y)}
}

// Screen pressure on either side of a coasting rival. Use the peak projected
// overlap per tracked projectile instead of counting it once per tick.
function pressure(s,allies){
  const lanes=[0,0,0,0,0]
  for(const q of allies){
    let best=0,lane=2
    for(let h=1;h<=H;h++){
      const x=q.x[h]-s.rx-s.vx*coast[h],y=q.y[h]-s.ry-s.vy*coast[h]
      const distance=x*x+y*y
      if(distance>145**2)continue
      const value=q.bank[h]*(1-distance/145**2)*(1-h/34)
      if(value>best){best=value;lane=2+clip(Math.round((s.nx*y-s.ny*x)/48),2)}
    }
    lanes[lane]+=best
  }
  return lanes
}

export function encode(s,old,geo,edge,rows){
  const {nx,ny,ux,uy,vx,vy,t,x,y,rx,ry,d}=s
  const a=x+rx,b=y+ry,q=s.features(0,0)
  const values=[(d-550)/250,(geo.h-23)/12,geo.g/5,(edge-Math.max(Math.abs(a),Math.abs(b)))/200]
  const vector=(u,v,k)=>values.push((nx*u+ny*v)/k,(nx*v-ny*u)/k)
  vector(vx,vy,6);vector(ux,uy,6)
  for(const n of [3,6,12,24]){
    const prev=old[(t-n)&31]
    if(prev?.t===t-n)vector((a-prev.x)/n,(b-prev.y)/n,6)
    else vector(vx,vy,6)
  }
  const prev=old[(t-3)&31]
  if(prev?.t===t-3)vector(vx-.729*prev.vx,vy-.729*prev.vy,2)
  else vector(0,0,1)
  vector(a,b,edge)
  vector(Math.sign(a)*Math.max(0,Math.abs(a)+110-edge),Math.sign(b)*Math.max(0,Math.abs(b)+110-edge),80)
  const lane=pressure(s,rows.allies)
  values.push(lane[2],lane[1]-lane[3],lane[1]+lane[3],lane[0]-lane[4],
    lane[0]+lane[4],q[30]-q[31],q[33],q[42]-q[44],q[35],q[45]-q[47],
    q[32],q[36]-q[38],Math.cos(4*Math.atan2(ny,nx)),Math.sin(4*Math.atan2(ny,nx)))
  return values.map(quantize)
}

export function utility(geo,p,angle){
  const {r,scale,g}=geo
  let score=0
  const shift=Math.sin(angle)*r,c=Math.cos(angle)
  for(let i=0;i<bins;i++){
    const miss=Math.abs((i-mid)*scale*c-shift)
    score+=p[i]/(1+Math.exp((miss-(g?44:48))/8))
  }
  return score
}

export function choose(s,geo,p,foes,params,arc=travel){
  const {h,g,r,line,base}=geo
  const strength=g?.6:1,radius=g?10:14
  const paid=new Float64Array(foes.length)
  const score=angle=>{
    if(Math.abs(angle)>.59)return -1
    const u=Math.cos(line+angle),v=Math.sin(line+angle)
    let left=strength,save=0
    paid.fill(0)
    for(let k=2;k<=Math.min(h,H)&&left>0;k++){
      const d=muzzle[g]+arc[k-2]
      if(d>r-25)break
      const px=s.ux+u*d,py=s.uy+v*d
      for(let i=0;i<foes.length;i++){
        const q=foes[i]
        if(q.bank[k]<=paid[i]||(q.x[k]-px)**2+(q.y[k]-py)**2>(q.r+radius+2)**2)continue
        const cost=Math.min(left,q.bank[k]-paid[i],params.rate*strength*q.power)
        paid[i]+=cost;left-=cost;save+=cost*q.threat
      }
    }
    return utility(geo,p,angle)*(1-params.block*(1-left/strength))+params.protect*save/strength
  }
  let best=score(base)+params.tie,pick=base
  for(const offset of [0,-10,10,-20,20,-30,30,-44,44,-60,60,-80,80]){
    const angle=clip(offset/r,.32),value=score(angle)
    if(value>best){pick=angle;best=value}
  }
  return pick
}

// Once a prediction matures, label it exclusively from the newly delivered
// rival location. Never attach a target to a prediction after losing sight.
export function recorder(){
  const rows=[],queue=[]
  let previous
  function step(s){
    if(!s||s.t!==previous+1)queue.length=0
    previous=s?.t
    if(!s)return
    for(let i=queue.length-1;i>=0;i--){
      const q=queue[i]
      if(q.at!==s.t)continue
      const dx=s.x+s.rx-q.x,dy=s.y+s.ry-q.y
      const offset=q.cos*dy-q.sin*dx
      rows.push({x:q.input,offset,scale:q.scale,base:q.base,r:q.r,g:q.g,h:q.h})
      queue.splice(i,1)
    }
  }
  function push(s,geo,input){
    const {x,y,h,g,scale,line,base,r}=geo
    queue.push({input,at:s.t+h,x:s.x+s.ux+x,y:s.y+s.uy+y,
      cos:Math.cos(line),sin:Math.sin(line),scale,base,r,g,h})
  }
  return {rows,step,push}
}

export function createIntercept({build,breakwater,intercept:p},side,base){
  if(build.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0'||breakwater?.future!==0)
    throw Error('Expected SafeStill')
  if(!['record','coast','learned'].includes(p.mode))throw Error('Invalid Intercept mode')
  const net=p.mode==='learned'?compile(p.net):null
  const track=camera(side),clock=calibrator(),bank=field(breakwater.refraction),pulse=rhythm(),edge=side*z/2
  const params={...defaults,...breakwater,tie:p.tie??.025}
  const logger=p.mode==='record'?recorder():null
  const stats={frames:0,active:0,changed:0,shift:0,adjusted:0}
  const history=new Array(32)
  let last,first,action
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return action
    last=f.tick
    const t=f.tick-(first??=f.tick),a=base(f),s=track(f,t)?.s
    const own=f.entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&(o.radius===10||o.radius===14)&&o.x**2+o.y**2<73**2)
    const lock=clock.observe(t,own)
    stats.frames++
    if(logger)logger.step(s)
    if(!s){history.fill(undefined);return action=a}
    history[t&31]={x:s.x+s.rx,y:s.y+s.ry,t,vx:s.vx,vy:s.vy}
    const timing=pulse(f,s)
    const slot=(t+2+lock.period-lock.offset)%lock.period
    const g=lock.times.indexOf(slot)
    const active=g>=0&&a.fire&&t>=64&&s.d>=145&&s.d<=900&&lock.points>=4&&!lock.jitter&&!lock.half
    const rows=bank.project(f,s,timing,params,!active)
    if(!active)return action=a
    const geo=geometry(s,g,a,rows.arc)
    stats.active++
    if(lock.period!==16)stats.adjusted++
    if(logger){
      logger.push(s,geo,encode(s,history,geo,edge,rows))
      return action=a
    }
    const probs=net?net(encode(s,history,geo,edge,rows)):coastOnly
    paths(s,rows.foes,false,params,speed,edge)
    const angle=choose(s,geo,probs,rows.foes,params,rows.arc)
    if(angle===geo.base)return action=a
    stats.changed++
    stats.shift+=Math.abs(wrap(angle-geo.base))
    const target=geo.line+geo.tilt+angle
    return action={...a,aimX:.55*Math.cos(target),aimY:.55*960/540*Math.sin(target)}
  }
  if(logger||p.collect)act.sample=()=>logger?{...stats,rows:logger.rows}:stats
  return act
}
