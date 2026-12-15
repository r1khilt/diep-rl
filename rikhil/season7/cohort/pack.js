// Prepare an offline package and budgeted plan. This script does not allocate.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
import {tag,config} from './config.js'
import {validate,total} from './train.js'

export function plan(c,folder){
  assert.deepEqual(c,config(c.bank,c.epoch,c.size))
  assert.match(folder,/^cloud[a-z0-9_-]+$/)
  const {epoch,size}=c
  const file='runs/s7/cohort-'+epoch+'-'+size+'-in.json'
  const jobs=Array.from({length:16},(_,i)=>{
    validate(c,i)
    return {name:tag(epoch,i),entry:'cohort/train',args:file+' '+i}
  })
  return {pack:folder,cpu:14,gib:8,timeout:4400,parallel:8,queue_seconds:7200,
    max_usd:17,project_max_usd:100,jobs}
}

// Numeric batches let the bounded multi-plan launcher interleave this epoch
// with other experiments. All jobs use the identical frozen training input.
export function split(c,firstId,projectLimit=100){
  assert.ok(Number.isSafeInteger(firstId)&&firstId>=10&&firstId<=998)
  assert.ok(Number.isFinite(projectLimit)&&projectLimit>=17&&projectLimit<=5000)
  const plans=[0,1].map(i=>{
    const id=firstId+i,folder='cloud'+id
    const p=plan(c,folder)
    return {name:'runs/s7/plan'+id+'.json',spec:{...p,jobs:p.jobs.slice(8*i,8*(i+1)),
      max_usd:8.5,project_max_usd:projectLimit}}
  })
  assert.equal(new Set(plans.flatMap(r=>r.spec.jobs.map(j=>j.name))).size,16)
  return plans
}

export function prepare(c,firstId,projectLimit){
  assert.ok(c.size==='full')
  const packets=split(c,firstId,projectLimit),input='runs/s7/cohort-'+c.epoch+'-full-in.json'
  assert.equal(digest(read(input)),digest(c))
  for(const {name,spec} of packets)for(const path of [name,'runs/s7/'+spec.pack,
    ...spec.jobs.map(j=>'runs/s7/'+j.name+'.json')])
    assert.ok(!existsSync(file(path)),path)
  for(const {name,spec} of packets){
    execFileSync(process.execPath,['season7/cloud/pack.js',spec.pack,'cohort/train',input],
      {stdio:'inherit',env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''}})
    save(name,spec)
    console.log(name,spec.jobs.length*total(c),'games maximum')
  }
}
if(import.meta.main&&process.argv[2]==='split'){
  const [epoch,id,limit='100']=process.argv.slice(3)
  assert.match(epoch,/^([2-9]|[12][0-9]|3[01])$/)
  const c=read('runs/s7/cohort-'+epoch+'-full-in.json')
  assert.equal(c.epoch,+epoch)
  prepare(c,+id,+limit)
}else if(import.meta.main){
  const [epoch='2',folder='cloud-cohort-'+epoch]=process.argv.slice(2)
  assert.match(epoch,/^([2-9]|[12][0-9]|3[01])$/)
  const input='runs/s7/cohort-'+epoch+'-full-in.json'
  const c=read(input),batch=plan(c,folder)
  assert.equal(c.epoch,+epoch)
  assert.equal(c.size,'full')
  execFileSync(process.execPath,['season7/cloud/pack.js',folder,'cohort/train',input],{stdio:'inherit'})
  const file='cohort-'+epoch+'-plan.json'
  save('runs/s7/'+file,batch)
  console.log(digest(c),batch.jobs.length*total(c),'games maximum')
  console.log('python3 -B season7/cloud/launch.py',file,'--check')
}
