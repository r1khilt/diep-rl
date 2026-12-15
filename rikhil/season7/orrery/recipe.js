import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {types} from '../builds.js'
import {rng} from '../../sim/engine.js'
import {digest} from '../matched.js'
import {mutate} from '../wild/shards.js'
import {familyOf,opening} from '../wild/field.js'
import {roster} from '../equinox/recipe.js'
import {plan,run} from '../polar/bench.js'
import {entireField} from '../sextant/panel.js'
import {conditions} from '../sextant/recipe.js'
export const Reference=read('models/sextantgru.json')
export const bramble=read('season7/bramble/pilot.json').config
export const turnstile=read('season7/turnstile/local.json')
export const Steady={...Reference,bramble}
export const Finish={...Reference,turnstile}
// Preserve the original record keys, including the pre-release name
// for the two-head prototype. The revised contender is in repair.js.
export const Both={...Reference,bramble,turnstile}
export const traps=['TriTrapper','MegaTrapper'],timing=['Twin','Triplet']
export const targets=[...traps,...timing]
export function rivals(keys,seed,n=1,original=false,source=roster){
  const bench={}
  for(const [i,key] of keys.entries()){
    const base=source[key]
    assert.ok(base&&base.wild,key)
    if(original)bench[key]=base
    for(let j=0;j<n;j++){
      const policy=mutate(base,familyOf(base.build.tank),rng(seed+100*i+j),.95+(.2*j))
      assert.notEqual(digest(base),digest(policy))
      bench[key+'V'+j]=policy
    }
  }
  return bench
}
export const panels={
  ablation:{seed:1570100000,n:4,bench:rivals(targets,1578000000,1,true),conditions,limit:1500,
    players:{Reference,Steady,Finish,Orrery:Both}}
}
export const alternateField=Object.fromEntries(Object.values(entireField).map(w=>{
  const id=w.build.tank
  const actor=id===42?Reference:opening(id,1)
  return [types[id].name.replace(/[^A-Za-z0-9]/g,''),actor]
}))
export const path=key=>'runs/s7/orrery-'+key
if(import.meta.main){
  const {ablation:spec}=panels
  console.log('Combined prototype',digest(Both),plan(spec).length*Object.keys(spec.players).length)
  save(path('ablation')+'-in.json',spec)
  if(process.argv[2]==='run')await run(spec,path('ablation')+'.json')
}
