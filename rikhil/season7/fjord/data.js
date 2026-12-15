// Verify each physical continuation before training. The manifest identifies
// both the exact input bytes and the immutable opponent and pilot definitions.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {verify,schedule} from '../tandem/collect.js'
import {config,path,tag} from './recipe.js'
import {paths} from './tree.js'

export const input=stage=>'runs/s7/fjord-'+stage+'-manifest.json'
export const packet=(stage,i)=>read(['smoke','pilot','dev'].includes(stage)?
  'season7/fjord/'+stage+'.json':path(stage,i))
export function summary(c,q){
  const {jobs,ticks}=verify(c,q)
  const result={jobs,ticks,decisions:0,openings:0,late:0,changed:0,lateChanged:0}
  const all=Array(9).fill(0)
  for(const r of q.records){
    const grid=paths(r)
    result.openings++
    result.decisions+=Number(r.history.length>0)
    result.changed+=+r.rows.some(a=>a[0]!==r.rows[0][0])
    for(const [a,indices] of grid.entries()){
      result.late+=+!!r.history[a+1]
      result.lateChanged+=+indices.some(i=>r.rows[i][0]!==r.rows[indices[0]][0])
      for(const [b,i] of indices.entries())all[3*a+b]+=(1+r.rows[i][0])/2
    }
  }
  return {...result,points:all}
}
export function audit(stage,m){
  const c=config(stage)
  assert.equal(m.stage,stage)
  assert.equal(m.pilot,digest(c.pilot))
  assert.equal(m.router,digest(c.router))
  assert.equal(m.bench,digest(c.bench))
  assert.equal(m.shards.length,c.parts)
  const totals={jobs:0,ticks:0,decisions:0,openings:0,late:0,changed:0,lateChanged:0}
  const seen=new Set()
  for(const [i,q] of m.shards.entries()){
    const spec=config(stage,i)
    assert.equal(q.name,tag(stage,i))
    assert.equal(q.hash,digest(spec))
    assert.match(q.sha256,/^[a-f0-9]{64}$/)
    const tasks=schedule(spec)
    assert.equal(q.openings,tasks.length)
    for(const {seed,seat} of tasks){
      assert.ok(!seen.has(2*seed+seat))
      seen.add(2*seed+seat)
    }
    for(const k of Object.keys(totals)){
      assert.ok(Number.isSafeInteger(q[k])&&q[k]>=0)
      totals[k]+=q[k]
    }
    assert.equal(q.jobs,q.openings+2*q.decisions+2*q.late)
    assert.ok(q.ticks>=q.jobs&&q.ticks<=q.jobs*c.limit)
    assert.ok(q.changed<=q.decisions&&q.decisions<=q.openings)
    assert.ok(q.lateChanged<=q.late&&q.late<=q.decisions*3)
    assert.ok(q.points.length===9&&q.points.every(x=>x>=0&&x<=q.openings&&Number.isInteger(x*2)))
  }
  assert.equal(totals.openings,c.n*2*c.conditions.length*Object.keys(c.bench).length)
  return totals
}
export function collect(stage){
  assert.ok(['pilot','train'].includes(stage))
  const c=config(stage),shards=[]
  for(let i=0;i<c.parts;i++){
    const spec=config(stage,i),data=readFileSync(file(path(stage,i)))
    const q=JSON.parse(data),sha256=createHash('sha256').update(data).digest('hex')
    if(stage==='pilot')assert.deepEqual(q,packet(stage,i))
    shards.push({name:tag(stage,i),hash:q.hash,sha256,...summary(spec,q)})
  }
  const m={stage,pilot:digest(c.pilot),router:digest(c.router),bench:digest(c.bench),shards}
  return {...m,counts:audit(stage,m)}
}
if(import.meta.main){
  const stage=process.argv[2],m=collect(stage)
  save(input(stage),m)
  console.log(m.counts)
}
