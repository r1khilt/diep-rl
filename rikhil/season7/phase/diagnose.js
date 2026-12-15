// Track the angular error of freshly spawned projectiles relative to
// the visible player. This measures timing, not actual hit probability.
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {roster,Cross} from '../sight/config.js'
import {entries} from './variants.js'
import {shot} from './lock.js'

const make=duelWorker()
const angle=o=>Math.atan2(o.y,o.x)
const diff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
const [modes='lag',list='Cross,Phase']=process.argv.slice(2)
for(const c of modes.split(','))for(const id of list.split(',')){
  const policy=id==='Cross'?Cross:entries[id]
  const scores=Array.from({length:6},()=>({n:0,sum:0,near:0}))
  for(let j=0;j<4;j++){
    const config=options(940001000+j,c),side=config.side
    const sim=make(config,c==='arrival'?'arrival':'center',[policy.build,roster.Sparrow.build])
    const a=createAgent(policy,side),b=createAgent(roster.Sparrow,side)
    let [f,g]=sim.observe(),prev,held,enemy
    for(let t=0;t<640;t++){
      if(f&&!f.alive||g&&!g.alive)break
      if(c!=='arrival'||t%2===0){
        held=a(f)
        enemy=b(g)
        if(f&&prev!==f.tick){
          prev=f.tick
          const body=f.entities.find(o=>o.color===15&&o.sides===1&&o.radius===34)
          const row=f.entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&o.x**2+o.y**2<73**2)
          const event=shot(row)
          if(body&&event&&t>35){
            const closest=Math.min(...row.map(o=>diff(angle(o),angle(body))))
            const score=scores[event.group]
            score.n++
            score.sum+=closest*180/Math.PI
            score.near+=Number(closest<.14)
          }
        }
      }
      ;[f,g]=sim.step([held,enemy])
    }
  }
  console.log(c,id,scores.map(({n,sum,near})=>({n,deg:n?Math.round(10*sum/n)/10:null,near})))
}
