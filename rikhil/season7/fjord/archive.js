import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {audit,collect,input} from './data.js'
import {router} from './recipe.js'
import {prediction} from './index.js'

const methods=['commit','early','late','jointFirst','jointLast']
export const variants=['both','mlp','attention','gru']
export const path=(stage,variant)=>'season7/fjord/'+stage+'-'+variant+'.json'
export const unpack=seq=>seq.map(s=>new Int8Array(Buffer.from(s,'base64')))

export function verify(stage,variant,p){
  assert.ok(variants.includes(variant)&&['train','pilot'].includes(stage))
  assert.ok(p.fits.length===2)
  const counts=audit(stage,p.manifest)
  assert.deepEqual(counts,p.manifest.counts)
  const groups=Object.fromEntries(methods.map(k=>[k,[]]))
  let error=0,probes=0
  for(const [i,f] of p.fits.entries()){
    assert.equal(f.seed,2129000000+1000*i)
    assert.equal(f.stage,stage)
    assert.equal(f.variant,variant)
    assert.equal(f.manifest,digest(p.manifest))
    assert.deepEqual(f.settings,{width:24,length:6,lr:.0025,batch:48,decay:.02,health:.18,entropy:.045,folds:3})
    assert.equal(f.folds.length,3)
    assert.equal(f.folds.reduce((a,b)=>a+b,0),counts.decisions)
    assert.equal(f.actions.length,3)
    assert.equal(f.actions.reduce((a,b)=>a+b,0),counts.late)
    for(const k of ['commit','early','late','joint']){
      assert.equal(f.history[k].length,stage==='pilot'?16:10)
      assert.ok(f.history[k].every(Number.isFinite))
    }
    assert.deepEqual(Object.keys(f.models),methods)
    for(const k of methods){
      const {net,probes:sample}=f.models[k]
      assert.equal(net.hidden,24)
      assert.equal(net.stride,8)
      assert.equal(net.attention,['both','attention'].includes(variant))
      assert.equal(net.recurrent,['both','gru'].includes(variant))
      assert.ok(!net.depth&&Object.values(net.weights).every(v=>v.every(Number.isFinite)))
      assert.equal(sample.length,Math.min(8,['late','jointLast'].includes(k)?counts.late:counts.decisions))
      for(const {history,values} of sample){
        assert.ok(values.length===3&&values.every(Number.isFinite))
        const actual=prediction([net],unpack(history))
        for(let j=0;j<3;j++)error=Math.max(error,Math.abs(values[j]-actual[j]))
        probes++
      }
      groups[k].push(net)
    }
  }
  assert.ok(error<.00003,'PyTorch and JS disagree by '+error)
  return {counts,groups,error,probes}
}

export function controllers(stage,variant='both',p=read(path(stage,variant))){
  const {groups:g}=verify(stage,variant,p)
  const use=(a,b,options={})=>({...router,nets:[a,b],...options})
  const fixed=(a,b)=>({...router,fixed:[a,b]})
  return {
    Rapid5:fixed(0,0),Wide:fixed(1,1),Close:fixed(2,2),Widen:fixed(0,1),
    Narrow:fixed(0,2),Press:fixed(1,2),Release:fixed(2,1),ReturnWide:fixed(1,0),ReturnClose:fixed(2,0),
    Commit:use(g.commit,null,{keep:true}),Late:use(null,g.late,{late:true}),
    First:use(g.early,null,{keep:true}),Fitted:use(g.early,g.late),
    Careful:use(g.early,g.late,{margin:.08}),Joint:use(g.jointFirst,g.jointLast)
  }
}
if(import.meta.main){
  const [op,stage,variant='both']=process.argv.slice(2)
  assert.ok(['export','verify'].includes(op)&&variants.includes(variant))
  const dest=path(stage,variant)
  const p=op==='verify'?read(dest):{manifest:read(input(stage)),
    fits:[0,1].map(i=>read('runs/s7/fjord-'+stage+'-'+variant+'-'+i+'.json'))}
  if(op==='export')assert.deepEqual(collect(stage),p.manifest)
  const {counts,error,probes}=verify(stage,variant,p)
  if(op==='export')save(dest,p)
  console.log(dest,counts,probes,'prediction checks, max error',error)
}
