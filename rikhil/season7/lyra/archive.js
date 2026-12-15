import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
import {info} from './decision.js'
import {sets,path,prepare,totals,shards} from './rollout.js'
import {plan} from './scout.js'

export const output=k=>'season7/lyra/'+k+'-rollouts.json'
export function assemble(key){
  const rows=[],parts=[]
  for(let i=0;i<shards;i++){
    const {hash,list}=prepare(key,i),q=read(path(key,i))
    assert.equal(hash,q.hash)
    assert.equal(q.rows.length,list.length)
    const usage=totals(q.rows)
    parts.push({hash,usage,digest:digest(q.rows)})
    for(const [j,row] of q.rows.entries()){
      const k=2*(shards*Math.floor(j/2)+i)+j%2
      assert.equal(rows[k],undefined)
      rows[k]=row
    }
  }
  return {key,info,parts,rows,usage:totals(rows)}
}
export function audit(key,data=read(output(key))){
  const {rows,parts}=data
  assert.equal(data.key,key)
  assert.deepEqual(data.info,info)
  assert.equal(rows.length,plan(sets[key]).length)
  assert.equal(parts.length,shards)
  for(const [i,p] of parts.entries()){
    const {hash,list}=prepare(key,i)
    assert.equal(p.hash,hash)
    const r=rows.filter((_,j)=>Math.floor(j/2)%shards===i)
    assert.equal(r.length,list.length)
    assert.equal(digest(r),p.digest)
    assert.deepEqual(totals(r),p.usage)
  }
  assert.deepEqual(totals(rows),data.usage)
  return data
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  assert.ok(['save','verify'].includes(op)&&keys.length)
  for(const key of keys){
    const data=op==='save'?audit(key,assemble(key)):audit(key)
    const dest=output(key)
    if(existsSync(file(dest)))assert.equal(digest(data),digest(read(dest)))
    else if(op==='save')save(dest,data)
    console.log(key,digest(data),data.usage)
  }
}
