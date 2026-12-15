import {camera} from '../parallax/index.js'
import {calibrator} from '../phase/lock.js'
import {z,accel} from '../builds.js'
import {field} from '../breakwater/field.js'
import {rhythm} from '../breakwater/fan.js'
import {paths} from '../breakwater/plan.js'
import {defaults} from '../breakwater/index.js'
import {geometry,encode,choose} from '../intercept/index.js'
import {mid,bins,compile,clip} from '../intercept/network.js'

export const names=['Intercept','Focus','Shelter','Tails']
export const width=18,window=96
const speed=10*accel(0)

// All options use the same calibrated forecast. Change risk appetite or
// spread staggered releases over opposite parts of the predicted support.
export function reshape(p,geo,code){
  if(code===0||code===2)return p
  const q=new Float64Array(bins)
  let sum=0
  const side=geo.g===0?0:(geo.g%2?1:-1)
  for(let i=0;i<bins;i++){
    q[i]=code===1?p[i]**2.2:p[i]*Math.exp(side*(i-mid)*.32)
    sum+=q[i]
  }
  for(let i=0;i<bins;i++)q[i]/=sum
  return q
}
const tuning=[
  {},{protect:.55,block:.42,tie:.003},{protect:6,block:.99,tie:.008},{protect:1.8,block:.8,tie:.008}
]

export function context(s,g,x,p,threat,edge){
  let mean=0,rms=0,entropy=0,max=0
  for(let i=0;i<bins;i++){
    mean+=p[i]*(i-mid)
    rms+=p[i]*(i-mid)**2
    entropy-=p[i]*Math.log(Math.max(1e-9,p[i]))
    max=Math.max(max,p[i])
  }
  const stdev=Math.sqrt(Math.max(0,rms-mean*mean))
  // Inputs are invariant under lateral reflection. No HP, label, opponent
  // name, game seed or internal arena condition reaches the value model.
  return [1,(s.d-570)/240,Math.abs(x[5])/60,x[4]/60,Math.abs(x[17])/60,
    Math.abs(x[5]-x[15])/60,x[22]/60,x[24]/60,x[26]/60,Math.min(2,threat),
    (edge-Math.max(Math.abs(s.x+s.rx),Math.abs(s.y+s.ry)))/250,
    (edge-Math.max(Math.abs(s.x),Math.abs(s.y)))/250,
    (entropy-2)*2,Math.abs(mean)/3,stdev*g.scale/70,max*3,
    Math.abs(clip(Math.sin(g.base)*g.r/70,2)),(edge-660)/240
  ].map(v=>Math.round(clip(v,2)*128)/128)
}

export function scores(model,x){
  if(x.length!==width)throw Error('Invalid Contact vector')
  return [0,...model.arms.map(({w,se})=>{
    let value=0,error=0
    for(let i=0;i<width;i++){
      value+=w[i]*x[i]
      for(let j=0;j<width;j++)error+=x[i]*se[i*width+j]*x[j]
    }
    return value-model.risk*Math.sqrt(Math.max(0,error))
  })]
}
export function select(model,x){
  const q=scores(model,x)
  let id=0,best=model.margin
  for(let i=1;i<q.length;i++)if(q[i]>best){best=q[i];id=i}
  return id
}
export function createContact({build,intercept,breakwater,contact:p},side,base){
  if(build.tank!==42||intercept?.mode!=='learned'||breakwater?.future!==0)
    throw Error('Expected an Intercept actor')
  if(!p.model&&!names[p.code])throw Error('Missing Contact policy')
  if(p.model&&(!Number.isFinite(p.model.risk)||!Number.isFinite(p.model.margin)||
    p.model.arms.length!==names.length-1||!p.model.arms.every(q=>q.w.length===width&&
      q.se.length===width*width&&q.w.every(Number.isFinite)&&q.se.every(Number.isFinite))))
    throw Error('Invalid Contact model')
  const predict=compile(intercept.net),read=camera(side),clock=calibrator(),bank=field(),pulse=rhythm()
  const edge=side*z/2,params={...defaults,...breakwater,tie:intercept.tie??.025}
  const history=new Array(32),start=p.start??96
  const stat={frames:0,active:0,changed:0,at:null,code:0}
  let first,last,action,code,at
  const act=f=>{
    if(!f?.alive)return base(f)
    if(last===f.tick)return action
    last=f.tick
    const t=f.tick-(first??=f.tick),a=base(f)
    stat.frames++
    if(at!==undefined&&(!code||t-at>=window))return action=a
    const s=read(f,t)?.s
    const own=f.entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&(o.radius===10||o.radius===14)&&o.x**2+o.y**2<73**2)
    const lock=clock.observe(t,own)
    if(!s){history.fill(undefined);return action=a}
    history[t&31]={x:s.x+s.rx,y:s.y+s.ry,t,vx:s.vx,vy:s.vy}
    const timing=pulse(f,s)
    const slot=(t+2+lock.period-lock.offset)%lock.period
    const g=lock.times.indexOf(slot)
    const eligible=g>=0&&a.fire&&t>=start&&s.d>=145&&s.d<=900&&lock.points>=4&&!lock.jitter&&!lock.half
    const rows=bank.project(f,s,timing,params,!eligible)
    if(!eligible)return action=a
    const geo=geometry(s,g,a),x=encode(s,history,geo,edge,rows),probs=predict(x)
    const near=paths(s,rows.foes,false,params,speed,edge)
    if(at===undefined){
      const vector=context(s,geo,x,probs,near.pressure,edge)
      code=p.model?select(p.model,vector):p.code
      at=t
      stat.at=t;stat.code=code
      if(p.collect)stat.x=vector
    }
    if(!code)return action=a
    stat.active++
    const angle=choose(s,geo,reshape(probs,geo,code),rows.foes,{...params,...tuning[code]})
    if(angle===geo.base)return action=a
    const target=geo.line+geo.tilt+angle
    const aimX=.55*Math.cos(target),aimY=.55*960/540*Math.sin(target)
    stat.changed+= +(a.aimX!==aimX||a.aimY!==aimY)
    return action={...a,aimX,aimY}
  }
  if(p.collect)act.sample=()=>stat
  return act
}
