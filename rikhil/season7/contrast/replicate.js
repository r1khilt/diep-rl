// Recheck the full matched archive before reducing every game to an outcome.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {analyze,bundled} from './evaluate.js'
export function compact(run){
  const {seed,n,limit,usage,records,training,reports}=run
  assert.deepEqual(analyze(run),reports)
  return {seed,n,limit,usage,training,
    scores:Object.fromEntries(Object.entries(reports).map(([k,q])=>[k,{w:q.w,l:q.l,d:q.d,held:q.held,
      counts:q.counts,frames:q.frames,changed:q.changed,vsPilot:q.vsPilot,vsFixed:q.vsFixed}])),
    outcomes:Object.fromEntries(Object.entries(records).map(([k,rows])=>[k,rows.map(g=>g.result)]))}
}
if(import.meta.main){
  const run=read('runs/s7/contrast-independent.json')
  assert.deepEqual(run.training,bundled().training)
  save('season7/contrast/independent.json',compact(run))
}
