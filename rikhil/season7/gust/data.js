import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {config} from './recipe.js'
import {schedule,verify} from './shard.js'

const tag=(stage,i)=>'gust-'+stage+'-'+i
export function job(stage,i){
  const name=tag(stage,i)
  return {name,args:'runs/s7/'+name+'-in.json',entry:'gust/shard'}
}
export function packet(stage,id,start=0,count,configure=config){
  const {parts}=configure(stage)
  count??=parts-start
  assert.ok([id,start,count].every(Number.isSafeInteger)&&id>=10&&id<1000)
  assert.ok(start>=0&&count>=1&&start+count<=parts&&count<=48)
  return {pack:'cloud'+id,cpu:14,gib:8,parallel:Math.min(count,9),queue_seconds:7200,timeout:3600,
    max_usd:Math.ceil(count*.88*100)/100,project_max_usd:5000,
    jobs:Array.from({length:count},(_,i)=>job(stage,start+i))}
}
export function pack(stage,id,start=0,count,configure=config){
  const spec=packet(stage,id,start,count,configure),dest='runs/s7/plan'+id+'.json'
  assert.ok(!existsSync(file(dest))&&!existsSync(file('runs/s7/'+spec.pack)))
  const inputs=[]
  for(const [i,{name,args}] of spec.jobs.entries()){
    assert.ok(!existsSync(file('runs/s7/'+name+'.json')))
    const c=configure(stage,i+start)
    schedule(c)
    if(existsSync(file(args)))assert.deepEqual(read(args),c)
    else save(args,c)
    inputs.push(args)
  }
  execFileSync(process.execPath,['season7/cloud/pack.js',spec.pack,'gust/shard',...inputs],
    {env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''},stdio:'inherit'})
  save(dest,spec)
  return spec
}
export function manifest(stage,configure=config){
  const {parts,pilot,group,stride,conditions,bench,n}=configure(stage)
  const shards=[],counts={jobs:0,ticks:0,decisions:0,active:0,informative:0}
  const starts=new Set()
  for(let i=0;i<parts;i++){
    const c=configure(stage,i),{name}=job(stage,i)
    const bytes=readFileSync(file('runs/s7/'+name+'.json'))
    const p=JSON.parse(bytes)
    const m=verify(c,p)
    for(const [seed,seat] of p.records){
      const k=seed*2+seat
      assert.ok(!starts.has(k))
      starts.add(k)
    }
    for(const k of Object.keys(counts))counts[k]+=m[k]
    shards.push({name,hash:digest(c),sha256:createHash('sha256').update(bytes).digest('hex'),
      records:p.records.length,...m})
  }
  assert.equal(starts.size,2*n*conditions.length*Object.keys(bench).length)
  assert.equal(counts.jobs,starts.size+(group-1)*counts.active)
  return {stage,pilot:digest(pilot),group,stride,shards,counts}
}
if(import.meta.main){
  const [cmd,stage,id,start='0',count]=process.argv.slice(2)
  if(cmd==='pack')pack(stage,+id,+start,count?+count:config(stage).parts-(+start))
  else{
    assert.equal(cmd,'verify')
    const m=manifest(stage)
    save('runs/s7/gust-'+stage+'-manifest.json',m)
    console.log(stage,m.counts)
  }
}
