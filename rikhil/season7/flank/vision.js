// Inspect both delivered camera streams from the evaluator only. The two
// controllers remain separate and never receive the paired indicators.
import {createAgent} from '../../season4/agents.js'
import {native} from '../phase/native.js'
import {isolated} from '../fairness/round.js'
import {compileAway} from '../away.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {Flank} from './lock.js'
import {Squall} from './arena.js'
import {summarize} from '../league.js'

const make=duelWorker(),away=native(isolated(compileAway()))
const seed=1030700000,n=8,limit=1500
function measure(condition,seed,seat,policy){
  const policies=[policy,Squall],counts={total:0,both:0,neither:0,onlyFlank:0,onlySquall:0,high:0,far:0}
  const frames=[]
  function inspect(i,f){
    frames[i^seat]=f
    if(i!==1)return
    const [a,b]=frames
    if(a.tick!==b.tick)throw Error('Unpaired camera observations')
    const see=(q,r)=>q.entities.find(o=>o.color===15&&o.sides===1&&o.radius===r&&!o.self)
    const u=see(a,29),v=see(b,34)
    counts.total++
    counts[u?v?'both':'onlyFlank':v?'onlySquall':'neither']++
    if(u&&!v&&Math.abs(u.y)/.85>574)counts.high++
    if(u&&!v&&Math.abs(u.x)/.85>994)counts.far++
  }
  let game
  if(condition==='native')game=away({policies,seed,seat,limit,inspect})
  else{
    const sides=seat?policies.toReversed():policies
    const p=options(seed,condition)
    const sim=make(p,condition==='danny'?'spread':'center',sides.map(w=>w.build))
    const players=sides.map(w=>createAgent(w,p.side))
    let frames=sim.observe(),ticks=0,hp=sim.audit()
    while(ticks<limit&&hp.every(s=>s.health>0)){
      frames=sim.step(players.map((act,i)=>{inspect(i,frames[i]);return act(frames[i])}))
      ticks++
      hp=sim.audit()
    }
    game={ticks,result:Number(hp[seat].health>0)-Number(hp[1-seat].health>0),timeout:hp.every(s=>s.health>0)}
  }
  return {seed,seat,condition,ticks:game.ticks,result:game.result,timeout:game.timeout,counts}
}
const groups={}
for(const [idx,condition] of ['native','standard','danny'].entries()){
  const rows=[]
  for(let i=0;i<n;i++)for(const seat of [0,1])rows.push(measure(condition,seed+idx*n+i,seat,Flank))
  const counts={}
  for(const {counts:c} of rows)for(const [key,value] of Object.entries(c))counts[key]=(counts[key]??0)+value
  groups[condition]={stats:summarize(rows),counts,rows}
  console.error(condition,groups[condition].stats,counts)
}
console.log(JSON.stringify({seed,n,limit,groups}))
