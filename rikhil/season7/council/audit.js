import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {file,schedule,specs} from './run.js'
import {names,pilots} from './field.js'
import {report} from './report.js'
import {select} from './fit.js'
import {gate,choose} from './index.js'
export function audit(){
 const out={jobs:0,ticks:0,ms:0,prefixes:0,hashes:Object.fromEntries(names.map((k,i)=>[k,digest(pilots[i])]))}
 const seen=new Set(),load=k=>read(file(k))
 const {model,staticId,options}=select(load('train').rows,load('valid').rows)
 assert.deepEqual(model,load('local'))
 assert.deepEqual({options,staticId},load('selection'))
 const results=load('report'),parity=load('parity')
 for(const [key,[bench,seed,conditions,n]] of Object.entries(specs)){
  const packet=load(key),{config,rows,usage}=packet
  assert.deepEqual(config,{seed,conditions,n,enemies:Object.keys(bench),ids:[0,1,2]})
  const slots=schedule(config)
  assert.equal(rows.length,slots.length)
  let ticks=0,jobs=0,switched=0
  for(const [i,{x,t,g}] of rows.entries()){
   const id=slots[i].seed+'/'+slots[i].seat
   assert.ok(!seen.has(id));seen.add(id)
   if(x){
    assert.ok(t>=gate&&x.length===41&&x.every(Number.isFinite))
    if(choose(model,x))switched++
   }else assert.deepEqual(g,[g[0],g[0],g[0]])
   assert.equal(g.length,3)
   for(const [r,d,a,b] of g){
    assert.equal(r,Number(a>0)-Number(b>0));assert.ok(d>0&&d<=1500)
    ticks+=d;jobs++
   }
  }
  if(parity[key])assert.equal(switched,parity[key].switched)
  assert.equal(usage.jobs,jobs);assert.equal(usage.ticks,ticks)
  assert.deepEqual(report(packet,model,staticId),results[key])
  out.jobs+=jobs;out.ticks+=ticks;out.ms+=usage.ms;out.prefixes+=rows.length
 }
 return out
}
if(import.meta.main){
 const out=audit();save(file('audit'),out);console.log(out)
}
