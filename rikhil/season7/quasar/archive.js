import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {auditManifest} from '../gust/archive.js'
import {parity} from '../gust/panel.js'
import {config} from './data.js'

const methods={Flat:['mlp','retrace'],Double:['both','retrace'],Deep:['depth','retrace'],
  Monte:['both','mc'],Actor:['both','awr'],Advantage:['mlp','awr']}
const epochs={quasarsmall:16,quasar:10,quasarplus:8,quasarfast:8}
export const path=stage=>'season7/quasar/'+stage+'-fit.json'
export function audit(stage,data=read(path(stage))){
  const {manifest:m,fits}=data
  const counts=auditManifest(stage,m,config)
  assert.deepEqual(Object.keys(fits),Object.keys(methods))
  let checks=0,worst=0
  const models={}
  for(const [id,pair] of Object.entries(methods)){
    const [variant,method]=pair
    assert.equal(fits[id].length,stage==='quasarsmall'?2:3)
    const nets=fits[id].map((f,i)=>{
      assert.equal(f.manifest,digest(m))
      assert.deepEqual([f.seed,f.stage,f.variant,f.method],[1792760000+i,stage,variant,method])
      assert.equal(f.epochs,epochs[stage])
      assert.equal(f.history.length,f.epochs)
      assert.deepEqual(f.recipe,{width:32,warmup:3,batch:24,rate:.002,trace:.7,penalty:.025,contrast:.12})
      assert.deepEqual(f.actor,{temperature:.55,cap:8,critic:.5,penalty:.025,first:1.5})
      for(const row of f.history)assert.ok(Object.values(row).every(Number.isFinite))
      assert.deepEqual([f.net.stride,f.net.hidden,f.net.attention,f.net.recurrent,f.net.depth],
        [m.stride,32,variant!=='mlp',variant!=='mlp',variant==='depth'])
      assert.ok(Object.values(f.net.weights).every(w=>w.every(Number.isFinite)))
      const v=parity(f)
      checks+=v.count
      worst=Math.max(worst,v.worst)
      return f.net
    })
    models[id]={nets,stride:m.stride,margin:method==='awr'?.12:.045}
  }
  for(const [i,a] of fits.Double.entries())assert.deepEqual(a.history.slice(0,3),fits.Monte[i].history.slice(0,3))
  return {models,counts,checks,worst}
}
export function assemble(stage){
  const manifest=read('runs/s7/gust-'+stage+'-manifest.json')
  const fits=Object.fromEntries(Object.keys(methods).map(id=>[id,
    Array.from({length:stage==='quasarsmall'?2:3},(_,i)=>read('runs/s7/'+stage+'-'+id.toLowerCase()+'-'+i+'.json'))]))
  return {manifest,fits}
}
if(import.meta.main){
  const [op,stage]=process.argv.slice(2)
  assert.ok(['export','verify'].includes(op)&&Object.hasOwn(epochs,stage))
  const dest=path(stage),data=op==='export'?assemble(stage):read(dest)
  const {counts,checks,worst}=audit(stage,data)
  if(existsSync(file(dest)))assert.equal(digest(data),digest(read(dest)))
  else if(op==='export')save(dest,data)
  console.log(stage,counts,checks,worst)
}
