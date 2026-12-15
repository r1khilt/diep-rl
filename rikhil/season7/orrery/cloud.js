// Build a package for one frozen comparison. No provider calls or keys.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {file,save} from '../../season6/common.js'
import {plan} from '../polar/bench.js'
import {studies} from './repair.js'
export function prepare(key,number){
  assert.ok(Object.hasOwn(studies,key))
  assert.ok(Number.isInteger(number)&&number>=10&&number<=999)
  const input=studies[key],name='orrery-'+key
  const args='runs/s7/'+name+'-in.json'
  const spec={pack:'cloud'+number,cpu:14,gib:8,timeout:3500,parallel:1,queue_seconds:7200,
    max_usd:.96,project_max_usd:5000,jobs:[{name,entry:'polar/bench',args}]}
  const jobs=plan(input).length*Object.keys(input.players).length
  return {input,spec,args,jobs,path:'runs/s7/plan'+number+'.json'}
}
if(import.meta.main){
  const {spec,input,args,jobs,path}=prepare(process.argv[2],Number(process.argv[3]))
  assert.ok(!existsSync(file(path))&&!existsSync(file('runs/s7/'+spec.pack)))
  assert.ok(!existsSync(file('runs/s7/'+spec.jobs[0].name+'.json')))
  save(args,input)
  execFileSync(process.execPath,['season7/cloud/pack.js',spec.pack,'polar/bench',args],
    {env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''},stdio:'inherit'})
  save(path,spec)
  console.log(jobs,'scheduled games, offline plan',path)
}
