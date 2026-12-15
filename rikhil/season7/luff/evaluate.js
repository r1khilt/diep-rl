import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {schedule} from '../tandem/collect.js'
import {analyze} from '../tandem/evaluate.js'
import {config,tag} from './recipe.js'
import {controllers} from './data.js'

export function dataset(key,fit){
  assert.ok(['dev','transfer'].includes(key))
  const c=config(key),train=config(fit)
  assert.equal(c.parts,1)
  assert.equal(digest(train.pilot),digest(c.pilot))
  assert.equal(digest(train.router),digest(c.router))
  const used=new Set()
  for(let i=0;i<train.parts;i++)for(const {seed} of schedule(config(fit,i)))used.add(seed)
  assert.ok(schedule(c).every(row=>!used.has(row.seed)))
  if(key==='transfer'){
    const old=new Set(Object.values(train.bench).map(digest))
    assert.ok(Object.values(c.bench).every(w=>!old.has(digest(w))))
  }
  return {...c,players:controllers(fit)}
}
export function deployed(c,id){
  const params=c.players[id]
  assert.ok(params)
  return id==='Pilot'?c.pilot:{...c.pilot,luff:{...c.router,...params}}
}
if(import.meta.main){
  const [op,key,fit='pilot']=process.argv.slice(2)
  assert.ok(['save','report'].includes(op))
  const c=dataset(key,fit),dest='season7/luff/'+key+'.json'
  const q=read(op==='save'?'runs/s7/'+tag(key,0)+'.json':dest)
  const {counts,pairs,base,upper}=analyze(c,q)
  if(op==='save')save(dest,q)
  console.log(key,counts,'pilot',base,'hindsight',upper)
  for(const [id,{after:a,delta:d,choices}] of Object.entries(pairs))
    console.log(id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),choices.join('/'))
}
