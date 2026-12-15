// The complete simulator streams remain under runs/. A portable checkpoint
// contains the collection manifest, fitted JS networks, selected histories
// for parity and the raw match records for the independent pilot panel.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {table} from '../polar/paired.js'
import {schedule} from './shard.js'
import {config} from './recipe.js'
import {alternatives,panel,parity} from './panel.js'
import {compare,verify} from './evaluate.js'

export const archive=(stage,k='both')=>read('season7/gust/'+stage+'-'+k+'.json')
const local=k=>read('runs/s7/gust-'+k+'.json')
export function auditManifest(stage,m,configure=config){
  const {parts,pilot,group,stride}=configure(stage)
  assert.deepEqual([m.stage,m.pilot,m.group,m.stride,m.shards.length],[stage,digest(pilot),group,stride,parts])
  const seen=new Set(),sum={jobs:0,ticks:0,decisions:0,active:0,informative:0}
  for(const [i,v] of m.shards.entries()){
    const c=configure(stage,i),tasks=schedule(c)
    assert.equal(v.name,'gust-'+stage+'-'+i)
    assert.equal(v.hash,digest(c))
    assert.match(v.sha256,/^[a-f0-9]{64}$/)
    assert.equal(v.records,tasks.length)
    assert.equal(v.jobs,v.records+(group-1)*v.active)
    assert.ok(v.ticks>=v.jobs&&v.ticks<=v.jobs*c.limit)
    assert.ok(v.informative<=v.active&&v.active<=v.records)
    // With a later intervention a singleton can record a partial prefix
    // ending before the assigned decision, without any counterfactuals.
    const partial=(v.records-v.active)*((c.fork??1)-1)
    assert.ok(v.decisions>=v.active*group&&v.decisions<=v.active*group*Math.ceil(c.limit/stride)+partial)
    for(const key of Object.keys(sum)){
      assert.ok(Number.isSafeInteger(v[key])&&v[key]>=0)
      sum[key]+=v[key]
    }
    for(const t of tasks){
      const key=t.seed*2+t.seat
      assert.ok(!seen.has(key))
      seen.add(key)
    }
  }
  const c=configure(stage)
  assert.equal(seen.size,c.n*Object.keys(c.bench).length*c.conditions.length*2)
  assert.deepEqual(sum,m.counts)
  return sum
}
export function audit(stage,q,variant='both',configure=config){
  const {manifest:m,fits}=q
  const counts=auditManifest(stage,m,configure)
  const epochs={pilot:12,train:9,league:7,trimcheck:4,trim:12,trimlarge:9,knotcheck:4,knot:12,knotlarge:10,knotwide:8,
    skiffcheck:4,skiff:12,skiffscale:9}[stage]
  assert.ok(epochs&&['mlp','gru','attention','both'].includes(variant))
  assert.equal(fits.mc.length,fits.retrace.length)
  assert.ok(fits.mc.length>0&&fits.mc.length<=8)
  const summary={count:0,worst:0}
  const net=method=>{
    const nets=fits[method].map((f,i)=>{
      assert.equal(f.manifest,digest(m))
      assert.deepEqual([f.method,f.stage,f.variant,f.seed,f.history.length],
        [method,stage,variant,1729900000+i,epochs])
      assert.deepEqual(f.recipe,{width:32,warmup:3,batch:24,rate:.002,trace:.7,penalty:.025,contrast:.12})
      for(const step of f.history)assert.ok(Object.values(step).every(Number.isFinite))
      assert.deepEqual([f.net.attention,f.net.recurrent,f.net.depth,f.net.hidden,f.net.stride],
        [['attention','both'].includes(variant),['gru','both'].includes(variant),false,32,m.stride])
      assert.ok(Object.values(f.net.weights).flat().every(Number.isFinite))
      const r=parity(f)
      summary.count+=r.count
      summary.worst=Math.max(summary.worst,r.worst)
      return f.net
    })
    return {stride:m.stride,nets,margin:.045}
  }
  const MC=net('mc'),DoubleQ=net('retrace')
  for(const [i,f] of fits.mc.entries())assert.deepEqual(f.history.slice(0,3),fits.retrace[i].history.slice(0,3))
  const arms=/^(?:trim|knot|skiff)/.test(stage)?{MC,DoubleQ}:alternatives(stage,MC,DoubleQ)
  return {counts,summary,arms}
}
export function results(stage,id,q,packet){
  const {arms}=audit(stage,q)
  const spec=panel(id,arms),rows=verify(spec,packet)
  const comparisons=compare(spec,packet),vsAlign={}
  for(const [k,g] of Object.entries(rows))if(k!=='Align')vsAlign[k]=table(g,rows.Align,spec.seed)
  return {comparisons,vsAlign,usage:packet.usage}
}
export function extract(stage,n,variant='both',configure=config){
  const fits={}
  for(const method of ['mc','retrace'])
    fits[method]=Array.from({length:n},(_,i)=>local([stage,variant,method,i].join('-')))
  const q={manifest:local(stage+'-manifest'),fits}
  audit(stage,q,variant,configure)
  const dest=stage.startsWith('skiff')?'skiff':stage.startsWith('knot')?'knot':stage.startsWith('trim')?'trim':'gust'
  save('season7/'+dest+'/'+stage+'-'+variant+'.json',q)
  return q
}
export const path=(stage,id)=>'season7/gust/eval-'+stage+'-'+id+'.json'
if(import.meta.main){
  const [op,stage,option='both',n='2']=process.argv.slice(2)
  assert.ok(['pilot','train','league'].includes(stage))
  assert.ok(['export','verify','save','report'].includes(op))
  if(op==='export'||op==='verify'){
    const q=op==='export'?extract(stage,+n,option):archive(stage,option)
    const {counts,summary}=audit(stage,q,option)
    console.log(stage,option,counts,summary)
  }else{
    const id=option,key='test-'+stage+'-'+id
    const packet=op==='save'?local(key):read(path(stage,id))
    const out=results(stage,id,archive(stage),packet)
    if(op==='save'){
      assert.equal(digest(out.comparisons),digest(local(key+'-report')))
      save(path(stage,id),packet)
    }
    console.log(id,out.usage)
    for(const [k,v] of Object.entries(out.vsAlign)){
      const {w,l,d,mean}=v.after
      console.log(k,w,l,d,...[mean,v.delta.mean,v.delta.lo,v.delta.hi].map(x=>(x*100).toFixed(3)))
    }
  }
}
