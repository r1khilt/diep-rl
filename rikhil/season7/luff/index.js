// Change course only after a sustained fight. Both training and live
// inference use the same rolling window of camera frames.
import {z} from '../builds.js'
import {values} from './tree.js'
import {fan} from '../prismarc/index.js'
import {lagFilter} from '../drift/filter.js'
import {sensor} from '../sextant/sense.js'
import {apply,streamGate} from '../trim/index.js'
import {scene,intercept} from '../gust/index.js'
import {choose,prediction,window} from '../tandem/index.js'

export const names=['Pilot','Step','Drive','Inside','Sweep','Pace','Hook','Draw','Rush','Coast','Arc']
const q=x=>Math.round(60*Math.max(-2,Math.min(2,x)))
const fixed=[0,2,3,5,7,8]
function tactic(code,s,l,base,level,heat,elapsed){
  if(!code||!s||s.age>8||!base.fire||heat>.18)return base
  if(code<fixed.length)return apply(fixed[code],s,l,base,level,heat)
  // Change the approach as the fight evolves. Keep the pilot running even
  // during the first movement so it can resume with its own history intact.
  const phase=elapsed%144
  if(code===6)return apply(phase<54?6:phase<110?5:3,s,l,base,level,heat)
  if(code===7)return apply(phase<55?6:0,s,l,base,level,heat)
  if(code===8)return apply(phase<68?4:5,s,l,base,level,heat)
  if(code===9)return apply(6,s,l,base,level,heat)
  const aim=intercept(s,l,base,.55)
  return apply(5,s,l,aim,level,heat)
}

export function createLuff(p,side,base,level,select){
  const {warm=384,nets,forest,constant,margin,penalty}=p
  if(!Number.isInteger(warm)||warm<128||warm>950||!Number.isInteger(level)||level<0||level>7)
    throw Error('Invalid Luff timing or speed')
  const decide=select??(constant===undefined?
    rows=>choose(forest?values(forest,rows):prediction(rows,nets),margin,penalty):()=>constant)
  const lag=lagFilter(),watch=sensor(side*z/2),mirror=fan(),rows=[]
  // A separate camera-only veto can preserve a specialist for mirror
  // duels without requiring a stream of the same size in every class.
  if(p.preserveMirror!==undefined&&typeof p.preserveMirror!=='boolean')throw Error('Invalid mirror veto')
  const permit=p.guard?streamGate(p.guard):null,detector=p.guard||p.preserveMirror?fan():null
  let blocked=false
  let last,first,out,hp=1,heat=0,lastHit=0,code,at,seen=false,interval=0
  let minimum=Infinity,maximum=0,distance=0,visible=0,frames=0,shots=0,large=0,turns=0,spin=0
  let lastSample=-Infinity,changes=0
  const act=f=>{
    if(!f?.alive)return {}
    if(f.tick===last)return out
    last=f.tick
    const a=base(f),t=f.tick-(first??=f.tick)
    // The optional gate watches the entire duel. Preserve the original
    // feature window and pilot state when the gate permits a decision.
    if(detector){
      if(blocked)return out=a
      const status=permit?permit(f):1
      if(status<0||detector(f)){blocked=true;return out=a}
      if(!status&&t>=warm){blocked=true;return out=a}
    }
    // Save the cost of object tracking during ordinary short games.
    if(code===0||t<warm-192)return out=a
    const l=lag.observe(f),s=watch(f,l),loss=Math.max(0,hp-f.healthFraction)
    hp=f.healthFraction
    heat=heat*.96**l.dt+loss
    if(loss>0)lastHit=t
    if(code===undefined){
      interval=Math.max(interval,l.dt)
      frames++
      seen||=mirror(f)
      if(s&&s.age===0){
        minimum=Math.min(minimum,s.d)
        maximum=Math.max(maximum,s.d)
        visible++
        distance+=s.d
        const velocity=s.nx*s.vy-s.ny*s.vx
        if(Math.abs(velocity)>1.2){
          if(spin&&spin!==Math.sign(velocity))turns++
          spin=Math.sign(velocity)
        }
        for(const b of s.shots)if(b.sides===1&&b.steps){
          shots++
          if(b.r===14)large++
        }
      }
      const ready=t>=warm&&visible>=6&&hp>=.27&&heat<.115&&s&&s.age<=2&&a.fire
      if(s&&visible&&s.age<=2&&(ready||t-lastSample>=20)){
        const x=scene({...s,t},l,a,hp,heat,-1,interval)
        const extra=[level/7,visible/frames,minimum/600,maximum/800,
          (s.d-distance/visible)/200,turns/8,+seen,large/Math.max(1,shots),
          Math.min(1,(t-lastHit)/180),shots/visible/8,side/5000]
        for(const [i,v] of extra.entries())x[29+i]=q(v)
        rows.push(x)
        if(rows.length>window)rows.shift()
        lastSample=t
      }
      if(!ready)return out=lag.remember(l,a)
      code=decide(rows,t)
      if(!Number.isSafeInteger(code)||!names[code])throw Error('Invalid Luff option')
      at=t
    }
    const command=tactic(code,s,l,a,level,heat,t-at)
    if(command!==a)changes++
    return out=lag.remember(l,command)
  }
  act.sample=()=>({code:code??null,at:at??null,changes})
  return act
}
