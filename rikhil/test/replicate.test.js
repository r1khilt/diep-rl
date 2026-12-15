import test from 'node:test'
import assert from 'node:assert/strict'
import {read,count} from '../season6/common.js'
import {plan,bundled} from '../season7/contrast/evaluate.js'
import {transitions} from '../season7/duelist/diagnose.js'
test('The independent Contrast panel replays all three scores and paired intervals',()=>{
  const {usage,seed,n,training,outcomes,scores}=read('season7/contrast/independent.json')
  assert.deepEqual(training,bundled().training)
  const schedule=plan(seed,n)
  const by={}
  for(const id of ['Ribbon','Fixed','Contrast']){
    assert.equal(outcomes[id].length,schedule.length)
    const rows=by[id]=schedule.map((q,i)=>({...q,result:outcomes[id][i],ticks:0}))
    const {w,l,d}=count(rows)
    assert.deepEqual([w,l,d],[scores[id].w,scores[id].l,scores[id].d])
    if(id!=='Ribbon')assert.deepEqual(transitions(rows,by.Ribbon,seed),scores[id].vsPilot)
  }
  assert.equal(usage.jobs,3600)
  assert.deepEqual(transitions(by.Contrast,by.Fixed,seed),scores.Contrast.vsFixed)
})
