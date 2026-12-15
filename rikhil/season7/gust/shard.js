import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {once} from 'node:events'
import {availableParallelism} from 'node:os'
import {Worker,workerData,isMainThread,parentPort} from 'node:worker_threads'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {build} from '../builds.js'
import {FEATURES,WIDTH,DIM} from '../memory/observe.js'
import {collect,variants,intervention,selector,prefix} from './game.js'

export function schedule(c){
  const {seed,n,bench,conditions,limit,part,parts,group,stride}=c
  const ids=Object.keys(bench)
  assert.ok([seed,n,limit,part,parts,group,stride].every(Number.isSafeInteger))
  assert.ok(n>0&&n<=512&&limit>0&&limit<=(c.adapter==='vesper'?2250:1500)&&parts>0&&parts<=128&&part>=0&&part<parts)
  assert.ok(group>1&&group<=11&&stride>=12&&stride<=240&&['stock','silent'].includes(c.view))
  assert.ok(ids.length&&conditions.length&&new Set(conditions).size===conditions.length)
  assert.equal(new Set(Object.values(bench).map(digest)).size,ids.length)
  const end=seed+n*ids.length*conditions.length
  if(c.fork!==undefined){
    assert.ok(['briar','eclipse','vesper'].includes(c.adapter)&&Number.isSafeInteger(c.fork)&&c.fork>=1&&c.fork<=12)
    assert.ok(group===11&&c.exploreAnchor===false)
    if(c.adapter==='briar')assert.ok(seed>=2007740000&&end<=2007780000)
  }
  if(c.adapter==='vesper'){
    assert.ok(seed>=2008600000&&end<=2008650000&&c.fork===1&&limit>600)
    assert.equal(c.pilot.build.tank,42)
    assert.equal(c.pilot.build.stats.join(),'0,7,7,7,2,6,4,0')
    assert.ok(!c.pilot.vesper&&c.stride===96)
    for(const w of Object.values(bench))assert.equal(w.build.tank,44)
  }else if(c.adapter==='eclipse'){
    assert.ok(seed>=2009800000&&end<=2009850000&&c.fork!==undefined)
    assert.equal(c.pilot.build.tank,42)
    assert.equal(c.pilot.build.stats.join(),'0,7,7,7,2,6,4,0')
    assert.ok(!c.pilot.eclipse&&c.stride===92)
    for(const w of Object.values(bench))assert.ok([25,49,54].includes(w.build.tank))
  }else if(c.adapter==='briar'){
    assert.ok(seed>=2007700000&&end<=2007800000)
    assert.equal(c.pilot.build.tank,42)
    assert.equal(c.pilot.build.stats.join(),'0,7,7,7,2,6,4,0')
    assert.ok(!c.pilot.briar&&c.stride===96&&(c.fork!==undefined||c.exploreAnchor))
    for(const w of Object.values(bench))assert.ok([31,33,35,44].includes(w.build.tank))
  }else if(c.adapter==='quasar'){
    assert.ok(seed>=1792730000&&end<=1792770000)
    assert.equal(c.pilot.build.tank,42)
    assert.equal(c.pilot.build.stats.join(),'0,7,7,7,2,6,4,0')
    assert.ok(!c.pilot.quasar&&c.stride===148&&c.exploreAnchor)
    for(const w of Object.values(bench))assert.equal(w.build.tank,42)
  }else if(c.adapter==='skiff'){
    assert.ok(seed>=1981000000&&end<=1985000000)
    assert.equal(c.pilot.build.tank,42)
    assert.ok(!c.pilot.skiff&&c.stride===32&&c.exploreAnchor)
    for(const w of Object.values(bench))assert.equal(w.build.tank,52)
  }else if(c.adapter==='knot'){
    assert.ok(seed>=1970100000&&end<=1975000000)
    assert.equal(c.pilot.build.tank,42)
    assert.ok(!c.pilot.knot&&c.stride===112&&c.exploreAnchor)
    for(const w of Object.values(bench))assert.equal(w.build.tank,42)
  }else if(c.adapter==='trim'){
    assert.ok(seed>=1781000000&&end<=1786000000)
    assert.equal(c.pilot.build.tank,42)
    assert.equal(c.stride,96)
    assert.ok(c.pilot.ballast)
  }else{
    assert.equal(c.adapter,undefined)
    assert.ok(seed>=1720000000&&end<=1725000000)
  }
  for(const w of [c.pilot,...Object.values(bench)])assert.deepEqual(w.build,build(w.build.tank,w.build.stats))
  for(const key of conditions)assert.ok(Object.hasOwn(variants,key))
  const jobs=[]
  let next=seed
  for(let j=0;j<n;j++)for(const [i,enemy] of ids.entries())for(const [k,condition] of conditions.entries()){
    if((i*conditions.length+k+j)%parts===part)for(const seat of [0,1])jobs.push({seed:next,seat,enemy,condition})
    next++
  }
  assert.ok(jobs.length)
  return jobs
}
function unpack(s){
  const v=Buffer.from(s,'base64')
  assert.ok(v.length>=FEATURES&&v.length<=WIDTH&&(v.length-FEATURES)%DIM===0)
  assert.equal(v.toString('base64'),s)
  for(let i=0;i<v.length;i++){
    if(i>=FEATURES&&(i-FEATURES)%DIM===0)assert.equal(v[i],60)
    assert.ok(Math.abs(v.readInt8(i))<=120)
  }
}
export function verify(c,p,partial=false){
  const tasks=schedule(c)
  assert.equal(p.hash,digest(c))
  if(!partial)assert.equal(p.done,true)
  assert.equal(p.done,p.records.length===tasks.length)
  assert.ok(p.records.length>0&&p.records.length<=tasks.length)
  let jobs=0,ticks=0,decisions=0,informative=0,active=0
  for(const [i,[seed,seat,group]] of p.records.entries()){
    const task=tasks[i]
    assert.deepEqual([seed,seat],[task.seed,task.seat])
    const main=group[0]
    const at=intervention(c,task)
    assert.equal(group.length,main.visits>at?c.group:1)
    assert.equal(main.changes,0)
    active+=+(group.length>1)
    informative+=+group.some(r=>r.result!==main.result)
    for(const [k,r] of group.entries()){
      const {result,ticks:t,hp,visits,changes,timeout,rows}=r
      assert.ok(Number.isInteger(t)&&t>0&&t<=c.limit&&hp.length===2&&hp.every(Number.isFinite))
      assert.equal(result,Number(hp[0]>0)-Number(hp[1]>0))
      assert.equal(timeout,hp.every(v=>v>0))
      assert.ok(!timeout||t===c.limit)
      assert.equal(rows.length,visits)
      assert.ok(Number.isInteger(changes)&&changes>=0&&changes<=t)
      if(changes===0)assert.deepEqual([r.ticks,hp],[main.ticks,main.hp])
      if(group.length>1)prefix(r,main,at)
      const choose=selector(c,task,k)
      if(c.adapter==='vesper')assert.ok(visits<=1)
      let earliest=c.adapter==='vesper'?600:28
      for(const [j,[at,action,phi,data]] of rows.entries()){
        assert.ok(Number.isInteger(at)&&at>=earliest&&at<t)
        earliest=at+c.stride
        assert.equal(action,choose(j))
        assert.ok(Number.isSafeInteger(phi)&&Math.abs(phi)<=45000)
        unpack(data)
      }
      jobs++;ticks+=t;decisions+=visits
    }
  }
  assert.equal(p.usage.jobs,jobs)
  assert.equal(p.usage.ticks,ticks)
  return {jobs,ticks,decisions,active,informative}
}
if(!isMainThread&&workerData?.gust){
  const c=workerData.gust
  parentPort.on('message',q=>parentPort.postMessage(collect(c,q)))
}
export async function run(c,path,stopAfter=Infinity){
  const jobs=schedule(c),records=[],hash=digest(c)
  const n=Math.min(availableParallelism(),14,jobs.length,Number(process.env.S4_MAX_WORKERS||1))
  assert.ok(Number.isSafeInteger(n)&&n>0)
  const usage={jobs:0,ticks:0,ms:0,workers:n}
  if(path&&existsSync(file(path))){
    const prev=read(path)
    verify(c,prev,true)
    assert.ok(!prev.done)
    records.push(...prev.records)
    Object.assign(usage,prev.usage,{workers:n})
  }
  const pool=n>1?Array.from({length:n},()=>new Worker(new URL(import.meta.url),{workerData:{gust:c}})):[]
  const before=usage.ms,begin=performance.now()
  try{
    while(records.length<jobs.length){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const batch=jobs.slice(records.length,Math.min(jobs.length,stopAfter,records.length+8*n)),rows=[]
      if(!batch.length)break
      let next=0
      if(n===1)for(const q of batch)rows.push(collect(c,q))
      else await Promise.all(pool.map(async w=>{
        while(next<batch.length){
          const j=next++
          w.postMessage(batch[j])
          const [group]=await once(w,'message')
          rows[j]=group
        }
      }))
      for(const [i,group] of rows.entries()){
        const {seed,seat}=batch[i]
        records.push([seed,seat,group])
        for(const g of group){usage.jobs++;usage.ticks+=g.ticks}
      }
      usage.ms=before+Math.round(performance.now()-begin)
      const done=records.length===jobs.length
      if(done||records.length>=stopAfter||records.length%(n*32)===0){
        if(path)save(path,{hash,records,usage,done})
        console.log('Gust',usage.jobs,usage.ticks,records.length,jobs.length,usage.ms)
      }
    }
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
  const result={hash,records,usage,done:records.length===jobs.length}
  verify(c,result,stopAfter<jobs.length)
  return result
}
// Bundle common pilots once when a plan contains several Knot shards.
export function expandKnot(wire,roster){
  const {hash,slot,...params}=wire
  assert.ok(params.adapter==='knot'&&params.pilot===null&&params.bench===null)
  assert.ok(Number.isInteger(slot)&&slot>=0&&slot<roster.pilots.length)
  const c={...params,pilot:roster.pilots[slot],bench:roster.bench}
  assert.equal(hash,digest(c))
  return c
}
if(import.meta.main&&isMainThread){
  const [tag,src]=process.argv.slice(2)
  assert.match(tag,/^gust-(?:[a-z]+-[0-9]+|test-(?:pilot|train|league|trim|trimlarge|knot|knotlarge|knotwide|skiff|skiffscale)-[a-z0-9]+)$/)
  assert.equal(src,'runs/s7/'+tag+'-in.json')
  const cfg=read(src),dest='runs/s7/'+tag+'.json'
  if(tag.startsWith('gust-test-')){
    const {evaluate}=await import('./evaluate.js')
    await evaluate(cfg,dest)
  }else if(cfg.adapter==='knot'&&cfg.pilot===null){
    assert.match(cfg.stage,/^knot(?:check|large|wide)?$/)
    assert.equal(tag,'gust-'+cfg.stage+'-'+cfg.part)
    await run(expandKnot(cfg,read('runs/s7/gust-'+cfg.stage+'-roster.json')),dest)
  }else await run(cfg,dest)
}
