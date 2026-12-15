// In both camera configurations the sibling engine delivers one observation
// every two ticks. The guarded architecture should behave identically to the
// original controller under this cadence, even for changed opponents.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {analyze,run} from '../polar/away.js'
import {rivals} from '../orrery/recipe.js'
import {entireField} from '../sextant/panel.js'
import {arms,Haven2} from './recipe.js'
const {Windrose}=arms
export const sample={
  seed:1791200000,n:10,limit:2250,players:{Windrose,Haven2},
  bench:rivals(['PentaShot','Triplet','Twin','MachineGun'],1798600000,3,false,entireField)
}
export function verify(packet){
  const r=analyze(packet,sample)
  assert.deepEqual(packet.records.Haven2,packet.records.Windrose)
  for(const k of ['native','settled'])assert.equal(r[k].classes.delta.mean,0)
  return r
}
if(import.meta.main){
  const [op]=process.argv.slice(2),key='sirocco-sample'
  assert.ok(['run','report'].includes(op))
  if(op==='run')assert.ok(!existsSync(file('runs/s7/'+key+'.json')))
  const path='season7/sirocco/sample.json'
  const q=op==='run'?await run(sample,key):read(path)
  const r=verify(q)
  if(op==='run')save(path,q)
  console.log(q.usage,r.native.classes)
}
