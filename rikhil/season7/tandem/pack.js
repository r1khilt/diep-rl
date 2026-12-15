import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
import {schedule} from './collect.js'

export function bundle(stage,id,first,n,config,tag){
  assert.ok(Number.isInteger(id)&&id>=10&&id<=999&&Number.isInteger(n)&&n>=1&&n<=9)
  const pack='cloud'+id,out='runs/s7/plan'+id+'.json'
  for(const p of [out,'runs/s7/'+pack])assert.ok(!existsSync(file(p)),p)
  const tmp=config(stage,first)
  const roster={bench:tmp.bench,pilot:tmp.pilot,router:tmp.router}
  const rosterFile='runs/s7/'+tmp.family+'-'+stage+'-roster.json'
  if(existsSync(file(rosterFile)))assert.deepEqual(read(rosterFile),roster)
  else save(rosterFile,roster)
  const jobs=Array.from({length:n},(_,j)=>{
    const i=j+first,c=config(stage,i),name=tag(stage,i),args='runs/s7/'+name+'-in.json'
    schedule(c)
    const {bench,pilot,router,...rest}=c
    const wire={...rest,hash:digest(c)}
    if(existsSync(file(args)))assert.deepEqual(read(args),wire)
    else save(args,wire)
    assert.ok(!existsSync(file('runs/s7/'+name+'.json')))
    return {name,args,entry:'breakwater/train'}
  })
  execFileSync(process.execPath,['season7/cloud/pack.js',pack,'breakwater/train',rosterFile,...jobs.map(q=>q.args)],
    {stdio:'inherit',env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''}})
  save(out,{pack,cpu:14,gib:8,timeout:4400,parallel:n,queue_seconds:7200,
    max_usd:Math.ceil(1.05*n*100)/100,project_max_usd:5000,jobs})
}
