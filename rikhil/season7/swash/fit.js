// Train on the paired Rapid 5 / Dual 5 outcomes. Opponent folds keep both
// seats, all modes and every start for a particular rival together.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {ids,outcomes} from './collect.js'
import {steps,channels} from './observe.js'
import {logits,choose} from './index.js'

export const variants=['last','attention','gru','both']
export const parameters={risk:.12,margin:.03}
export const keys={last:'Last',attention:'Attention',gru:'Memory',both:'Swash'}
export function inspect(fit=read('season7/swash/fit.json')){
  const rows=ids.slice(0,2).flatMap(outcomes)
  const folds={}
  for(const k of ids.slice(0,2)){
    const names=[...new Set(rows.filter(r=>r.group===k).map(r=>r.enemy))].sort()
    for(const [i,id] of names.entries()){
      assert.ok(!(id in folds))
      folds[id]=i%5
    }
  }
  assert.equal(digest({steps,channels,rows}),fit.source)
  assert.deepEqual(folds,fit.folds)
  assert.deepEqual([fit.seed,fit.steps,fit.dim,fit.width,fit.repeats,fit.epochs],
    [1769500000,steps,channels.length,16,3,10])
  assert.deepEqual(Object.keys(fit.variants),variants)
  const models={},results={}
  let probes=0,worst=0
  for(const version of variants){
    const {oof,nets}=fit.variants[version],id=keys[version]
    assert.equal(nets.length,3)
    assert.equal(oof.length,rows.length)
    assert.ok(oof.every(p=>p.length===2&&p.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=100001)))
    for(const [j,net] of nets.entries()){
      assert.equal(net.seed,fit.seed+50+j)
      assert.equal(!!net.weights['query.weight'],['attention','both'].includes(version))
      assert.equal(!!net.weights['cell.weight_ih_l0'],['gru','both'].includes(version))
      assert.ok(Object.values(net.weights).every(a=>a.every(Number.isFinite)))
      assert.deepEqual(net.inputs,rows.flatMap(({x},i)=>x?[i]:[]).filter((_,i)=>i%111===0))
      assert.equal(net.inputs.length,net.probes.length)
      for(const [i,t] of net.inputs.entries()){
        const b=Buffer.from(rows[t].x,'base64')
        const output=logits(net,new Int8Array(b.buffer,b.byteOffset,b.length))
        assert.equal(net.probes[i].length,9)
        for(const [a,q] of output.entries())worst=Math.max(worst,Math.abs(q-net.probes[i][a]))
        probes++
      }
    }
    let changed=0,points=0,extraLosses=0,switches=0
    for(const [i,r] of rows.entries()){
      if(!r.x)assert.deepEqual(oof[i],[0,0])
      if(choose(parameters,oof[i].map(v=>v/100000))!=='Keep')continue
      switches++
      changed+=+(r.base!==r.alternate)
      points-=r.y/2
      extraLosses+=+(r.base<0)-+(r.alternate<0)
    }
    results[id]={switches,changed,points,extraLosses}
    models[id]={...parameters,nets:nets.map(({weights})=>({weights}))}
  }
  assert.ok(probes>0&&worst<.00003)
  return {models,results,probes,worst}
}
if(import.meta.main){
  const copy=process.argv[2]==='export'
  const q=read(copy?'runs/s7/swash-fit.json':'season7/swash/fit.json')
  const {probes,worst,results}=inspect(q)
  if(copy)save('season7/swash/fit.json',q)
  console.log(probes,worst,results)
}
