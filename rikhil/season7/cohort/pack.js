// Prepare an offline package and budgeted plan. This script does not allocate.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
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

if(import.meta.main){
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
