import {z} from '../builds.js'
import {watch} from '../bastion/index.js'
import {lagFilter} from '../drift/filter.js'
import {encode} from '../tiller/index.js'
import {predictor} from '../gust/index.js'
import {tracks} from './track.js'
import {field,steer,delay,modes} from './steer.js'

const clamp=x=>Math.max(-2,Math.min(2,x))
// The 40 scalar features retain Tiller's frame, pilot and unit summary.
// Additional tokens describe approaching small circles. Last four header
// values before the previous action summarize the predicted alternative
// paths so that a residual decision can see whether steering matters.
export function pack(s,l,f,base,edge,previous,heat,shots,cost,stats){
  const x=encode(s,l,f,base,edge,previous,heat)
  const {risk}=cost
  const i=4+base.dx+3*base.dy
  x[12]=stats[4]/7
  x[24]=stats[0]/5
  x[25]=delay(l)/7
  x[26]=risk[i]
  x[27]=Math.min(...risk)
  x[28]=Math.max(...risk)
  const {nx,ny,u,v}=s,forward=(a,b)=>a*nx+b*ny,side=(a,b)=>b*nx-a*ny
  const rounds=[]
  for(const q of shots)if(q.n){
    const a=q.x-s.x,b=q.y-s.y,d=Math.max(1,Math.hypot(a,b))
    const du=q.u-u,dv=q.v-v
    const t=Math.max(0,Math.min(35,-(a*du+b*dv)/(du*du+dv*dv+1)))
    const miss=Math.hypot(a+t*du,b+t*dv)
    rounds.push({order:miss*2+d,values:[1,forward(a,b)/470,side(a,b)/320,d/470,
      forward(du,dv)/18,side(du,dv)/18,forward(q.u,q.v)/18,side(q.u,q.v)/18,
      t/25,miss/275,-(a*du+b*dv)/(d*18),-1,q.speed/18,Math.min(1,q.n/5),1,Math.min(1,140/d)]})
  }
  const n=Math.min(16,s.units.length)
  const sel=rounds.sort((a,b)=>a.order-b.order).slice(0,16-n)
  for(const [j,q] of sel.entries())x.set(q.values,40+16*(n+j))
  const short=x.subarray(0,40+16*(n+sel.length))
  if(!short.every(Number.isFinite))throw Error('Invalid Skiff features')
  return Int8Array.from(short,v=>Math.round(60*clamp(v)))
}

export function createSkiff(cfg,side,base,stats,policy){
  const {stride=32,warm=28,constant,rule}=cfg
  if(!Number.isInteger(stride)||stride<16||stride>240||!Number.isInteger(warm)||warm<2||
    !Array.isArray(stats)||stats.length!==8||constant!==undefined&&(!Number.isInteger(constant)||constant<0||constant>=modes.length)||
    rule&&!(Array.isArray(rule)&&rule.length===8&&rule.every(Number.isFinite)))throw Error('Invalid Skiff configuration')
  const choose=policy??(constant===undefined?predictor(cfg):()=>constant)
  const look=watch(),observe=tracks(),lag=lagFilter(),edge=side*z/2
  let last,out,code=0,visits=0,changes=0,health=1,heat=0,due=warm
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return out
    last=f.tick
    const prior=out,a=base(f),s=look(f),l=lag.observe(f)
    const apply=p=>out=lag.remember(l,p)
    heat=heat*.94**l.dt+Math.max(0,health-f.healthFraction)
    health=f.healthFraction
    if(!s)return apply(a)
    const shots=observe(s.t,s.pellets)
    if(!a.fire||s.age>13||s.t<warm)return apply(a)
    const decide=s.t>=due&&s.age<=4
    if(!code&&!decide)return apply(a)
    const cost=field(s,shots,edge,stats[0],delay(l),prior??a)
    if(decide){
      const state=pack(s,l,f,a,edge,visits?code:-1,heat,shots,cost,stats)
      code=choose(state,s.t,visits)
      if(!Number.isInteger(code)||code<0||code>=modes.length)throw Error('Invalid Skiff action')
      due=s.t+stride
      visits++
    }
    const next=code?steer(rule??modes[code],s,cost,a,prior??a):a
    if(next!==a)changes++
    return apply(next)
  }
  act.sample=()=>({visits,changes,code})
  return act
}
