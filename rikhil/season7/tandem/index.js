// One irreversible choice between long-horizon strategies, conditioned on
// the same public history that the frozen pilot received.
import {z} from '../builds.js'
import {lagFilter} from '../drift/filter.js'
import {scene,decode} from '../gust/index.js'
import {apply} from '../trim/index.js'
import {compile} from '../memory/network.js'
import {fan} from '../prismarc/index.js'
import {sensor} from '../sextant/sense.js'

export const names=['Pilot','Plain','Orbit','Current','Flip','Duelist','Flow','Still','Drive','Outside','Inside']
const stance=[3,6,5]
const q=x=>Math.round(60*Math.max(-2,Math.min(2,x)))
export const window=8

export function choose(values,margin=0,penalty=0){
  if(!values.length||values.some(a=>a.length!==names.length||!a.every(Number.isFinite)))throw Error('Invalid value table')
  if(![margin,penalty].every(x=>Number.isFinite(x)&&x>=0))throw Error('Invalid Tandem threshold')
  let best=0,score=margin
  for(let i=1;i<names.length;i++){
    let avg=0,m2=0
    for(const row of values){
      const v=row[i]-row[0]
      avg+=v/values.length
      m2+=v*v/values.length
    }
    const candidate=avg-penalty*Math.sqrt(Math.max(0,m2-avg*avg))
    if(candidate>score){best=i;score=candidate}
  }
  return best
}
export function prediction(history,nets){
  if(!history.length||history.length>window||!Array.isArray(nets)||!nets.length)throw Error('Missing Tandem history or weights')
  return nets.map(net=>{
    const infer=compile(net)
    let values
    for(const row of history)values=infer(decode(row)).logits
    return Array.from(values)
  })
}
export function createTandem(cfg,side,base,create,select){
  const {warm=72,experts,constant,nets,margin=0,penalty=0}=cfg
  if(!Number.isInteger(warm)||warm<32||warm>300||!experts)throw Error('Invalid Tandem pilot')
  const decide=select??(constant===undefined
    ?rows=>choose(prediction(rows,nets),margin,penalty):()=>constant)
  const sense=sensor(side*z/2),lag=lagFilter(),detector=fan()
  const prefix=[],rows=[]
  let last,out,code,expert,seen=false,maxGap=0,lastSample=-Infinity,hit=0,hp=1
  let regular=true,half=true,frames=0,visible=0,largest=0,nearest=Infinity,turns=0,spin=0
  const stats={at:null,code:null}
  const act=f=>{
    if(!f?.alive)return {}
    if(last===f.tick)return out
    last=f.tick
    if(expert)return out=expert(f)
    const a=base(f)
    if(code===0)return out=a
    const l=lag.observe(f),s=sense(f,l)
    const {dt,t}=l
    hit=hit*.96**dt+Math.max(0,hp-f.healthFraction)
    hp=f.healthFraction
    if(code===undefined){
      if(dt!==0){regular&&=dt===1;half&&=dt===2}
      maxGap=Math.max(maxGap,dt)
      frames++
      seen||=detector(f)
      if(s&&s.age===0){
        visible++
        largest=Math.max(largest,s.d)
        nearest=Math.min(nearest,s.d)
        const v=s.nx*s.vy-s.ny*s.vx
        if(Math.abs(v)>1){
          if(spin&&Math.sign(v)!==spin)turns++
          spin=Math.sign(v)
        }
      }
      const ready=seen&&t>=warm&&s&&s.age<=2&&a.fire
      if(s&&s.age<=2&&(ready||t-lastSample>=8)){
        const x=scene(s,l,a,hp,hit,-1,maxGap)
        const phase=t*Math.PI/8
        const extra=[+regular,+half,visible/frames,largest/800,nearest/600,
          (s.d-nearest)/300,turns/8,+seen,Math.cos(phase),Math.sin(phase),spin]
        for(let j=0;j<extra.length;j++)x[29+j]=q(extra[j])
        rows.push(x)
        if(rows.length>window)rows.shift()
        lastSample=t
      }
      if(!ready){
        prefix.push(f)
        if(prefix.length>96)prefix.shift()
        return out=lag.remember(l,a)
      }
      code=decide(rows,t)
      if(!Number.isSafeInteger(code)||!names[code])throw Error('Unknown Tandem action')
      stats.at=t;stats.code=code
      if(code>=1&&code<=7){
        const weights=experts[names[code]]
        if(!weights||weights.tandem)throw Error('Missing or recursive expert')
        expert=create(weights,side)
        for(const prior of prefix)expert(prior)
      }
      prefix.length=0
      if(expert)return out=expert(f)
    }
    return out=lag.remember(l,code===0?a:apply(stance[code-8],s,l,a,7,hit))
  }
  act.sample=()=>stats
  return act
}
