// Full-information contextual bandit data from deterministic simulator
// continuations. Tandem and Luff have eleven outcomes at one decision.
// Relay enumerates all possible first takeover times on a pilot path.
import assert from 'node:assert/strict'
import {Worker,workerData,isMainThread,parentPort} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {existsSync} from 'node:fs'
import {once} from 'node:events'
import {read,save,file} from '../../season6/common.js'
import {build} from '../builds.js'
import {modes} from '../polar/bench.js'
import {WIDTH,FEATURES,DIM} from '../memory/observe.js'
import {digest} from '../matched.js'
import {group as allActions} from './game.js'
import {group as stopping} from '../relay/game.js'
import {validate as validateStopping} from '../relay/check.js'
import {validate as validateTree} from '../fjord/tree.js'
import {window,names} from './index.js'
import {names as late} from '../luff/index.js'

const group=(c,q)=>c.family==='relay'?stopping(c,q):allActions(c,q)

export function hydrate(q,{pilot,router,bench}){
  const {family,stage,part,seed,conditions,n,limit,parts,hash}=q
  const c={family,stage,pilot,router,part,seed,bench,conditions,n,limit,parts}
  assert.equal(hash,digest(c))
  return c
}
export function schedule(c){
  const {family,pilot,router,part,parts,n,bench,seed,conditions,limit}=c
  assert.ok(['tandem','luff','relay','fjord'].includes(family))
  assert.ok([part,parts,n,seed,limit].every(Number.isSafeInteger))
  assert.ok(part>=0&&part<parts&&parts>0&&parts<=64&&n>0&&n<=256&&n%parts===0)
  assert.ok(limit>=200&&limit<=1500)
  const keys=Object.keys(bench)
  assert.ok(keys.length&&conditions.length&&new Set(conditions).size===conditions.length)
  const end=seed+keys.length*n*conditions.length
  assert.equal(new Set(Object.values(bench).map(digest)).size,keys.length)
  if(family==='fjord'){
    assert.ok(seed>=2120000000&&end<=2129000000)
    assert.deepEqual(pilot.build,build(42,[0,7,7,7,5,4,3,0]))
    assert.equal(router.times.length,2)
    assert.ok(router.times[1]<limit&&router.times[0]>=48&&router.moves.length===2)
    assert.ok(conditions.every(k=>['center','open','arena','physics','clean'].includes(k)))
    for(const w of Object.values(bench))assert.deepEqual(w.build,build(42,w.build.stats))
  }else if(family==='relay'){
    assert.ok(seed>=2060000000&&end<=2067000000)
    assert.deepEqual(pilot.build,build(42,pilot.build.stats))
    assert.ok([5,7].includes(pilot.build.stats[4])&&!pilot.trim&&!pilot.relay)
    assert.ok(router.trim.gate==='rapid'&&router.trim.warm===72&&router.trim.stride===96)
    for(const w of Object.values(bench))assert.deepEqual(w.build,build(w.build.tank,w.build.stats))
  }else if(family==='luff'){
    assert.ok(seed>=1950000000&&end<=1955000000)
    assert.equal(names.length,late.length)
    assert.deepEqual(pilot.build,build(42,pilot.build.stats))
    assert.ok(!pilot.luff&&Number.isInteger(router.warm)&&router.warm>=128&&router.warm<limit)
    for(const w of Object.values(bench))assert.deepEqual(w.build,build(w.build.tank,w.build.stats))
  }else{
    assert.ok(seed>=1920000000&&end<=1925000000)
    assert.deepEqual(pilot.build,build(42,[0,7,7,7,7,3,2,0]))
    assert.deepEqual(Object.keys(router.experts),names.slice(1,8))
    for(const w of Object.values(router.experts))assert.deepEqual(w.build,pilot.build)
    for(const w of Object.values(bench))assert.deepEqual(w.build,build(42,w.build.stats))
  }
  const jobs=[]
  let next=seed
  for(let j=0;j<n;j++)for(const [k,condition] of conditions.entries()){
    assert.ok(Object.hasOwn(modes,condition))
    for(const [i,enemy] of keys.entries()){
      if((j+3*i+k)%parts===part)for(const seat of [0,1])jobs.push({seed:next,condition,enemy,seat})
      next++
    }
  }
  return jobs
}
export function verify(c,p,partial=false){
  assert.equal(p.hash,digest(c))
  const tasks=schedule(c)
  assert.equal(p.done,p.records.length===tasks.length)
  assert.ok(p.records.length>0&&p.records.length<=tasks.length&&(partial||p.done))
  const counts={jobs:0,ticks:0,active:0,informative:0,unique:0,frames:0}
  for(const [i,{seed,seat,at,rows,history}] of p.records.entries()){
    assert.deepEqual([seed,seat],[tasks[i].seed,tasks[i].seat])
    if(c.family==='fjord'){
      assert.equal(at,null)
      validateTree(rows,history,c)
    }else if(c.family==='relay'){
      assert.equal(at,null)
      validateStopping(rows,history,c)
    }else{
      assert.equal(rows.length,at===null?1:names.length)
      assert.equal(history.length===0,at===null)
    }
    if(at!==null){
      assert.ok(Number.isInteger(at)&&at>=c.router.warm)
      assert.ok(history.length>0&&history.length<=window)
      for(const encoded of history){
        const bytes=Buffer.from(encoded,'base64')
        assert.equal(bytes.toString('base64'),encoded)
        assert.ok(bytes.length>=FEATURES&&bytes.length<=WIDTH&&(bytes.length-FEATURES)%DIM===0)
        for(let j=0;j<bytes.length;j++){
          assert.ok(Math.abs(bytes.readInt8(j))<=120)
          if(j>=FEATURES&&(j-FEATURES)%DIM===0)assert.equal(bytes[j],60)
        }
      }
    }
    if(history.length){
      counts.active++
      counts.frames+=history.length
      counts.informative+=+rows.some(q=>q[0]!==rows[0][0])
      counts.unique+=new Set(rows.map(q=>q.join(','))).size
    }
    for(const r of rows){
      const [result,ticks,hp]=r
      assert.ok(r.length===3&&r.every(Number.isInteger))
      assert.ok([-1,0,1].includes(result)&&ticks>0&&ticks<=c.limit)
      assert.ok(at===null||ticks>at)
      assert.ok(Math.abs(hp)<=1000)
      counts.jobs++
      counts.ticks+=ticks
    }
  }
  assert.deepEqual([p.usage.jobs,p.usage.ticks],[counts.jobs,counts.ticks])
  return counts
}
if(!isMainThread&&workerData?.tandem){
  const c=workerData.tandem
  parentPort.on('message',q=>parentPort.postMessage(group(c,q)))
}
export async function run(c,path,until=Infinity){
  const jobs=schedule(c),records=[],hash=digest(c)
  const n=Math.min(availableParallelism(),14,jobs.length,Number(process.env.S4_MAX_WORKERS||1))
  assert.ok(Number.isInteger(n)&&n>0)
  const usage={jobs:0,ticks:0,ms:0,workers:n}
  if(existsSync(file(path))){
    const prev=read(path)
    verify(c,prev,true)
    assert.ok(!prev.done)
    records.push(...prev.records)
    Object.assign(usage,prev.usage,{workers:n})
  }
  const before=usage.ms,start=performance.now()
  const pool=n===1?[]:Array.from({length:n},()=>new Worker(new URL(import.meta.url),{workerData:{tandem:c}}))
  let packet
  try{
    while(records.length<Math.min(until,jobs.length)){
      if(existsSync(file('runs/s7/STOP')))throw Error('Training stopped')
      const tasks=jobs.slice(records.length,Math.min(until,records.length+4*n)),rows=[]
      let cursor=0
      if(n===1)for(const q of tasks)rows.push(group(c,q))
      else await Promise.all(pool.map(async w=>{
        while(cursor<tasks.length){
          const i=cursor++
          w.postMessage(tasks[i])
          const [g]=await once(w,'message')
          rows[i]=g
        }
      }))
      for(const r of rows){
        records.push(r)
        for(const [,ticks] of r.rows){usage.jobs++;usage.ticks+=ticks}
      }
      usage.ms=Math.round(before+performance.now()-start)
      packet={hash,records,usage,done:records.length===jobs.length}
      save(path,packet)
      console.log(c.family,records.length,jobs.length,usage.jobs,usage.ticks,usage.ms)
    }
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
  verify(c,packet,until<jobs.length)
  return packet
}
