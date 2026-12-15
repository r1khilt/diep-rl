// Store one pair of matched fits per training volume. Reconstruct each
// update schedule without the private replay stream or optimizer state.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {compile} from '../memory/network.js'
import {estimate} from '../polar/score.js'
import {config,schedule} from './recipe.js'
import {design,screen,verify,summarize,run} from './panel.js'

export const load=name=>read('season7/tiller/'+name+'.json')
const raw=name=>read('runs/s7/tiller-'+name+'.json')
export function auditFit(stage,method,fit,hashes){
  const c=config(stage)
  assert.deepEqual(fit.identity,{algorithm:method,variant:'both',config:digest(c)})
  assert.equal(fit.done,true)
  assert.equal(fit.history.length,c.updates)
  const total={jobs:0,ticks:0,samples:0,active:0,w:0,l:0,d:0,informative:0}
  for(const [i,{usage:u,metrics:m,schedule:id}] of fit.history.entries()){
    assert.equal(id,hashes[i])
    assert.ok(Object.values(u).every(n=>Number.isSafeInteger(n)&&n>=0))
    assert.equal(u.jobs,2*c.starts*c.group)
    assert.equal(u.w+u.l+u.d,u.jobs)
    assert.ok(u.active<=u.jobs&&u.active%c.group===0&&u.informative*c.group<=u.active)
    assert.ok(u.samples<=u.active*Math.ceil(c.limit/c.stride)&&u.samples>=u.active)
    assert.ok(u.ticks>=u.jobs&&u.ticks<=u.jobs*c.limit)
    assert.ok(m.error>=0&&m.error<.0008)
    if(!m.skip){
      assert.ok(Object.values(m).every(Number.isFinite))
      if(method==='rloo')assert.equal(m.critic,0)
    }
    for(const k of Object.keys(total))total[k]+=u[k]
  }
  assert.deepEqual(total,fit.usage)
  const {policy}=fit,net=policy.network
  assert.ok(net.attention&&net.recurrent&&!net.depth)
  assert.deepEqual([policy.stride,net.stride,net.hidden],[c.stride,c.stride,c.hidden])
  assert.ok(Object.values(net.weights).flat().every(Number.isFinite))
  compile(net)
  return total
}
export function competitors(q,selection=load('screen')){
  const top=summarize(screen,selection).alternative
  return {[top]:screen.players[top],PPO:q.ppo.policy,Group:q.rloo.policy}
}
export function audit(stage,q,selection=load('screen')){
  const {ppo,rloo,evaluation}=q
  const c=config(stage)
  const hashes=Array.from({length:c.updates},(_,i)=>digest(schedule(c,i)))
  const usage=[auditFit(stage,'ppo',ppo,hashes),auditFit(stage,'rloo',rloo,hashes)]
  assert.deepEqual(ppo.history[0].usage,rloo.history[0].usage)
  const spec=design(stage,competitors(q,selection))
  const rows=verify(spec,evaluation)
  const out=summarize(spec,evaluation)
  const delta=estimate(rows.Group,rows.PPO,false,spec.seed)
  const total={jobs:0,ticks:0}
  for(const k of Object.keys(total))for(const u of [...usage,evaluation.usage])total[k]+=u[k]
  return {out,delta,total}
}
export function exportData(stage){
  const selection=raw('screen')
  const fits={ppo:raw(stage+'-ppo'),rloo:raw(stage+'-rloo'),evaluation:raw(stage+'-panel')}
  const q=audit(stage,fits,selection)
  assert.deepEqual(q.out,raw(stage+'-report'))
  save('season7/tiller/screen.json',selection)
  save('season7/tiller/'+stage+'.json',{...fits,...q})
  return q
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  assert.ok(['export','verify','replay'].includes(op)&&keys.length)
  for(const id of keys){
    assert.ok(['pilot','scale','repeat'].includes(id))
    const q=op==='export'?exportData(id):audit(id,load(id))
    if(op==='verify')for(const key of ['out','delta','total'])assert.deepEqual(q[key],load(id)[key])
    if(op==='replay'){
      const archived=load(id)
      const packet=await run(design(id,competitors(archived)))
      assert.equal(digest(packet),digest(archived.evaluation))
    }
    console.log(id,q.total,q.delta)
  }
}
