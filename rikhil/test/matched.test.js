import test from 'node:test'
import assert from 'node:assert/strict'
import {schedule,checked,design,replay,difference} from '../season7/matched.js'
import {summarize} from '../season7/league.js'
const input={players:{one:{},two:{}},bench:{a:{},b:{}},modes:['first','last'],detail:true}
const full={...input,seed:200,n:2,limit:12}
const schema=design(full)
const groups=schedule(schema)
function example(){
  const cells=[]
  for(const id of Object.keys(input.players))for(let j=0;j<groups.length;j+=4){
    const {enemy,condition:m}=groups[j]
    const rows=groups.slice(j,j+4).map(({seed,condition,seat})=>({seed,condition,seat,
      result:seat?1:-1,timeout:false,ticks:10}))
    cells.push({rows,id,m,enemy,...summarize(rows)})
  }
  return {seed:200,n:2,limit:12,rows:cells,usage:{jobs:32,ticks:320}}
}
test('Saved results replay with seats and same-start opponents clustered within each mode',()=>{
  const {one,two}=checked(example(),input,full)
  const rows=replay(schema,one.map(g=>g.result))
  const delta=difference(rows,two)
  assert.equal(delta.points.starts,4)
  assert.equal(delta.points.mean,0)
  assert.equal(delta.losses.lo,0)
  assert.equal(delta.losses.hi,0)
  assert.throws(()=>replay(schema,[]))
  assert.throws(()=>design({...full,n:10001}))
})
test('A swapped seat, repeated game, omitted cell or changed recipe invalidates a match',()=>{
  for(const edit of [r=>r.rows[0].rows[0].seat++,r=>r.rows[2].rows[0]=r.rows[2].rows[2],
    r=>r.rows[1].l=4,r=>r.usage.ticks--,r=>r.rows[0].rows[0].result=2,r=>r.rows.pop()]){
    const r=example()
    edit(r)
    assert.throws(()=>checked(r,input,full))
  }
  assert.throws(()=>checked(example(),input,{...full,players:{one:{},two:{x:1}}}))
})
