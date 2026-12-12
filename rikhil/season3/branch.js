// Inspect one training loss. Choose the first suitable case before branching.
import { readFileSync,writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { recordEpisode,restoreEpisode } from '../sim/branch.js'
import { createPenta } from '../duel/progression.js'
import { createScout } from '../season2/policy.js'
const load = file=>JSON.parse(readFileSync(file+'.json'))
const relay=load('dashboard/relay'), legacy=load('dashboard/penta')
const contender=load('models/challenger')
const stage=load('dashboard/search').stages[1]
const chosen=stage.games.find(g=>g.id===0 && g.opponent==='Legacy' && g.result<0 && g.ticks>300)
  ?? stage.games.find(g=>g.id===0 && g.opponent==='Legacy')
const {seat,seed,delay}=chosen
const options={players:2,seed,side:7000,shapes:100}
if(delay) Object.assign(options,{inputTicks:1,viewTicks:1,jitterTicks:1})
function policies(weights){
  const bots=[createScout(weights,options.side),createPenta(legacy)]
  return seat ? bots.reverse() : bots
}
const trace=recordEpisode(options)
const original=policies(relay)
let frames=trace.observe()
const pivot=Math.min(500,Math.floor(chosen.ticks/2))
for(let t=0;t<pivot;t++) frames=trace.step(original.map((act,i)=>act(frames[i])))
const data=trace.checkpoint()
writeFileSync('models/branch.json',JSON.stringify(data))
function branch(weights) {
  const agents=policies(weights)
  const {sim,finish}=restoreEpisode(load('models/branch'),agents,true)
  let view=sim.observe(), ticks=pivot
  const path=[]
  function sample() {
    const positions=sim.audit().map(p=>[Math.round(p.x),Math.round(p.y),p.level])
    path.push([ticks,...(seat ? positions.reverse() : positions)])
  }
  sample()
  while(ticks<stage.limit && view.every(f=>!f||f.alive)){
    view=sim.step(agents.map((act,i)=>act(view[i])))
    if(++ticks%25===0) sample()
  }
  if(path.at(-1)[0]!==ticks) sample()
  const farm=finish()
  return {ticks,path,xp:[farm[seat].polygonXP,farm[1-seat].polygonXP],
    result:Number(view[seat].alive)-Number(view[1-seat].alive)}
}
const base=branch(relay)
assert.equal(base.ticks,chosen.ticks)
assert.equal(base.result,chosen.result)
assert.deepEqual(base.xp,chosen.xp)
const alternative=branch(contender)
assert.deepEqual(base.path[0],alternative.path[0])
writeFileSync('dashboard/branch.json',JSON.stringify({seed,seat,pivot,base,alternative}))
console.log('Verified branch',seed,pivot,base.result,alternative.result,base.xp,alternative.xp)
