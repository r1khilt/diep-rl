// Verify the observation corpus against the original Double Q archive.
// The deployed actors need no value function and no training-time health.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {parity} from '../gust/panel.js'
import {archive as gust,audit} from '../gust/archive.js'
import {config as gustConfig} from '../gust/recipe.js'
import {config as trimConfig} from '../trim/data.js'
import {config as knotConfig} from '../knot/data.js'

export const cases={
  train:['gust',gustConfig,9],trim:['trim',trimConfig,12],trimlarge:['trim',trimConfig,9],
  knot:['knot',knotConfig,12],knotlarge:['knot',knotConfig,10]
}
export const params={tau:.75,beta:8,cap:100,width:32,batch:24,rate:.002,decay:.001}
export const path=(stage,variant='both')=>'season7/expectile/'+stage+'-'+variant+'.json'
export function original(stage){
  assert.ok(Object.hasOwn(cases,stage))
  const [family,config]=cases[stage]
  const p=family==='gust'?gust(stage):read('season7/'+family+'/'+stage+'-both.json')
  return {...audit(stage,p,'both',config),p}
}

// The difference in log probabilities between actor and clone differs
// from their logit difference only by a state-dependent additive constant.
// Negate just the final policy projection, keeping both GRUs independent.
export function negative(net){
  const weights={...net.weights}
  for(const k of ['policy.weight','policy.bias'])weights[k]=weights[k].map(x=>-x)
  return {...net,weights}
}
export function verify(stage,archive=read(path(stage)),variant='both'){
  const {p,arms}=original(stage)
  const {stride,counts}=p.manifest
  const length=p.fits.mc.length
  assert.deepEqual([archive.stage,archive.variant,archive.pairs.length],[stage,variant,length])
  assert.equal(archive.source,digest(p))
  assert.ok(length>0&&length<=4)
  const actor=[],clone=[]
  let probes=0,worst=0
  for(const [i,q] of archive.pairs.entries()){
    assert.deepEqual([q.stage,q.variant,q.seed,q.params],[stage,variant,1729900000+i,params])
    assert.equal(q.manifest,p.fits.mc[i].manifest)
    assert.equal(q.history.length,cases[stage][2])
    for(const step of q.history){
      assert.equal(Object.keys(step).length,5)
      assert.ok(Object.values(step).every(x=>Number.isFinite(x)&&x>=0))
    }
    const {alpha,average,largest,clipped,effective}=q.stats
    assert.ok(alpha>0&&alpha<=.15&&average>0&&average<=largest&&largest<=params.cap)
    assert.ok(effective>0&&effective<=counts.decisions+.01&&Number.isInteger(clipped)&&clipped>=0&&clipped<=counts.decisions)
    for(const [k,set] of [['actor',actor],['clone',clone]]){
      const fit=q.fits[k],net=fit.net
      assert.deepEqual([net.hidden,net.stride,net.attention,net.recurrent,net.depth],
        [32,stride,['both','attention'].includes(variant),['both','gru'].includes(variant),false])
      assert.ok(Object.values(net.weights).flat().every(Number.isFinite))
      assert.deepEqual(fit.probe.map(r=>r.x),p.fits.mc[i].probe.map(r=>r.x))
      const test=parity(fit)
      probes+=test.count
      worst=Math.max(worst,test.worst)
      set.push(net)
    }
  }
  const Ratio={stride,nets:[...actor,...clone.map(negative)],margin:0}
  return {counts,probes,worst,arms:{MC:arms.MC,DoubleQ:arms.DoubleQ,
    Clone:{stride,nets:clone,margin:0},IQL:{stride,nets:actor,margin:0},Ratio,Limited:{...Ratio,margin:.1}}}
}
export function extract(stage,variant='both'){
  const {p}=original(stage)
  const pairs=p.fits.mc.map((_,i)=>read('runs/s7/expectile-'+stage+'-'+variant+'-'+i+'.json'))
  const q={stage,variant,source:digest(p),pairs}
  verify(stage,q,variant)
  save(path(stage,variant),q)
  return q
}
if(import.meta.main){
  const [op,stage,variant='both']=process.argv.slice(2)
  assert.ok(['export','verify'].includes(op)&&Object.hasOwn(cases,stage))
  assert.ok(['both','attention','gru','mlp'].includes(variant))
  const p=op==='export'?extract(stage,variant):read(path(stage,variant))
  const {counts,probes,worst}=verify(stage,p,variant)
  console.log(stage,variant,counts,probes,worst)
}
