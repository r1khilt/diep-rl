import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {main,parts} from './recipe.js'
import {check} from './bench.js'
import {compare} from './score.js'

export function analyze(spec,waves){
  const configs=parts(spec)
  assert.equal(configs.length,waves.length)
  const games=Object.fromEntries(Object.keys(spec.players).map(id=>[id,[]]))
  for(const [i,config] of configs.entries()){
    const records=check(config,waves[i])
    for(const id of Object.keys(games))games[id].push(...records[id])
  }
  return {hash:digest(spec),usage:waves.map(q=>q.usage),...compare(games,'Aurora','Polar',spec.seed)}
}
if(import.meta.main){
  const waves=parts(main).map((spec,i)=>{
    const name='runs/s7/polar-wave-'+i
    assert.deepEqual(read(name+'-in.json'),spec)
    return read(name+'.json')
  })
  const report=analyze(main,waves)
  console.log(report.classes,report.opponents)
  for(const [key,{candidate,reference,delta}] of Object.entries(report.byEnemy)){
    console.log(key,candidate.mean,reference.mean,delta)
  }
  save('runs/s7/polar-summary.json',{waves,report})
}
