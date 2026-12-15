import {lagFilter} from '../drift/filter.js'
import {z} from '../builds.js'
import {sensor,encode,depth} from './sense.js'
import {actions,correct} from './options.js'
import {selector,best} from './network.js'
import {pattern} from '../orrery/pattern.js'
import {compileHalyard} from '../halyard/network.js'

// The exported parameters are frozen during simulation. Reuse read-only
// tensors across duels, while controllers keep all observations per game.
const cached=new WeakMap()
export function tactic(actor){
  if(actor.mode!=='halyard')return selector(actor)
  if(!cached.has(actor)){
    const forward=compileHalyard(actor)
    cached.set(actor,h=>best(forward(h)))
  }
  return cached.get(actor)
}

export function createSextant(weights,side,base){
  if(weights.build?.tank!==42||!weights.surgeTrap||!weights.haloaim)
    throw Error('Sextant requires the Equinox pilot')
  return controller(side,base,tactic(weights.sextant),weights.sextant.requireNarrow)
}

// The first choice happens entirely on a shared, unmodified pilot prefix.
// The chosen tactic then lasts until the episode ends. Repeated frames must
// not update the clock, decision history or hidden state.
export function controller(side,base,choose,requireNarrow=false){
  const lag=lagFilter(),watch=sensor(side*z/2),history=[]
  const allow=requireNarrow&&pattern(requireNarrow==='offset')
  let last,command,decision,changes=0
  const act=f=>{
    if(!f?.alive)return base(f)
    if(last===f.tick)return command
    last=f.tick
    const a=base(f),l=lag.observe(f),s=watch(f,l)
    const narrow=allow&&!decision&&allow(f)
    if(s&&!decision){
      history.push(encode(s,a))
      if(history.length>depth)history.shift()
      if(s.family&&s.t>=16&&s.age<=5&&history.length>=4&&
          (s.family!=='split'||!allow||narrow)){
        const choice=choose(history,s.family)
        if(!Number.isSafeInteger(choice)||choice<0||choice>=actions.length)throw Error('Invalid Sextant option')
        decision={family:s.family,t:s.t,history,choice}
      }
    }
    const out=decision?correct(s,l,a,decision.choice):a
    if(out!==a)changes++
    return command=lag.remember(l,out)
  }
  act.decisionData=()=>({decision,changes})
  act.sample=()=>decision?{t:decision.t,choice:decision.choice,family:decision.family,changes}:{changes:0}
  return act
}
