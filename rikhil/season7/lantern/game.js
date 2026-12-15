import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {profile,receiver} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {createLantern} from './index.js'

let make
export function game(player,rival,{seed,seat,mode},limit=1500,observe){
  const order=a=>seat?a.toReversed():a
  const {condition,transport}=modes[mode],p=options(seed,condition)
  if(transport){
    const {inputTicks,viewTicks,jitterTicks}=profile(transport)
    Object.assign(p,{inputTicks,viewTicks,jitterTicks})
  }
  const layout={open:'spread',danny:'spread',arena:'arena'}[condition]??'center'
  const sim=(make??=duelWorker())(p,layout,order([player.build,rival.build]))
  let frames=sim.observe(),state=sim.audit(),ticks=0
  const base=player.lantern?null:createAgent(player,p.side)
  const play=player.lantern?createLantern(player.lantern,p.side,player.pilot,createAgent):base
  const actor=observe?f=>{const a=play(f);observe(f,a);return a}:play
  const actors=order([actor,createAgent(rival,p.side)])
  const peers=transport&&actors.map((a,i)=>receiver(a,seed,i,transport))
  while(ticks<limit&&state.every(g=>g.health>0)){
    frames=sim.step(actors.map((a,i)=>peers?peers[i].sample(frames[i],ticks):a(frames[i])))
    state=sim.audit()
    ticks++
  }
  const [a,b]=order(state.map(s=>s.health))
  return [Number(a>0)-Number(b>0),ticks,play.usage?.()??0,play.stats?.()??null]
}
