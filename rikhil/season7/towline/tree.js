// Counterfactual self-play against fixed opponents. Only the training
// harness sees terminal scores. Each branch independently replays the
// prefix and must match the exact camera summary at its decision.
import assert from 'node:assert/strict'
import {availableParallelism} from 'node:os'
import {existsSync} from 'node:fs'
import {once} from 'node:events'
import {Worker,workerData,isMainThread,parentPort} from 'node:worker_threads'
import {save,file} from '../../season6/common.js'
import {game} from '../lagoon/game.js'
import {digest} from '../matched.js'
import {modes} from '../polar/bench.js'
import {control,names,width} from './tactics.js'

export function tasks(c){
  const {players,bench,seed,conditions,actions,n,span,limit,parts,part}=c
  assert.equal(c.family,'towline')
  assert.ok([seed,n,span,limit,parts,part].every(Number.isSafeInteger))
  assert.ok(n>0&&n<201&&parts>=1&&part>=0&&part<parts&&span>=20&&span<=240&&limit>=80&&limit<=1500)
  assert.ok(actions[0]===0&&actions.length>=2&&actions.length<=8&&actions.every(i=>Number.isInteger(i)&&names[i]))
  assert.equal(new Set(actions).size,actions.length)
  assert.equal(new Set(conditions).size,conditions.length)
  assert.ok(conditions.every(k=>Object.hasOwn(modes,k)))
  for(const [roster,tank] of [[players,42],[bench,52]]){
    assert.ok(Object.keys(roster).length)
    assert.equal(new Set(Object.values(roster).map(digest)).size,Object.keys(roster).length)
    assert.ok(Object.values(roster).every(w=>w.build.tank===tank&&!w.towline))
  }
  const rows=[]
  let next=seed
  for(let i=0;i<n;i++)for(const mode of conditions)for(const enemy of Object.keys(bench)){
    for(const player of Object.keys(players)){
      if((next-seed)%parts===part)for(const seat of [0,1])rows.push({seed:next,mode,enemy,player,seat})
      next++
    }
  }
  assert.ok(rows.length>0&&rows.length<=2000&&seed>=1797100000&&next<=1797900000)
  return rows
}
export function replay(c,task,i,j){
  const w=c.players[task.player],history=[]
  const row=game(w,c.bench[task.enemy],task,(base,side)=>
    control(base,side,w.build.stats[4],(x,stage,t)=>{
      assert.equal(history.length,stage)
      history.push([t,Buffer.from(x.buffer,x.byteOffset,x.length).toString('base64')])
      return c.actions[stage?j:i]
    },c.span),c.limit)
  return {history,row}
}
export function collect(c,task,run=replay){
  const n=c.actions.length,branches=[]
  let start=null
  for(let i=0;i<n;i++){
    const {history,row}=run(c,task,i,0)
    if(!i)start=history[0]??null
    assert.deepEqual(history[0]??null,start)
    const second=history[1]??null,ends=[row]
    if(second)for(let j=1;j<n;j++){
      const leaf=run(c,task,i,j)
      assert.deepEqual(leaf.history,history)
      ends.push(leaf.row)
    }
    branches.push({second,ends})
    if(!start)break
  }
  return {task,start,branches}
}
function checkFrame(entry,stage,c,prev){
  assert.equal(entry.length,2)
  const [tick,data]=entry
  assert.ok(Number.isSafeInteger(tick)&&tick>=14&&tick<c.limit)
  const bytes=Buffer.from(data,'base64')
  assert.equal(bytes.toString('base64'),data)
  assert.equal(bytes.length,width)
  assert.equal(bytes[0],stage*63)
  assert.equal(bytes[31],Math.round(63*prev/(names.length-1)))
}
export function verify(c,q,jobs=tasks(c)){
  assert.ok(q.done)
  assert.equal(digest(c),q.hash)
  assert.equal(q.rows.length,jobs.length)
  const seen=new Set()
  let total=0,ticks=0,active=0,secondCount=0,informed=0
  for(const [index,{task,start,branches}] of q.rows.entries()){
    assert.deepEqual(task,jobs[index])
    const key=task.seed+'/'+task.seat
    assert.ok(!seen.has(key))
    seen.add(key)
    if(start){checkFrame(start,0,c,0);active++}
    assert.equal(branches.length,start?c.actions.length:1)
    const outcomes=new Set()
    for(const [i,{second,ends}] of branches.entries()){
      if(second){
        checkFrame(second,1,c,c.actions[i])
        assert.ok(start&&second[0]-start[0]>=c.span)
        secondCount++
      }
      assert.equal(ends.length,second?c.actions.length:1)
      for(const [j,[r,t,changes]] of ends.entries()){
        assert.ok([-1,0,1].includes(r)&&Number.isSafeInteger(t)&&t>(second?.[0]??start?.[0]??0)&&t<=c.limit)
        assert.ok(Number.isSafeInteger(changes)&&changes>=0&&changes<=t)
        if(!i&&!j)assert.equal(changes,0)
        outcomes.add(r)
        total++;ticks+=t
      }
    }
    informed+=+(outcomes.size>1)
  }
  assert.equal(q.usage.jobs,total)
  assert.equal(q.usage.ticks,ticks)
  return {jobs:total,ticks,starts:q.rows.length,active,secondCount,informed}
}
if(!isMainThread&&workerData?.towline){
  const c=workerData.towline
  parentPort.on('message',task=>parentPort.postMessage(collect(c,task)))
}
export async function run(c,dest){
  const jobs=tasks(c)
  assert.ok(!existsSync(file(dest)),'Output exists')
  const cap=Number(process.env.S4_MAX_WORKERS??1)
  assert.ok(Number.isInteger(cap)&&cap>=1&&cap<=18)
  const workers=Math.min(jobs.length,availableParallelism(),cap)
  const rows=[],clock=performance.now(),usage={jobs:0,ticks:0,workers},hash=digest(c)
  let next=0,done=0
  const pool=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{towline:c}}))
  async function serve(worker){
    while(next<jobs.length){
      const i=next++
      worker.postMessage(jobs[i])
      const [row]=await once(worker,'message')
      rows[i]=row
      for(const arm of row.branches)for(const [,t] of arm.ends){usage.jobs++;usage.ticks+=t}
      done++
      if(done%32===0||done===jobs.length)
        console.log('Towline',done,jobs.length,usage.jobs,usage.ticks,Math.round(performance.now()-clock))
    }
  }
  try{await Promise.all(pool.map(serve))}
  finally{await Promise.all(pool.map(worker=>worker.terminate()))}
  const q={hash,done:true,rows,usage:{...usage,ms:Math.round(performance.now()-clock)}}
  verify(c,q,jobs)
  save(dest,q)
  return q
}
