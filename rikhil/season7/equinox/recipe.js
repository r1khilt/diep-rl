// Freeze one composite. No run-time opponent identity or test configuration.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {Solstice,trials,conditions} from '../solstice/recipe.js'
import {familyOf} from '../wild/field.js'
import {mutate} from '../wild/shards.js'
import {plan} from '../polar/bench.js'
import {digest} from '../matched.js'

export {Solstice}
const load=id=>read('season7/'+id+'.json')
export const surgeTrap={...load('surge/auto0').config,...load('surge/gunner2').config}
export const haloaim={...load('haloaim/fit').selected,cadence:true}
export const Equinox={...Solstice,haloaim,surgeTrap}
export const Halo={...Solstice,haloaim}
export const Trap={...Solstice,surgeTrap}
export const roster=Object.assign({},...trials.map(q=>q.bench))
export const targets=['AutoTrapper','GunnerTrapper','Hunter','Predator']
export const subset=keys=>Object.fromEntries(keys.map(key=>[key,roster[key]]))
export function changed(replicate){
  const bench={}
  for(const [i,key] of targets.entries()){
    const actor=roster[key]
    const rand=rng(1343500000+replicate*100+i)
    const w=mutate(actor,familyOf(actor.build.tank),rand,.97)
    assert.notDeepEqual(actor,w)
    bench[key+'V'+replicate]=w
  }
  return bench
}
const players={Solstice,Equinox}
const design=(seed,n,bench,arms=players,modes=conditions)=>({seed,n,limit:1500,bench,players:arms,conditions:modes})
export const trialsByName={
  ablation:design(1343000000,12,subset(targets),{Solstice,Halo,Trap,Equinox}),
  changes:design(1343100000,12,{...changed(1),...changed(2),...changed(3)}),
  field:design(1343200000,8,roster),
  harder:design(1343300000,16,subset(targets),players,['arena','jitter','loss','far','near','clean']),
  // Balanced changed-opponent replica. More starts with entirely new variants.
  repeat:design(1343400000,24,{...changed(4),...changed(5),...changed(6)})
}
export const pair={seed:1343700000,n:48,limit:2250,players,bench:{...subset(targets),...changed(7),...changed(8)}}
export const path=name=>'runs/s7/equinox-'+name
if(import.meta.main){
  console.log('Equinox',digest(Equinox))
  let total=0
  for(const [name,q] of Object.entries(trialsByName)){
    const jobs=plan(q).length*Object.keys(q.players).length
    save(path(name)+'-in.json',q)
    console.log(name,jobs,digest(q))
    total+=jobs
  }
  console.log('Primary games',total)
}
