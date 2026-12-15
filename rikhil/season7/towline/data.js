// A complete training tree contains the first observation, the next
// observation after each first option, and all observed terminal scores.
// Only the first two fields can become inputs to the deployed predictor.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {config,designs,path} from './plan.js'
import {verify} from './tree.js'
import {actions as menu} from './policy.js'

export {menu}
export const training=['small','train','more','varied']
export const tests=['newstarts','newactors','check','shift']
export const publicPath=(stage,i)=>'season7/towline/'+stage+'-'+i+'.json'
export function dataset(stage,source='published'){
  assert.ok([...training,...tests].includes(stage)&&['published','local'].includes(source))
  const c=config(stage,0),parts=[],rows=[]
  assert.deepEqual(c.actions,menu)
  let jobs=0,ticks=0,informed=0,secondCount=0
  for(let i=0;i<c.parts;i++){
    const q=read(source==='published'?publicPath(stage,i):path(stage,i))
    const summary=verify(config(stage,i),q)
    parts.push({hash:q.hash,checksum:digest(q.rows),...summary})
    rows.push(...q.rows)
    jobs+=summary.jobs
    ticks+=summary.ticks
    informed+=summary.informed
    secondCount+=summary.secondCount
  }
  rows.sort((a,b)=>a.task.seed-b.task.seed||a.task.seat-b.task.seat)
  const expected=c.n*c.conditions.length*Object.keys(c.players).length*Object.keys(c.bench).length*2
  assert.equal(rows.length,expected)
  for(const [i,r] of rows.entries()){
    assert.equal(r.task.seed,c.seed+(i>>1))
    assert.equal(r.task.seat,i%2)
    if(i%2)assert.deepEqual({...rows[i-1].task,seat:1},r.task)
  }
  return {stage,actions:menu,parts,usage:{jobs,ticks,starts:expected,informed,secondCount},rows}
}
export function inputs(stage,source='published'){
  assert.ok(training.includes(stage),'Only designated training partitions can be fitted')
  const {actions,parts,usage,rows}=dataset(stage,source)
  const names=Object.keys(config(stage,0).bench)
  // Assignment is by opponent, without using scores or the order of seats.
  const samples=rows.filter(r=>r.start).map(({task,start,branches})=>[
    names.indexOf(task.enemy)%3,start[1],branches.map(({second,ends})=>[second?.[1]??null,ends.map(([r])=>r)])
  ])
  return {stage,actions,parts,usage,samples}
}
if(import.meta.main){
  const [op,stage,source='published']=process.argv.slice(2)
  assert.ok(['prepare','archive','verify'].includes(op)&&Object.hasOwn(designs,stage))
  if(op==='archive'){
    const raw=dataset(stage,'local')
    for(let i=0;i<raw.parts.length;i++){
      const dest=publicPath(stage,i),q=read(path(stage,i))
      if(existsSync(file(dest)))assert.equal(digest(read(dest).rows),digest(q.rows))
      else save(dest,q)
    }
    assert.equal(digest(dataset(stage)),digest(raw))
  }
  const q=op==='prepare'?inputs(stage,source):dataset(stage,source)
  if(op==='prepare')save('runs/s7/towline-tensors-'+stage+'.json',q)
  console.log(stage,digest(q),q.usage)
}
