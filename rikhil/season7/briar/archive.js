import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {parity} from '../gust/panel.js'
import {auditManifest} from '../gust/archive.js'
import {config} from './data.js'

export const methods={Flat:['mlp','mc'],Monte:['both','mc'],Retrace:['both','retrace'],
  Rank:['both','rank'],PlainRank:['mlp','rank'],MemoryRank:['gru','rank']}
const epochs={briarsmoke:2,briarpilot:18,briar:10,briarwide:8,briarfull:8}
export const path=stage=>'season7/briar/'+stage+'-fit.json'
const replicas=stage=>['briarsmoke','briarpilot'].includes(stage)?2:3
export function audit(stage,data=read(path(stage))){
  assert.ok(Object.hasOwn(epochs,stage))
  const {manifest:m,fits}=data
  const counts=auditManifest(stage,m,config)
  assert.deepEqual(Object.keys(fits),Object.keys(methods))
  let checks=0,worst=0
  const models={}
  for(const [id,[variant,method]] of Object.entries(methods)){
    assert.equal(fits[id].length,replicas(stage))
    const nets=fits[id].map((f,i)=>{
      assert.equal(f.manifest,digest(m))
      assert.deepEqual([f.seed,f.stage,f.variant,f.method],[2007790000+i,stage,variant,method])
      assert.equal(f.epochs,epochs[stage])
      assert.equal(f.history.length,f.epochs)
      assert.deepEqual(f.recipe,{width:32,warmup:3,batch:24,rate:.002,trace:.7,penalty:.025,contrast:.12})
      assert.deepEqual(f.rank,{temp:.6,scale:.8,weight:.55,l2:.008})
      for(const row of f.history)assert.ok(Object.values(row).every(Number.isFinite))
      assert.deepEqual([f.net.stride,f.net.hidden,f.net.attention,f.net.recurrent,f.net.depth],
        [m.stride,32,variant==='both',variant!=='mlp',false])
      assert.ok(Object.values(f.net.weights).every(w=>w.every(Number.isFinite)))
      const v=parity(f)
      checks+=v.count
      worst=Math.max(worst,v.worst)
      return f.net
    })
    models[id]={nets,stride:m.stride,margin:.045}
  }
  for(const [i,q] of fits.Retrace.entries())assert.deepEqual(q.history.slice(0,3),fits.Monte[i].history.slice(0,3))
  return {models,counts,checks,worst}
}
export function assemble(stage){
  const manifest=read('runs/s7/gust-'+stage+'-manifest.json')
  const fits=Object.fromEntries(Object.keys(methods).map(id=>[id,
    Array.from({length:replicas(stage)},(_,i)=>read('runs/s7/'+stage+'-'+id.toLowerCase()+'-'+i+'.json'))]))
  return {manifest,fits}
}
if(import.meta.main){
  const [op,stage]=process.argv.slice(2)
  assert.ok(['export','verify','check'].includes(op)&&Object.hasOwn(epochs,stage))
  const dest=path(stage)
  const q=op==='verify'?read(dest):assemble(stage)
  const {counts,checks,worst}=audit(stage,q)
  if(op==='export'){
    assert.notEqual(stage,'briarsmoke')
    if(existsSync(file(dest)))assert.equal(digest(q),digest(read(dest)))
    else save(dest,q)
  }
  console.log(stage,counts,checks,worst)
}
