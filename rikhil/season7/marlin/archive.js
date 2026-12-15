// Preserve paired outcomes and durations for the three frozen checks.
// The schedule is deterministic, so each row needs only four integers.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {design} from './run.js'
import {report} from './report.js'
export const keys=['fresh','novel','kite']
const ledger=read('season7/marlin/report.json')
export function verify(rows){
  assert.deepEqual(Object.keys(rows),keys)
  for(const k of keys){
    const {spec,tasks,arms}=design(k)
    assert.equal(rows[k].length,tasks.length)
    const records=rows[k].map((pair,i)=>{
      assert.equal(pair.length,4)
      for(const j of [0,2]){
        assert.ok([-1,0,1].includes(pair[j]))
        assert.ok(Number.isSafeInteger(pair[j+1])&&pair[j+1]>0&&pair[j+1]<=spec.limit)
      }
      return [tasks[i],[pair.slice(0,2),pair.slice(2)]]
    })
    assert.deepEqual(report({arms,rows:records},true),ledger[k])
  }
  const sum=field=>Object.entries(ledger).reduce((s,[id,r])=>s+(id==='windrose'?0:r[field]),0)
  return {jobs:sum('trials'),ticks:sum('ticks')}
}
if(import.meta.main){
  const [op]=process.argv.slice(2)
  assert.ok(['export','verify'].includes(op))
  const file='season7/marlin/outcomes.json'
  const rows=op==='export'?Object.fromEntries(keys.map(k=>{
    const raw=read('runs/s7/marlin-'+k+'.json')
    assert.deepEqual(report(raw,true),ledger[k])
    return [k,raw.rows.map(q=>q[1].flat())]
  })):read(file)
  console.log(verify(rows))
  if(op==='export')save(file,rows)
}
