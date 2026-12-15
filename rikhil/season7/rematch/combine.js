import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {archive} from './files.js'
import {verify} from './report.js'
import {plan} from './plan.js'
export function combine(a,b){
  for(const k of ['kind','recipe'])assert.deepEqual(a[k],b[k])
  assert.deepEqual(verify(a),verify(b))
  for(const id in a.hashes)if(id in b.hashes)assert.equal(a.hashes[id],b.hashes[id])
  const ids=[...a.ids,...b.ids]
  const key=r=>[r.id,r.enemy,r.seed,r.seat,r.fast].join('/')
  const index=new Map([...a.rows,...b.rows].map(r=>[key(r),r]))
  const rows=plan(a.kind,ids,a.recipe).map(j=>index.get(key(j)))
  const usage={workers:Math.max(a.usage.workers,b.usage.workers)}
  for(const k of ['ticks','jobs','ms'])usage[k]=a.usage[k]+b.usage[k]
  const out={...a,rows,ids,usage,hashes:{...a.hashes,...b.hashes}}
  verify(out)
  return out
}
if(import.meta.main){
  const [kind,label,out]=process.argv.slice(2)
  if(!label||!out||label===out)throw Error('Specify unique incoming and combined labels')
  save(archive(kind,out),combine(read(archive(kind)),read(archive(kind,label))))
}
