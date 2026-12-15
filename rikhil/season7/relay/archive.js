import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {audit as checkData} from '../tandem/data.js'
import {digest} from '../matched.js'
import {compile} from '../memory/network.js'
import {decode} from '../gust/index.js'
import {source,manifest} from './data.js'
import {offers} from './index.js'

export const methods=['myopic','fitted','direct']
const epochs={smoke:3,pilot:18,train:12,fast:12}
export const path=(stage,variant='both')=>'season7/relay/'+stage+'-'+variant+'.json'
export const unpack=s=>new Int8Array(Buffer.from(s,'base64'))
export function audit(stage,q,variant='both'){
  assert.ok(Object.hasOwn(epochs,stage))
  assert.ok(['both','gru','attention','mlp'].includes(variant))
  const counts=checkData(stage,q.manifest,source)
  const hash=digest(q.manifest)
  assert.deepEqual(Object.keys(q.fits),methods)
  const n=q.fits.direct.length
  assert.ok(n>=1&&n<=8)
  let probes=0,worst=0
  const nets={}
  for(const method of methods){
    const data=q.fits[method]
    assert.equal(data.length,n)
    nets[method]=data.map((f,i)=>{
      assert.deepEqual([f.stage,f.method,f.variant,f.seed,f.history.length,f.manifest],
        [stage,method,variant,2069000000+i,epochs[stage],hash])
      assert.deepEqual(f.recipe,{width:32,rate:.0025,batch:48,decay:.01,window:offers,warmup:2})
      const net=f.net
      assert.deepEqual([net.hidden,net.stride,net.attention,net.recurrent,net.depth],
        [32,offers,['both','attention'].includes(variant),['both','gru'].includes(variant),false])
      assert.ok(Object.values(net.weights).flat().every(x=>Number.isFinite(x)))
      assert.ok(f.history.every(x=>Number.isFinite(x.loss)&&Math.abs(x.active_gain)<=1))
      assert.deepEqual(f.history.slice(0,2),q.fits.myopic[i].history.slice(0,2))
      assert.ok(f.probes.length>=Math.min(counts.active,16)&&f.probes.length<=18)
      for(const {history,logits} of f.probes){
        assert.ok(history.length&&history.length<=offers&&history.length===logits.length)
        const infer=compile(net)
        for(const [j,x] of history.entries()){
          const y=infer(decode(unpack(x))).logits
          const value=y[1]-y[0]
          worst=Math.max(worst,Math.abs(value-logits[j]))
          assert.equal(value>0,logits[j]>0)
          probes++
        }
      }
      return net
    })
  }
  assert.ok(worst<.00002)
  return {counts,nets,check:{probes,worst}}
}
export function load(stage,variant='both'){
  return audit(stage,read(path(stage,variant)),variant)
}
if(import.meta.main){
  const [op,stage,variant='both',count='2']=process.argv.slice(2)
  assert.ok(['export','verify'].includes(op))
  if(op==='export'){
    const fits={}
    for(const name of methods)
      fits[name]=Array.from({length:+count},(_,i)=>read('runs/s7/relay-'+[stage,variant,name,i].join('-')+'.json'))
    const q={manifest:read(manifest(stage)),fits}
    audit(stage,q,variant)
    save(path(stage,variant),q)
  }
  const {counts,check}=load(stage,variant)
  console.log(counts,check)
}
