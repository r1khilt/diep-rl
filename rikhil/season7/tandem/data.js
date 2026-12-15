import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {file,save} from '../../season6/common.js'
import {config,tag} from './recipe.js'
import {verify,schedule} from './collect.js'
import {names,window} from './index.js'
import {digest} from '../matched.js'

const tandem={config,tag,names}
export function audit(stage,m,source=tandem){
  const {config,tag,names}=source
  const c=config(stage)
  assert.deepEqual([m.stage,m.pilot,m.router,m.names,m.shards.length],
    [stage,digest(c.pilot),digest(c.router),names,c.parts])
  const seen=new Set(),totals={records:0,jobs:0,ticks:0,active:0,informative:0,unique:0,frames:0}
  for(const [i,item] of m.shards.entries()){
    const spec=config(stage,i),rows=schedule(spec)
    assert.equal(item.hash,digest(spec))
    assert.equal(item.name,tag(stage,i))
    assert.match(item.sha256,/^[a-f0-9]{64}$/)
    assert.equal(item.records,rows.length)
    const stopping=spec.family==='relay'
    assert.equal(item.jobs,item.records+(stopping?item.frames:(names.length-1)*item.active))
    assert.ok(item.ticks>=item.jobs&&item.ticks<=spec.limit*item.jobs)
    assert.ok(item.informative<=item.active&&item.active<=item.records)
    assert.ok(item.unique>=item.active+item.informative&&item.unique<=item.active*names.length)
    assert.ok(item.frames>=item.active&&item.frames<=(stopping?names.length-1:window)*item.active)
    if(stopping)assert.ok(item.unique<=item.active+item.frames)
    for(const key of Object.keys(totals)){
      assert.ok(Number.isSafeInteger(item[key])&&item[key]>=0)
      totals[key]+=item[key]
    }
    for(const r of rows){
      const key=2*r.seed+r.seat
      assert.ok(!seen.has(key))
      seen.add(key)
    }
  }
  assert.equal(seen.size,2*c.n*c.conditions.length*Object.keys(c.bench).length)
  assert.deepEqual(m.counts,totals)
  assert.equal(m.scores.length,names.length)
  for(const s of [...m.scores,m.upper])
    assert.ok(s>=0&&s<=totals.records&&Number.isSafeInteger(s*2))
  assert.ok(m.upper>=Math.max(...m.scores))
  return totals
}

export function inspect(stage,source=tandem){
  const {config,tag,names}=source
  const c=config(stage)
  const m={stage,names,pilot:digest(c.pilot),router:digest(c.router),shards:[],counts:{},
    scores:names.map(()=>0),upper:0}
  for(let i=0;i<c.parts;i++){
    const name=tag(stage,i),raw=readFileSync(file('runs/s7/'+name+'.json'))
    const p=JSON.parse(raw),counts={records:p.records.length,...verify(config(stage,i),p)}
    m.shards.push({name,hash:p.hash,sha256:createHash('sha256').update(raw).digest('hex'),...counts})
    for(const [k,v] of Object.entries(counts))m.counts[k]=(m.counts[k]??0)+v
    for(const {rows} of p.records){
      const scores=names.map((_,j)=>(1+(rows[j]??rows[0])[0])/2)
      for(const [j,s] of scores.entries())m.scores[j]+=s
      m.upper+=Math.max(...scores)
    }
  }
  audit(stage,m,source)
  return m
}
if(import.meta.main){
  const stage=process.argv[2],m=inspect(stage)
  save('runs/s7/tandem-'+stage+'-manifest.json',m)
  console.log(digest(m),m.counts,m.scores,m.upper)
}
