import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {plan,run,check} from '../polar/bench.js'
import {trials} from './recipe.js'
export function proposal(name,id){
  assert.ok(Object.hasOwn(trials,name))
  assert.ok(Number.isSafeInteger(id)&&id>=10&&id<=999)
  const spec=trials[name]
  const total=plan(spec).length*Object.keys(spec.players).length
  const tag='capstan-'+name,pack='cloud'+id,path='runs/s7/plan'+id+'.json'
  const args='runs/s7/'+tag+'-in.json',entry='polar/bench'
  return {spec,total,path,config:{pack,cpu:14,gib:8,parallel:1,queue_seconds:7200,timeout:3950,
    max_usd:1,project_max_usd:5000,jobs:[{name:tag,entry,args}]}}
}
export function pack(name,id){
  const {config,spec,total,path}=proposal(name,id)
  const {entry,args,name:tag}=config.jobs[0]
  assert.ok(!existsSync(file(path))&&!existsSync(file('runs/s7/'+config.pack)))
  assert.ok(!existsSync(file('runs/s7/'+tag+'.json')))
  save(args,spec)
  execFileSync(process.execPath,['season7/cloud/pack.js',config.pack,entry,args],
    {env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''},stdio:'inherit'})
  save(path,config)
  console.log(path,tag,total)
}
if(import.meta.main){
  const [op,...ids]=process.argv.slice(2)
  if(op==='pack'){
    const [id,...names]=ids
    for(const [i,key] of names.entries())pack(key,Number(id)+i)
  }else{
    assert.ok(['run','save'].includes(op))
    for(const key of ids){
      assert.ok(Object.hasOwn(trials,key))
      const c=trials[key],path='runs/s7/capstan-'+key+'.json'
      const result=op==='run'?await run(c,path):read(path)
      check(c,result)
      save('season7/capstan/'+key+'.json',result)
      console.log(key,result.usage)
    }
  }
}
