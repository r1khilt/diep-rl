// Offline probes only. Inspect the simulator at the evaluator boundary.
// No privileged values are fed back into a controller.
import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {createBooster,loadNet,boosterBuild} from '../../versus/booster.js'
import {duel,options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {read} from '../../season6/common.js'

const seed=375000001,make=duelWorker(),net=loadNet(),spec=boosterBuild(net)
const sim=make({side:3000,seed,inputTicks:2},'center',[spec,spec])
const {e,clients}=sim.server()
const start=e.game.tick,samples=[]
const fake={meta:net.meta,act:()=>{samples.push(e.game.tick-start);return [1,0,0]}}
const direct=createBooster(fake,{e,game:e.game,client:clients[1],delay:2})
const initial=sim.audit(),moves=[],aim=[]
for(let tick=0;tick<12;tick++){
  sim.step([{dx:1,aimX:.5,aimY:0},direct()])
  moves.push(sim.audit().map((a,i)=>+(a.x-initial[i].x).toFixed(4)))
  aim.push(+clients[0].inputs.mouse.x.toFixed(2))
}
assert.deepEqual(samples,[0,2,4,6,8,10])
const next=make({side:3000,seed:seed+1},'center',[spec,spec])
assert.equal(next.server().e.maskedClassIds.size,0,'Previous Booster mask survived the reset')
console.log({samples,moves,aim,maskBeforeNextBooster:[...next.server().e.maskedClassIds]})

// Independently step the same primary duel using one direct invocation per
// tick with two ticks of delay and one camera decision every two ticks.
const actor=read('models/sieve.json'),limit=64
for(const seat of [0,1]){
  const pair=[actor.build,spec]
  if(seat)pair.reverse()
  const sim=make(options(seed+seat,'arrival'),'arrival',pair)
  const {e,clients}=sim.server()
  const act=createAgent(actor,sim.profile.side)
  const direct=createBooster(net,{e,game:e.game,client:clients[1-seat],delay:2,limit})
  let f=sim.observe(),held
  const expected=[]
  for(let t=0;t<=limit;t++){
    const pos=sim.audit().map(p=>[Math.round(p.x),Math.round(p.y),Math.round(p.health)])
    if(seat)pos.reverse()
    expected.push(pos)
    if(t===limit||pos.some(p=>p[2]<=0))break
    if(t%2===0)held=act(f[seat])
    const actions=[held,direct()]
    if(seat)actions.reverse()
    f=sim.step(actions)
  }
  const actual=duel({seed:seed+seat,policies:[actor,{booster:'models/danny-fix3-2650'}],seat,condition:'arrival',limit,stride:1})
  assert.deepEqual(actual.trace.map(r=>r.slice(1,3)),expected)
}
console.log('Arrival replay matches direct PPO sampling every two ticks with delay two in both seats.')
