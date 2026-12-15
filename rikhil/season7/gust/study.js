import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {table} from '../polar/paired.js'
import {archive,audit,path} from './archive.js'
import {panel} from './panel.js'
import {evaluate,plan,verify} from './evaluate.js'

// Compare network designs on exactly the same stored games, preserving
// ensemble size, seed order, training epochs, decision stride and fallback.
export const variants={MLP:'mlp',Attention:'attention',GRU:'gru',Both:'both'}
export function candidates(stage,load=archive){
  const common=load(stage,'both'),results={Align:{stride:56,constant:1}}
  for(const [name,variant] of Object.entries(variants)){
    const q=variant==='both'?common:load(stage,variant)
    assert.equal(digest(q.manifest),digest(common.manifest))
    const {arms}=audit(stage,q,variant)
    for(const [m,network] of Object.entries({MC:arms.MC,Q:arms.DoubleQ})){
      assert.equal(network.nets.length,common.fits.mc.length)
      results[name+m]={...network,fallback:1}
    }
  }
  return results
}
export function spec(stage,id){
  assert.ok(['pilot','train','league'].includes(stage))
  const arms=id==='anatomy'?candidates(stage):audit(stage,archive(stage)).arms
  return panel(id,arms)
}
export function report(c,q){
  const rows=verify(c,q)
  const pair=(a,b)=>table(rows[a],rows[b],c.seed)
  const prior=Object.keys(rows)
  const summary={}
  for(const id of prior)if(id!=='Align')summary[id]=pair(id,'Align')
  if(rows.BothQ){
    for(const variant of Object.keys(variants))summary[variant+'Q vs MC']=pair(variant+'Q',variant+'MC')
    for(const name of ['MLP','GRU','Attention'])summary['BothQ vs '+name+'Q']=pair('BothQ',name+'Q')
  }
  return summary
}
export function pack(stage,id,n,cfg=spec(stage,id)){
  assert.ok(['pilot','train','league','trim','trimlarge','knot','knotlarge','knotwide','skiff','skiffscale'].includes(stage))
  assert.match(id,/^[a-z0-9]+$/)
  assert.equal(cfg.adapter,stage.startsWith('skiff')?'skiff':stage.startsWith('knot')?'knot':stage.startsWith('trim')?'trim':undefined)
  const name='gust-test-'+stage+'-'+id
  const count=plan(cfg).length*Object.keys(cfg.players).length
  assert.ok(Number.isSafeInteger(n)&&n>=10&&n<=999&&count<=50000)
  const folder='cloud'+n,src='runs/s7/'+name+'-in.json',dest='runs/s7/plan'+n+'.json'
  for(const f of [dest,'runs/s7/'+folder,'runs/s7/'+name+'.json'])assert.ok(!existsSync(file(f)),f)
  if(existsSync(file(src)))assert.deepEqual(read(src),cfg)
  else save(src,cfg)
  execFileSync(process.execPath,['season7/cloud/pack.js',folder,'gust/shard',src],
    {env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''},stdio:'inherit'})
  save(dest,{pack:folder,cpu:14,gib:8,parallel:1,queue_seconds:7200,timeout:4350,
    max_usd:1.04,project_max_usd:5000,jobs:[{entry:'gust/shard',name,args:src}]})
  console.log(dest,name,count,digest(cfg))
}
if(import.meta.main){
  const [op,stage,...rest]=process.argv.slice(2)
  assert.ok(['pack','show','report','run','save'].includes(op))
  const n=op==='pack'?+rest.shift():0
  assert.ok(rest.length)
  for(const [i,id] of rest.entries()){
    if(op==='pack'){pack(stage,id,n+i);continue}
    const c=spec(stage,id)
    console.log(stage,id,plan(c).length*Object.keys(c.players).length,digest(c))
    if(op==='show')continue
    const raw='runs/s7/gust-test-'+stage+'-'+id+'.json'
    const q=op==='run'?await evaluate(c,raw):read(op==='save'?raw:path(stage,id))
    const summary=report(c,q)
    if(op!=='report')save(path(stage,id),q)
    console.log('Align',summary.Pilot.base,q.usage)
    for(const [key,v] of Object.entries(summary)){
      const {w,l,d,mean}=v.after
      console.log(key,w,l,d,...[mean,v.delta.mean,v.delta.lo,v.delta.hi].map(x=>(100*x).toFixed(3)))
    }
  }
}
