import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {columns,body,size,options} from './decision.js'
import {output,audit} from './archive.js'
import {compile,modes,hidden,dim} from './network.js'

export const hp={width:columns,body,hidden,key:dim,steps:size,actions:options.length,
  epochs:14,batch:80,lr:.0025,seed:1792390000}
export const path=k=>'season7/lyra/'+k+'-fit.json'
export function split(x){
  const a=Buffer.from(x,'base64'),v=new Int8Array(a.buffer,a.byteOffset,a.byteLength)
  assert.equal(v.length%columns,0)
  return Array.from({length:v.length/columns},(_,i)=>v.slice(i*columns,(i+1)*columns))
}
export function verify(key,data=read(path(key))){
  assert.deepEqual(data.hp,hp)
  assert.ok(['warm','wide'].includes(key))
  assert.deepEqual(data.sources.map(m=>m.name),key==='warm'?['warm']:['warm','wide'])
  assert.deepEqual(Object.keys(data.fitted),modes)
  let inputs
  for(const {name,sha,n} of data.sources){
    const q=audit(name,read(output(name)))
    assert.equal(digest(q),sha)
    assert.equal(n,q.usage.choices)
    inputs??=q.rows.filter(r=>r.step>=0).slice(0,10).map(r=>split(r.encoded))
  }
  let worst=0,checks=0
  const models={}
  for(const [kind,ensemble] of Object.entries(data.fitted)){
    assert.equal(ensemble.length,3)
    models[kind]={kind,nets:ensemble.map(({seed,curve,probes,state},i)=>{
      assert.equal(seed,hp.seed+i)
      assert.ok(curve.length===hp.epochs&&curve.every(Number.isFinite))
      const f=compile(kind,state)
      assert.equal(probes.length,10)
      for(const [j,{n,v}] of probes.entries()){
        assert.equal(n,Math.min(inputs[j].length,j%size+1))
        const y=f(inputs[j].slice(0,n))
        assert.equal(v.length,options.length)
        for(let j=0;j<y.length;j++){
          worst=Math.max(worst,Math.abs(v[j]-y[j]))
          checks++
        }
      }
      return state
    })}
  }
  assert.ok(worst<3e-6,'Lyra export discrepancy '+worst)
  return {worst,checks,models}
}
if(import.meta.main){
  const [op,k]=process.argv.slice(2)
  assert.ok(['export','verify'].includes(op))
  const data=read(op==='export'?'runs/s7/lyra-'+k+'-fit.json':path(k))
  const {worst,checks}=verify(k,data)
  if(op==='export')save(path(k),data)
  console.log(k,checks,'logits and expected scores verified, max error',worst)
}
