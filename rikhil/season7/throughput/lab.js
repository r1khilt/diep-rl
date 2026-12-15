import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {build} from '../builds.js'
import {attach} from './view.js'

// Same duel inputs and health adjudication as season6/duel.js, for two
// camera actors with fixed builds. Verification also invokes that exact duel.
export function laboratory(mode){
  const make=duelWorker()
  return function run({policies,condition,limit,seed,seat},inspect){
    const specs=policies.map(w=>build(w.build.tank,w.build.stats))
    if(seat)specs.reverse()
    const layout={arena:'arena',open:'spread',arrival:'arrival'}[condition]??'center'
    const sim=attach(make(options(seed,condition),layout,specs),mode)
    const agents=policies.map(w=>createAgent(w,sim.profile.side))
    if(seat)agents.reverse()
    const finish=sim.watchDamage(),actions=[null,null]
    let f=sim.observe(),state=sim.audit(),ticks=0
    while(ticks<limit&&state[0].health>0&&state[1].health>0){
      for(let i=0;i<2;i++)if(condition!=='arrival'||ticks%2===0||actions[i]===null)actions[i]=agents[i](f[i])
      if(inspect)inspect(ticks,sim,state,f,actions)
      f=sim.step(actions)
      ticks++
      state=sim.audit()
    }
    if(inspect)inspect(ticks,sim,state,f,null)
    const damage=finish()
    if(seat){state.reverse();damage.reverse()}
    const hp=state.map(q=>q.health)
    return {seed,seat,condition,ticks,limit,hp,result:Number(hp[0]>0)-Number(hp[1]>0),
      timeout:hp[0]>0&&hp[1]>0,hurt:damage.map(g=>g.enemy),first:damage.map(g=>g.firstEnemy)}
  }
}
