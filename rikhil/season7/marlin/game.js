import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {profile,receiver} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {marlin} from './index.js'

let make
export function game(spec,task,policy){
  const {seed,seat,enemy,mode}=task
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
  const bot=marlin(createAgent(pilot,p.side),p.side,policy)
  const actors=order([bot,createAgent(rival,p.side)])
  const peers=transport&&actors.map((a,i)=>receiver(a,seed,i,transport))
  while(ticks<limit&&state.every(g=>g.health>0)){
    frames=sim.step(actors.map((a,i)=>peers?peers[i].sample(frames[i],ticks):a(frames[i])))
    state=sim.audit()
    ticks++
  }
  const hp=order(state.map(s=>s.health))
  return [Number(hp[0]>0)-Number(hp[1]>0),ticks]
}
