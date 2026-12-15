// Every arm restarts from the same layout, under the unmodified offline engine.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {once} from 'node:events'
import {availableParallelism} from 'node:os'
import {Worker,workerData,parentPort,isMainThread} from 'node:worker_threads'
import {file,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {encode} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {play,variants} from './game.js'
import {actions} from './index.js'

export function plan(spec){
  const {seed,n,limit,players,bench,conditions,stride}=spec
  assert.equal(spec.kind,'evaluation')
  assert.ok([seed,n,limit,stride].every(Number.isSafeInteger)&&n>=1&&n<=128&&limit>=28&&limit<=1500)
  const names=Object.keys(bench),ids=Object.keys(players)
  assert.equal(ids[0],'Pilot')
  assert.ok(ids.length>1&&ids.length<=16&&names.length&&conditions.length)
  assert.equal(new Set(conditions).size,conditions.length)
  assert.equal(new Set(Object.values(bench).map(digest)).size,names.length)
  assert.equal(new Set(Object.values(players).map(digest)).size,ids.length)
  assert.deepEqual(players.Pilot,{stride,constant:0})
  for(const [id,policy] of Object.entries(players)){
    assert.match(id,/^[A-Z][A-Za-z0-9]*$/)
    assert.equal(policy.stride,stride)
    if(policy.nets){
      assert.equal(policy.constant,undefined)
      assert.ok(policy.nets.length&&policy.nets.length<=8)
      for(const net of policy.nets)assert.equal(net.stride,stride)
    }else assert.ok(Number.isSafeInteger(policy.constant)&&actions[policy.constant])
  }
  const jobs=[]
  let next=seed
  for(const condition of conditions){
    assert.ok(Object.hasOwn(variants,condition))
    for(const enemy of names)for(let i=0;i<n;i++,next++)for(const seat of [0,1])
      jobs.push({seed:next,enemy,condition,seat,tank:bench[enemy].build.tank})
  }
  if(spec.adapter==='skiff'){
    assert.ok(seed>=1985000000&&next<=1989000000)
    assert.ok(spec.pilot.build.tank===42&&!spec.pilot.skiff&&stride===32)
  }else if(spec.adapter==='knot'){
    assert.ok(seed>=1975000000&&next<=1979000000)
    assert.ok(spec.pilot.build.tank===42&&!spec.pilot.knot&&stride===112)
  }else if(spec.adapter==='trim'){
    assert.ok(seed>=1786000000&&next<=1788000000)
    assert.ok(spec.pilot.ballast&&spec.pilot.build.tank===42&&stride===96)
  }else{
    assert.equal(spec.adapter,undefined)
    assert.ok(seed>=1725000000&&next<=1727900000)
  }
  return jobs
}
export function trial(spec,q,id){
  const g=play(spec,q,{policy:spec.players[id]})
  return [...encode(g),g.visits,g.changes]
}
if(!isMainThread&&workerData?.gustTest){
  const c=workerData.gustTest
  parentPort.on('message',([task,id])=>parentPort.postMessage(trial(c,task,id)))
}
export function verify(spec,q){
  const jobs=plan(spec),ids=Object.keys(spec.players)
  assert.equal(q.done,true)
  assert.equal(q.hash,digest(spec))
  assert.deepEqual(Object.keys(q.records),ids)
  assert.equal(q.usage.jobs,jobs.length*ids.length)
  let sum=0
  const games={}
  for(const id of ids){
    assert.equal(q.records[id].length,jobs.length)
    games[id]=jobs.map((r,i)=>{
      const row=q.records[id][i]
      assert.ok(row.length===7&&row.every(Number.isFinite))
      const [result,ticks,timeout,hp,opp,visits,changes]=row
      assert.ok(Number.isInteger(ticks)&&ticks>0&&ticks<=spec.limit)
      assert.equal(result,Number(hp>0)-Number(opp>0))
      assert.equal(timeout,+(hp>0&&opp>0))
      if(timeout)assert.equal(ticks,spec.limit)
      assert.ok(Number.isInteger(visits)&&visits>=0&&visits<=Math.max(0,Math.ceil((ticks-28)/spec.stride)))
      assert.ok(Number.isInteger(changes)&&changes>=0&&changes<=ticks)
      if(!visits||id==='Pilot')assert.equal(changes,0)
      if(!changes)assert.deepEqual(row.slice(0,6),q.records.Pilot[i].slice(0,6))
      sum+=ticks
      return {...r,result,ticks,timeout,visits,changes}
    })
  }
  assert.equal(q.usage.ticks,sum)
  return games
}
export function compare(spec,q){
  const games=verify(spec,q),out={}
  for(const [id,rows] of Object.entries(games)){
    if(id==='Pilot')continue
    const cell=f=>table(rows.filter(f),games.Pilot.filter(f),spec.seed)
    const group=key=>Object.fromEntries([...new Set(rows.map(q=>q[key]))].map(k=>[k,cell(r=>r[key]===k)]))
    out[id]={whole:cell(()=>true),classes:group('tank'),conditions:group('condition'),
      active:rows.filter(q=>q.visits).length,overrides:rows.filter(q=>q.changes).length,
      visits:rows.reduce((s,q)=>s+q.visits,0)}
  }
  return out
}
export async function evaluate(spec,path){
  const jobs=plan(spec),ids=Object.keys(spec.players)
  const n=Math.min(availableParallelism(),Number(process.env.S4_MAX_WORKERS||1),14)
  assert.ok(Number.isSafeInteger(n)&&n>0)
  if(path)assert.ok(!existsSync(file(path)))
  const pool=Array.from({length:n},()=>new Worker(new URL(import.meta.url),{workerData:{gustTest:spec}}))
  const usage={jobs:0,ticks:0,ms:0,workers:n}
  const records=Object.fromEntries(ids.map(k=>[k,[]]))
  let next=0
  const start=performance.now(),total=ids.length*jobs.length
  try{
    await Promise.all(pool.map(async w=>{
      while(next<total){
        const i=next++,j=Math.floor(i/ids.length),id=ids[i%ids.length]
        w.postMessage([jobs[j],id])
        const [row]=await once(w,'message')
        records[id][j]=row
        usage.ticks+=row[1]
        usage.jobs++
        if(usage.jobs%128===0||usage.jobs===total){
          if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
          usage.ms=Math.round(performance.now()-start)
          console.log('Gust test',usage.jobs,total,usage.ticks,usage.ms)
        }
      }
    }))
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
  const packet={records,usage,done:true,hash:digest(spec)}
  verify(spec,packet)
  if(path)save(path,packet)
  return packet
}
