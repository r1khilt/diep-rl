// Reconstruct a training file from contiguous pieces, checking every seat.
import {read} from '../../season6/common.js'
import {digest,limit,seed,starts,unpack} from './shard.js'
import {names} from '../chorus/index.js'
import {schedule} from '../chorus/recipe.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

export function merge(shards,count){
  const rows=[],jobs=schedule(seed,starts)
  const usage={jobs:0,ticks:0,seconds:0}
  for(const r of shards.toSorted((a,b)=>a.offset-b.offset)){
    assert.equal(r.digest,digest)
    assert.equal(r.offset,rows.length/2)
    assert.equal(r.count*2,r.rows.length)
    let ticks=0
    for(const row of r.rows){
      const {seed,seat,enemy,condition,records}=row
      assert.deepEqual({seed,seat,enemy,condition},jobs[rows.length])
      assert.deepEqual(Object.keys(records),names)
      for(const g of Object.values(records)){
        assert.ok([-1,0,1].includes(g.result)&&g.ticks>0&&g.ticks<=limit)
        ticks+=g.ticks
      }
      rows.push(unpack(row))
    }
    assert.equal(ticks,r.usage.ticks)
    assert.equal(r.usage.jobs,r.rows.length*names.length)
    for(const k of Object.keys(usage))usage[k]+=r.usage[k]
  }
  assert.equal(rows.length,count*2)
  return [{seed,starts:count,limit,names,evaluation:false},...rows,{usage}]
}
if(import.meta.main){
  const [output,n,...shards]=process.argv.slice(2)
  assert.match(output,/^chorus-[a-z0-9-]+$/)
  for(const id of shards)assert.match(id,/^chorus-[a-z0-9-]+$/)
  const rows=merge(shards.map(id=>read('runs/s7/'+id+'.json')),+n)
  writeFileSync('runs/s7/'+output+'.jsonl',rows.map(r=>JSON.stringify(r)).join('\n')+'\n',{flag:'wx'})
  console.log('Merged',rows.at(-1))
}
