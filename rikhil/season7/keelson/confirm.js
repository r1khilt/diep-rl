import assert from 'node:assert/strict'
import {primary,guests} from './bench.js'
import {tasks,trial,load,save} from './run.js'
import {choose} from './index.js'
export const plans={
  repeat:[2144600000,8,['standard','open'],primary],
  layout:[2144650000,8,['arena','danny'],primary],
  newpilot:[2144700000,8,['arena','danny'],guests]
}
export function pair(task,bench,model){
  const a=trial(task,bench,{fixed:0})
  // This is a single-decision policy. The two arms coincide identically
  // on the hold branch. Materialize its result once and record the reuse.
  const x=a[4].vector
  if(!x||!choose(model,x))return [task,[a,a],false]
  const b=trial(task,bench,model)
  assert.equal(b[4].at,a[4].at)
  assert.deepEqual(b[4].vector,x)
  assert.equal(b[4].choice,choose(model,x))
  return [task,[a,b],true]
}
if(import.meta.main)for(const key of process.argv.slice(2)){
  const [seed,n,modes,bench]=plans[key],model=load('local'),rows=[]
  for(const task of tasks(seed,n,modes,bench)){
    rows.push(pair(task,bench,model))
    if(rows.length%16===0){
      save(key,{rows})
      console.log(key,rows.length,rows.filter(r=>r[2]).length,
        [0,1].map(i=>[1,0,-1].map(v=>rows.filter(r=>r[1][i][0]===v).length)))
    }
  }
  save(key,{rows})
}
