import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {audit} from './data.js'
import {prediction,window,names,choose} from './index.js'
import {router} from './recipe.js'

const methods=['paired','raw','centered']
const epochs={smoke:2,pilot:18,train:10,scale:8}
export const path=(stage,variant='both')=>'season7/tandem/'+stage+'-'+variant+'.json'
export const unpack=rows=>rows.map(s=>new Int8Array(Buffer.from(s,'base64')))
export function verify(stage,p,variant='both',source){
  const count=source?.epochs??epochs
  const {manifest,fits}=p
  assert.ok(count[stage]&&['both','mlp','gru','attention'].includes(variant))
  const counts=audit(stage,manifest,source)
  assert.deepEqual(Object.keys(fits),methods)
  const n=fits.paired.length,hash=digest(manifest)
  assert.ok(Number.isInteger(n)&&n>=1&&n<=8)
  let probes=0,worst=0,decisions=0
  const nets={}
  for(const method of methods){
    assert.equal(fits[method].length,n)
    nets[method]=fits[method].map((f,i)=>{
      assert.deepEqual([f.manifest,f.stage,f.method,f.variant,f.seed,f.history.length],
        [hash,stage,method,variant,(source?.seed??1929900000)+i,count[stage]])
      assert.deepEqual(f.recipe,{width:32,rate:.002,batch:48,decay:.01,window})
      for(const r of f.history)assert.ok(Number.isFinite(r.mse)&&r.mse>=0&&Math.abs(r.training_gain)<=1)
      const net=f.net
      assert.deepEqual([net.attention,net.recurrent,net.depth,net.hidden,net.stride],
        [['both','attention'].includes(variant),['both','gru'].includes(variant),false,32,window])
      assert.ok(Object.values(net.weights).flat().every(Number.isFinite))
      assert.ok(f.probes.length>=Math.min(14,counts.active)&&f.probes.length<=16)
      for(const {history,values} of f.probes){
        assert.equal(values.length,names.length)
        const [actual]=prediction(unpack(history),[net])
        for(const [j,v] of values.entries())worst=Math.max(worst,Math.abs(actual[j]-v))
        for(const [margin,penalty] of [[0,0],[.08,0],[.05,.8]]){
          assert.equal(choose([actual],margin,penalty),choose([values],margin,penalty))
          decisions++
        }
        probes++
      }
      return net
    })
  }
  assert.ok(worst<1e-5)
  return {counts,nets,parity:{probes,worst,decisions}}
}
export function controllers(stage,p,variant='both'){
  const {nets}=verify(stage,p,variant)
  const build=(method,margin=0,penalty=0)=>({...router,nets:nets[method],margin,penalty})
  return {Pilot:{...router,constant:0},Plain:{...router,constant:1},Outside:{...router,constant:9},
    Raw:build('raw'),Centered:build('centered'),Paired:build('paired'),
    Margin:build('paired',.12),Conservative:build('paired',.05,.8)}
}
if(import.meta.main){
  const [op,stage,variant='both',count='2']=process.argv.slice(2)
  assert.ok(['export','verify'].includes(op))
  assert.ok(epochs[stage]&&Number.isInteger(+count)&&+count>=1&&+count<=8)
  const load=k=>read('runs/s7/tandem-'+k+'.json')
  const p=op==='verify'?read(path(stage,variant)):{
    manifest:load(stage+'-manifest'),
    fits:Object.fromEntries(methods.map(m=>[m,Array.from({length:+count},(_,i)=>
      load([stage,variant,m,i].join('-')))]))
  }
  const {counts,parity}=verify(stage,p,variant)
  if(op==='export')save(path(stage,variant),p)
  console.log(counts,parity)
}
