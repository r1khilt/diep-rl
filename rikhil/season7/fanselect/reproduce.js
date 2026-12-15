// Replay the full experiment from rikhil/. Keep transient training features
// in memory and never overwrite a frozen model or result.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {read} from '../../season6/common.js'
import {train} from './fit.js'
import {fitAim} from './lead.js'

const stem='season7/fanselect/'
const cached=process.argv.includes('--cached-features')
function check(key,got){
  const expected=read(stem+key+'.json')
  if(got.usage){
    for(const q of [expected,got]){
      delete q.usage.ms
      delete q.usage.workers
    }
  }
  assert.deepEqual(JSON.parse(JSON.stringify(got)),expected,key+' differs')
  console.log(key+' OK')
}
function run(key){
  if(cached)return read('runs/s7/fanselect-'+key+'.json')
  return JSON.parse(execFileSync(process.execPath,[stem+key+'.js'],{
    maxBuffer:128*1024*1024,stdio:['ignore','pipe','inherit']
  }))
}
if(!cached)for(const key of ['start','fixed'])check(key,run(key))
{
  const data=run('collect')
  const {player,trials,train:stats}=train(data)
  check('local',player)
  const {seed,n,duration,usage,rows}=data
  check('train',{seed,n,duration,usage,trials,stats,records:rows.map(({x,...r})=>r)})
}
if(!cached)for(const key of ['evaluate','diagnose','second'])check(key==='evaluate'?'paired':key,run(key))
{
  const data=run('target')
  const {player,...summary}=fitAim(data)
  check('aim',player)
  const {seed,n,limit,usage,rows}=data
  check('target',{seed,n,limit,usage,...summary,rows:rows.map(({samples,...r})=>({...r,n:samples.length}))})
}
if(!cached)for(const key of ['blend','confirm','timing'])check(key,run(key))
