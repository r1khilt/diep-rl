import {rng} from '../../sim/engine.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {profile,receiver} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {makeTiller} from './index.js'

let make
export function game(spec,task,policy,train=false){
  const {seed,seat,enemy,mode,draw}=task
  const {pilot,limit,bench}=spec
  const rival=bench[enemy],order=a=>seat?a.toReversed():a
  const {condition,transport}=modes[mode],p=options(seed,condition)
  if(transport){
    const {inputTicks,viewTicks,jitterTicks}=profile(transport)
    Object.assign(p,{inputTicks,viewTicks,jitterTicks})
  }
  const layout={open:'spread',danny:'spread',arena:'arena'}[condition]??'center'
  const sim=(make??=duelWorker())(p,layout,order([pilot.build,rival.build]))
  let frames=sim.observe(),state=sim.audit(),ticks=0
  const decisions=[],health=()=>order(state.map(s=>s.health)),initial=health()
  // The environment records health for rewards. It does not return it to
  // the decision function. Live inference has neither callback nor sampler.
  const capture=q=>decisions.push({...q,hp:health()})
  const bot=makeTiller(policy,p.side,createAgent(pilot,p.side),train?rng(draw):null,train?capture:null)
  const actors=order([bot,createAgent(rival,p.side)])
  const peers=transport&&actors.map((a,i)=>receiver(a,seed,i,transport))
  while(ticks<limit&&state.every(g=>g.health>0)){
    frames=sim.step(actors.map((a,i)=>peers?peers[i].sample(frames[i],ticks):a(frames[i])))
    state=sim.audit()
    ticks++
  }
  const hp=health(),result=Number(hp[0]>0)-Number(hp[1]>0)
  for(const [i,q] of decisions.entries()){
    const next=decisions[i+1]?.hp??hp
    const delta=(q.hp[1]-next[1])/initial[1]-(q.hp[0]-next[0])/initial[0]
    q.reward=spec.damage*delta+(i===decisions.length-1?result:0)
    delete q.hp
  }
  return {result,hp,ticks,timeout:hp.every(v=>v>0),decisions,...bot.sample()}
}
