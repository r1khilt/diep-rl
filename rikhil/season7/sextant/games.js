import assert from 'node:assert/strict'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {modes} from '../polar/bench.js'
import {profile,receiver} from '../transfer/stress.js'
import {controller} from './index.js'
import {actions} from './options.js'
let make
export function play(q,pilot,enemy,limit,choose){
  const {seed,mode,seat}=q
  const {condition,transport}=modes[mode]
  const p=options(seed,condition)
  if(transport){
    const {inputTicks,viewTicks,jitterTicks}=profile(transport)
    Object.assign(p,{inputTicks,viewTicks,jitterTicks})
  }
  const layout={open:'spread',danny:'spread',arena:'arena'}[condition]??'center'
  const order=xs=>seat?xs.reverse():xs
  const sim=(make??=duelWorker())(p,layout,order([pilot.build,enemy.build]))
  const bot=controller(p.side,createAgent(pilot,p.side),choose)
  const actors=order([bot,createAgent(enemy,p.side)])
  const peers=transport&&actors.map((b,i)=>receiver(b,seed,i,transport))
  let state=sim.audit(),frames=sim.observe(),ticks=0
  while(ticks<limit&&state.every(s=>s.health>0)){
    frames=sim.step(actors.map((b,i)=>peers?peers[i].sample(frames[i],ticks):b(frames[i])))
    ticks++
    state=sim.audit()
  }
  const hp=order(state.map(s=>s.health))
  const {decision,changes}=bot.decisionData()
  return {decision,encoded:[Number(hp[0]>0)-Number(hp[1]>0),ticks,+hp[0].toFixed(4),+hp[1].toFixed(4),changes]}
}
export function collect(q,config){
  const {pilot,limit,bench}=config
  const enemy=bench[q.rival]
  const run=k=>play(q,pilot,enemy,limit,()=>k)
  const base=run(0),outcomes=[base.encoded]
  if(base.decision&&!config.audit)for(let i=1;i<actions.length;i++){
    const arm=run(i)
    assert.deepEqual(arm.decision,{...base.decision,choice:i})
    if(!arm.encoded[4])assert.deepEqual(arm.encoded,base.encoded)
    outcomes.push(arm.encoded)
  }
  return {...q,...base.decision,outcomes}
}
