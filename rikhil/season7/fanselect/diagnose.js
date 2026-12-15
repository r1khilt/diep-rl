import {read} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {fixed,rivals} from './arena.js'
const make=duelWorker(),seed=1210210000,n=3,limit=1500
const results={}
for(const [id,policy] of Object.entries({base:fixed.alternate,learned:read('season7/fanselect/local.json')})){
  const usage={games:0,ticks:0,visible:0,close:0,medium:0,far:0,pinned:0,distance:0,damage:0,inflicted:0}
  const rows=[]
  for(let j=0;j<n;j++)for(const seat of [0,1]){
    const order=a=>seat?a.toReversed():a,players=order([policy,rivals.Squall])
    const sim=make(options(seed+j),'center',players.map(w=>w.build))
    const bots=players.map(w=>createAgent(w,3000))
    let f=sim.observe(),t=0
    const data=sim.watchDamage()
    for(;t<limit&&sim.audit().every(q=>q.health>0);t++){
      const q=f[seat]
      const rival=q.entities.find(o=>o.color===15&&o.radius===34&&o.sides===1)
      if(rival){
        usage.visible++
        const d=Math.hypot(rival.x,rival.y)
        usage.distance+=d
        usage[d<300?'close':d<570?'medium':'far']++
      }
      if(Math.max(Math.abs(q.gridX),Math.abs(q.gridY))>570)usage.pinned++
      f=sim.step(bots.map((a,i)=>a(f[i])))
    }
    const [own,other]=order(data())
    usage.damage+=own.enemy;usage.inflicted+=other.enemy
    usage.games++
    usage.ticks+=t
    rows.push([j,seat,t,own.enemy,other.enemy])
  }
  console.error(id,usage)
  results[id]={usage,rows}
}
console.log(JSON.stringify({seed,n,limit,results}))
