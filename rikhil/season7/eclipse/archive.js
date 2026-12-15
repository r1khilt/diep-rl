import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {parity} from '../gust/panel.js'
import {auditManifest} from '../gust/archive.js'
import {config} from './data.js'
import {checkNetwork} from './index.js'
import {methods} from './playable.js'
export {methods}

const recipe={hidden:32,batch:48,rate:.0025,wd:.001,value:.08,pair:.65,l2:.002}
const count=stage=>stage==='eclipsepilot'?2:3
export const path=stage=>'season7/eclipse/'+stage+'-fit.json'
export function audit(stage,q=read(path(stage))){
  const {manifest:m,fits}=q
  const counts=auditManifest(stage,m,config)
  const models={}
  assert.deepEqual(Object.keys(fits),Object.keys(methods))
  let checks=0,worst=0
  for(const [id,[variant,method]] of Object.entries(methods)){
    assert.equal(fits[id].length,count(stage))
    const pairs=fits[id].map((v,i)=>{
      assert.equal(v.manifest,digest(m))
      assert.deepEqual([v.seed,v.stage,v.variant,v.method,v.epochs],
        [2009845000+i,stage,variant,method,stage==='eclipsepilot'?20:12])
      assert.deepEqual(v.recipe,recipe)
      assert.equal(v.history.length,v.epochs)
      for(const h of v.history){
        assert.deepEqual(Object.keys(h),['total','likelihood_or_mse','auxiliary'])
        assert.ok(Object.values(h).every(x=>Number.isFinite(x)&&x>=0))
      }
      assert.equal(v.heads.length,method==='mean'?1:2)
      return v.heads.map((head,j)=>{
        const {net,probe}=head
        assert.deepEqual([net.stride,net.hidden,net.attention,net.recurrent,net.depth],
          [m.stride,32,['attention','both','depth'].includes(variant),['gru','both','depth'].includes(variant),variant==='depth'])
        checkNetwork(net)
        if(j)assert.deepEqual(probe.map(p=>p.x),v.heads[0].probe.map(p=>p.x))
        const p=parity(head)
        checks+=p.count
        worst=Math.max(worst,p.worst)
        return net
      })
    })
    models[id]=method==='mean'?{nets:pairs.flat(),margin:.04}:{pairs,margin:.04}
  }
  return {counts,checks,worst,models}
}
export function assemble(stage){
  const manifest=read('runs/s7/gust-'+stage+'-manifest.json')
  const fits=Object.fromEntries(Object.keys(methods).map(id=>[id,Array.from({length:count(stage)},
    (_,i)=>read('runs/s7/'+stage+'-'+id.toLowerCase()+'-'+i+'.json'))]))
  return {manifest,fits}
}
if(import.meta.main){
  const [op,stage]=process.argv.slice(2)
  assert.ok(['export','verify'].includes(op))
  config(stage)
  const out=path(stage),q=op==='verify'?read(out):assemble(stage)
  const {counts,checks,worst}=audit(stage,q)
  if(op==='export'){
    if(existsSync(file(out)))assert.equal(digest(read(out)),digest(q))
    else save(out,q)
  }
  console.log(stage,counts,checks,worst)
}
