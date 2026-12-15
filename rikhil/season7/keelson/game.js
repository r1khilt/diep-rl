import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {Vortex} from './bench.js'
let make
export function game(rival,{seed,seat,mode},wrap=a=>a,limit=1500){
  const order=a=>seat?a.toReversed():a
  const p=options(seed,mode)
  const layout={open:'spread',danny:'spread',arena:'arena'}[mode]??'center'
  const sim=(make??=duelWorker())(p,layout,order([Vortex.build,rival.build]))
  let frames=sim.observe(),state=sim.audit(),ticks=0
  const play=wrap(createAgent(Vortex,p.side),p.side)
  const actors=order([play,createAgent(rival,p.side)])
  while(ticks<limit&&state.every(g=>g.health>0)){
    frames=sim.step(actors.map((a,i)=>a(frames[i])))
    state=sim.audit()
    ticks++
  }
  const [a,b]=order(state.map(s=>s.health))
  return [Number(a>0)-Number(b>0),ticks,a,b,play.sample?.()]
}
