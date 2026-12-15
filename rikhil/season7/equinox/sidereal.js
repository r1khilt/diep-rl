// Independent deployment check for adding the frozen CompassAim pilot.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {mutate} from '../wild/shards.js'
import {familyOf} from '../wild/field.js'
import {run,check,plan} from '../polar/bench.js'
import {compare} from '../polar/score.js'
import {conditions} from '../solstice/recipe.js'
import {Equinox,roster,path} from './recipe.js'
export const Sidereal={...Equinox,compassAim:read('season7/compassaim/pilot.json').model}
const names=['Sniper','Ranger','Assassin','Stalker','Twin','Triplet','Tank','PentaShot','OctoTank',
  'TripleTwin','TwinFlank','Booster','TriAngle','Fighter','FlankGuard']
const changed=Object.fromEntries(names.map((name,i)=>{
  const w=roster[name]
  const other=mutate(w,familyOf(w.build.tank),rng(1344500000+i),1.2)
  assert.notDeepEqual(other,w)
  return [name,other]
}))
export const spec={players:{Equinox,Sidereal},bench:changed,n:16,seed:1344000000,conditions,limit:1500}
export const analyze=q=>compare(check(spec,q),'Equinox','Sidereal',spec.seed)
if(import.meta.main){
  const p=path('sidereal')
  if(process.argv[2]==='run'){
    console.log('Scheduled',plan(spec).length*2)
    save(p+'-in.json',spec)
    await run(spec,p+'.json')
  }
  const data=read(p+'.json')
  const q=analyze(data)
  save('season7/equinox/sidereal.json',data)
  console.log('Changed opponents',q.classes)
  for(const [k,r] of Object.entries(q.byEnemy))console.log(k,r.delta.mean)
}
