// New layouts and modified rival policies test whether the simpler aim rule
// repeats its advantage over the fitted motion forecast.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {mutate} from '../wild/shards.js'
import {familyOf} from '../wild/field.js'
import {check,plan,run} from '../polar/bench.js'
import {compare} from '../polar/score.js'
import {Center,Solstice,trials,conditions} from './recipe.js'

export const Daybreak=Center
const selected=['Ranger','Assassin','Stalker','Sniper','OctoTank','PentaShot','Triplet','Booster',
  'TripleTwin','Twin','TwinFlank','Tank','FlankGuard','TriAngle','Fighter']
export function roster(){
  const wild=Object.assign({},...trials.map(t=>t.bench))
  return Object.fromEntries(selected.map((name,i)=>{
    const source=wild[name],random=rng(1342450000+i)
    const w=mutate(source,familyOf(source.build.tank),random,.84)
    assert.notDeepEqual(w,source)
    return [name,w]
  }))
}
export const fresh={players:{Solstice,Daybreak},seed:1342000000,n:16,conditions,limit:1500,bench:roster()}
export function analyze(data){
  return compare(check(fresh,data),'Solstice','Daybreak',fresh.seed)
}
if(import.meta.main){
  const name='runs/s7/solstice-transfer'
  if(process.argv[2]==='run'){
    save(name+'-in.json',fresh)
    console.log('Scheduled',plan(fresh).length*2)
    await run(fresh,name+'.json')
  }
  const data=read(name+'.json')
  const report=analyze(data)
  save('season7/solstice/transfer.json',data)
  console.log('Changed opponents',report.classes)
  for(const [k,v] of Object.entries(report.byEnemy))console.log(k,v.delta)
}
