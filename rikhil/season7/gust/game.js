import {createQuasar} from '../quasar/index.js'
import {createBriar} from '../briar/index.js'
import {createEclipse} from '../eclipse/index.js'
import {createVesper} from '../vesper/index.js'
import {soloFeeds} from '../orion/feeds.js'
import {delayed} from '../tern/feeds.js'
import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {rng} from '../../sim/engine.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {receiver,profile} from '../transfer/stress.js'
import {attach} from '../throughput/view.js'
import {modes} from '../polar/bench.js'
import {createGust,actions} from './index.js'
import {createSkiff} from '../skiff/index.js'
import {createKnot} from '../knot/index.js'
import {createTrim} from '../trim/index.js'

const types={
  fog:{condition:'open',transport:{inputTicks:2,viewTicks:2,jitterTicks:2,drop:.15,burst:3}},
  haze:{condition:'arena',transport:{inputTicks:2,viewTicks:3,jitterTicks:2,drop:.14,burst:4}},
  storm:{condition:'standard',transport:{inputTicks:3,viewTicks:3,jitterTicks:3,drop:.23,burst:5}},
  gust:{condition:'danny',transport:{inputTicks:1,viewTicks:2,jitterTicks:1,drop:.22,burst:3}},
  wake:{condition:'open',transport:{inputTicks:3,viewTicks:1,jitterTicks:2,drop:.16,burst:2}},
  crest:{condition:'standard',transport:{inputTicks:2,viewTicks:1,jitterTicks:1,drop:.1,burst:4}}
}
export const variants={...modes,...types,...soloFeeds,...delayed}
// Without replacement at the first intervention, uniform with a chance of
// deferring to the pilot on later decisions. The anchor is always unaltered.
export function behavior({seed,seat},replica,exploreAnchor=false){
  const random=rng((seed*2+seat)^0x618345a1)
  const codes=actions.slice(1).map((_,i)=>i+1)
  for(let i=codes.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[codes[i],codes[j]]=[codes[j],codes[i]]
  }
  // For larger collections, let exploratory branches choose the pilot
  // as their first action too. Their continuation still explores.
  if(exploreAnchor)codes.splice(Math.floor(random()*(codes.length+1)),0,0)
  const draw=rng(seed^Math.imul(replica+2*seat,0xb67e1459))
  return index=>replica===0?0:index===0?codes[replica-1]:
    draw()<.25?0:1+Math.floor(draw()*(actions.length-1))
}
// Precommit to one point on the unmodified trajectory. No access to its
// return, number of decisions or health is needed to choose the index.
export function intervention(spec,{seed,seat}){
  if(spec.fork===undefined)return 0
  return Math.floor(spec.fork*rng((seed*2+seat)^0x2ae31d44)())
}
export function selector(spec,task,replica){
  if(spec.fork===undefined)return behavior(task,replica,spec.exploreAnchor)
  const at=intervention(spec,task),code=behavior(task,replica,false)(0)
  return index=>index===at?code:0
}
export function prefix(g,first,at){
  assert.ok(g.visits>at&&first.visits>at)
  for(let i=0;i<=at;i++){
    for(const k of [0,2,3])assert.equal(g.rows[i][k],first.rows[i][k])
    if(i<at)assert.equal(g.rows[i][1],first.rows[i][1])
  }
}
let make
export function play(spec,task,{replica=0,policy,view='stock',record=false}={}){
  const {pilot,bench,limit,stride}=spec
  const {seed,seat,enemy,condition}=task
  const foe=bench[enemy],ordered=v=>seat?[v[1],v[0]]:v
  const mode=variants[condition],p=options(seed,mode.condition)
  const links=mode.transport&&ordered([mode.transport,mode.rivalTransport??mode.transport])
  if(mode.rivalTransport!==undefined){
    p.seatTiming=links.map(settings=>{
      const {inputTicks,viewTicks,jitterTicks}=profile(settings)
      return {inputTicks,viewTicks,jitterTicks}
    })
  }else if(mode.transport){
    const {inputTicks,viewTicks,jitterTicks}=profile(mode.transport)
    Object.assign(p,{inputTicks,viewTicks,jitterTicks})
  }
  const layout={danny:'spread',open:'spread',arena:'arena'}[mode.condition]??'center'
  const sim=attach((make??=duelWorker())(p,layout,ordered([pilot.build,foe.build])),view)
  let state=sim.audit(),frames=sim.observe(),ticks=0
  const initial=ordered(state.map(s=>s.health))
  const rows=[],sample=selector(spec,task,replica)
  const recorder=(packed,t,index)=>{
    assert.equal(rows.length,index)
    const code=sample(index)
    // Health is observed by the evaluation harness only. The sampler never
    // sees it. Set terminal potential to zero when computing shaped rewards.
    const h=ordered(state.map(s=>s.health))
    const phi=.45*(h[0]/initial[0]-h[1]/initial[1])
    rows.push([t,code,Math.round(1e5*phi),Buffer.from(packed.buffer).toString('base64')])
    return code
  }
  const optionsForActor=policy??{stride,constant:0},base=createAgent(pilot,p.side)
  const sampler=record?recorder:undefined
  const main=spec.adapter==='vesper'
    ?createVesper(optionsForActor,p.side,base,pilot.build.stats,sampler)
    :spec.adapter==='eclipse'
    ?createEclipse(optionsForActor,p.side,base,pilot.build.stats,sampler)
    :spec.adapter==='briar'
    ?createBriar(optionsForActor,p.side,base,pilot.build.stats,sampler)
    :spec.adapter==='quasar'
    ?createQuasar(optionsForActor,p.side,base,pilot.build.stats,sampler)
    :spec.adapter==='skiff'
    ?createSkiff(optionsForActor,p.side,base,pilot.build.stats,sampler)
    :spec.adapter==='knot'
    ?createKnot(optionsForActor,p.side,base,pilot.build.stats,sampler)
    :spec.adapter==='trim'
    ?createTrim(optionsForActor,p.side,base,pilot.build.stats[4],sampler)
    :createGust(optionsForActor,p.side,base,sampler)
  const actors=ordered([main,createAgent(foe,p.side)])
  const peers=links&&actors.map((f,i)=>receiver(f,seed,i,links[i]))
  while(ticks<limit&&state.every(q=>q.health>0)){
    frames=sim.step(actors.map((f,i)=>peers?peers[i].sample(frames[i],ticks):f(frames[i])))
    ticks++
    state=sim.audit()
  }
  const hp=ordered(state.map(s=>s.health)),result=Number(hp[0]>0)-Number(hp[1]>0)
  const {changes,visits}=main.sample()
  return {result,ticks,timeout:hp.every(v=>v>0),hp,visits,changes,...(record?{rows}:{})}
}
export function collect(spec,q,view=spec.view){
  const run=replica=>play(spec,q,{replica,view,record:true})
  const first=run(0),group=[first]
  assert.equal(first.changes,0)
  const at=intervention(spec,q)
  if(first.visits>at)for(let i=1;i<spec.group;i++){
    const g=run(i)
    // Every arm must have the same observation and potential before acting.
    prefix(g,first,at)
    if(!g.changes)assert.deepEqual([g.ticks,g.hp],[first.ticks,first.hp])
    group.push(g)
  }
  return group
}
