// Prospectively compare Factory against the newest Spread Shot policies.
import {read,save} from '../../season6/common.js'
import {modes,run,check} from '../polar/bench.js'
import {paired,table,brief} from '../polar/paired.js'
import {entireField} from '../sextant/panel.js'
import assert from 'node:assert/strict'
const model=name=>read('models/'+name+'.json')
const players={Gate:read('season7/osprey/local.json'),Kitehawk:read('season7/kitehawk/local.json')}
const spec=(seed,n,bench,conditions=Object.keys(modes))=>({players,bench,conditions,n,limit:1500,seed})
export const panels={
  transfer:spec(1716100000,24,{Windrose:model('windrose'),Orrery:model('orrery'),
    Orbitals:read('season7/orbitals/local.json'),Polar:model('polar')}),
  general:spec(1716200000,6,entireField,['center','arena','open','physics','half','jitter','burst','clean'])
}
export function analyze(key,q){
  assert.ok(Object.hasOwn(panels,key))
  const c=panels[key],o=paired(c,q,'Kitehawk','Gate'),g=check(c,q)
  o.opponents={}
  for(const id of Object.keys(c.bench)){
    const only=r=>r.enemy===id
    o.opponents[id]=table(g.Kitehawk.filter(only),g.Gate.filter(only),c.seed)
  }
  return o
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  assert.ok(['run','save','report'].includes(op))
  for(const key of keys){
    assert.ok(Object.hasOwn(panels,key))
    const path='runs/s7/kitehawk-'+key+'.json',dest='season7/kitehawk/'+key+'.json'
    const data=op==='run'?await run(panels[key],path):read(op==='report'?dest:path)
    const o=analyze(key,data)
    if(op!=='report')save(dest,data)
    brief(o)
    if(key==='transfer')for(const [name,row] of Object.entries(o.opponents))
      console.log(name,row.after,row.delta)
  }
}
