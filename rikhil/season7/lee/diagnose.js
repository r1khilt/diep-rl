// For deterministic channels, a visible emission follows the corresponding
// packet by the two transport delays and the two ordinary engine ticks.
// Use that known alignment only to score the two online estimators.
import {shot} from '../phase/lock.js'
import {nextGroup} from '../transfer/latency/clock.js'
import {fanClock} from '../striker/index.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {receiver} from '../transfer/stress.js'
import {releaseClock} from './index.js'
import {profiles,Tidal,training} from './panel.js'

const make=duelWorker()
const seed=980030000,n=3,stats={}
for(const name of ['clean','view','fixed']){
  const transport=profiles[name],delay=2+(transport.inputTicks??0)+(transport.viewTicks??0)
  for(const [enemy,rival] of Object.entries(training)){
    const q=stats[name+'/'+enemy]={first:[],shots:0,baseline:0,corrected:0}
    for(let i=0;i<n;i++)for(const seat of [0,1]){
      const reverse=a=>seat?a.toReversed():a
      const game=make({...options(seed+i),...transport},'center',reverse([Tidal.build,rival.build]))
      const clock=releaseClock(),old=fanClock(),history=[]
      const play=createAgent(Tidal,3000)
      let first=false
      const inspect=f=>{
        const t=f.tick
        const row=f.entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&o.x**2+o.y**2<73**2)
        const s=clock(t,row),pellet=shot(row)
        const {group}=old(t,1,row.some(o=>o.radius===14),row.filter(o=>o.radius===10).length)
        history[t]=[group,s?nextGroup(t,s.offset,s.offset):group]
        if(pellet){
          if(!first){q.first.push(t);first=true}
          if(t-delay>=16&&history[t-delay]){
            q.shots++
            const [a,b]=history[t-delay]
            q.baseline+=Number(a===pellet.group)
            q.corrected+=Number(b===pellet.group)
          }
        }
        return play(f)
      }
      const peers=reverse([inspect,createAgent(rival,3000)]).map((a,j)=>receiver(a,seed+i,j,transport))
      let f=game.observe()
      for(let t=0;t<150&&game.audit().every(g=>g.health>0);t++)f=game.step(peers.map((p,j)=>p.sample(f[j],t)))
    }
  }
}
console.log(JSON.stringify({seed,n,stats}))
