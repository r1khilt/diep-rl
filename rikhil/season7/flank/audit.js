// Compare visible shapes with nominal rounded silhouettes in both engines.
import {native} from '../phase/native.js'
import {isolated} from '../fairness/round.js'
import {compileAway} from '../away.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {Flank} from './lock.js'
import {Squall} from './arena.js'
import {Quay} from './box.js'
const make=duelWorker(),play=native(isolated(compileAway())),seed=1030900000,n=2,limit=620
const summary={}
for(const [id,enemy] of Object.entries({Quay,Squall}))for(const mode of ['primary','native']){
  const result=summary[id+'/'+mode]={games:0,ticks:0,shapes:{},opponent:{}}
  for(let j=0;j<n;j++)for(const seat of [0,1]){
    const inspect=(i,f)=>{
      const images=i===seat?result.shapes:result.opponent
      for(const o of f.entities)if(!o.self&&o.color===15){
        const key=o.sides+'-'+o.radius
        images[key]=(images[key]??0)+1
      }
    }
    const policies=[Flank,enemy]
    if(mode==='native'){
      const q=play({policies,seed:seed+j,limit,seat,inspect})
      result.ticks+=q.ticks
    }else{
      if(seat)policies.reverse()
      const sim=make(options(seed+j),'center',policies.map(p=>p.build))
      const actors=policies.map(p=>createAgent(p,3000))
      let f=sim.observe(),t=0
      for(;t<limit&&sim.audit().every(g=>g.health>0);t++)
        f=sim.step(actors.map((bot,i)=>{inspect(i,f[i]);return bot(f[i])}))
      result.ticks+=t
    }
    result.games++
  }
}
console.log(JSON.stringify({seed,n,limit,summary}))
