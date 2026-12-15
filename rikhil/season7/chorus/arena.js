import assert from 'node:assert/strict'
import {Worker,parentPort,workerData,isMainThread} from 'node:worker_threads'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,createWriteStream} from 'node:fs'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {names,opening,warm,stride,width} from './index.js'
import {teachers,train,held,schedule,student} from './recipe.js'

const rivals={...train,...held}
const make=duelWorker()
export const digest=input=>createHash('sha256').update(JSON.stringify(input)).digest('hex')
export function game({condition,seed,seat,enemy},p,limit,trace){
  const policies=seat?[rivals[enemy],p]:[p,rivals[enemy]]
  const sim=make(options(seed,condition),{standard:'center',open:'spread',arena:'arena'}[condition],
    policies.map(v=>v.build))
  const side=sim.profile.side,bots=policies.map(w=>createAgent(w,side))
  const encode=opening(side),x=[],prefix=[]
  let f=sim.observe(),state=sim.audit(),ticks=0
  while(ticks<limit&&state.every(v=>v.health>0)){
    const commands=bots.map((agent,i)=>agent(f[i]))
    if(ticks<=warm){
      const a=encode(f[seat])
      if(a)x.push(...a)
      prefix.push(commands[seat])
    }
    trace?.(f[seat],side,commands[seat])
    f=sim.step(commands)
    state=sim.audit()
    ticks++
  }
  const result=Number(state[seat].health>0)-Number(state[1-seat].health>0)
  const sample=bots[seat].sample?.()
  return {x,prefix,ticks,result,timeout:state.every(v=>v.health>0),...sample}
}

export function match(row,students,limit){
  let first
  const records={}
  for(const [id,p] of Object.entries({...Object.fromEntries(names.map((k,i)=>[k,teachers[i]])),...students})){
    const {x,prefix,...g}=game(row,p,limit)
    if(!first)first={x,prefix}
    else{
      assert.deepEqual(x,first.x)
      assert.deepEqual(prefix,first.prefix)
    }
    if(p.chorus){
      assert.ok(Number.isInteger(g.frames))
      const ref=records[names[g.selected??0]]
      assert.deepEqual([g.result,g.ticks,g.timeout],[ref.result,ref.ticks,ref.timeout])
      if(!g.selected)assert.equal(g.changed,0)
    }
    records[id]=g
  }
  if(first.x.length!==width*(warm/stride+1)){
    assert.ok(Object.values(records).every(g=>g.ticks<=warm&&g.ticks===records.Summit.ticks&&g.result===records.Summit.result))
    first.x=null
  }else assert.ok(first.x.every(Number.isFinite))
  return {...row,x:first.x,records}
}

if(!isMainThread&&workerData?.chorus){
  const {students,limit}=workerData
  parentPort.on('message',row=>parentPort.postMessage(match(row,students,limit)))
}
export async function panel(rows,models,limit,emit){
  const students=Object.fromEntries(Object.entries(models).map(([id,network])=>[id,student(network,true)]))
  assert.ok(Object.keys(students).every(k=>!names.includes(k)))
  const count=Math.min(rows.length,Number(process.env.CHORUS_WORKERS||2))
  assert.ok(Number.isInteger(count)&&count>0&&Number.isInteger(limit)&&limit>warm)
  const workers=Array.from({length:count},()=>new Worker(new URL(import.meta.url),
    {workerData:{chorus:true,students,limit}}))
  const usage={workers:count,jobs:0,ticks:0,seconds:0}
  const start=performance.now()
  try{
    for(let i=0;i<rows.length;i+=count*4){
      if(existsSync('runs/s7/STOP'))throw Error('Stopped')
      const batch=rows.slice(i,i+count*4),out=[]
      let next=0
      await Promise.all(workers.map(async w=>{
        while(next<batch.length){
          const j=next++
          w.postMessage(batch[j])
          ;[out[j]]=await once(w,'message')
        }
      }))
      for(const row of out){
        for(const g of Object.values(row.records)){usage.jobs++;usage.ticks+=g.ticks}
        await emit(row)
      }
      usage.seconds=(performance.now()-start)/1000
      console.error('Completed',i+batch.length,'of',rows.length,JSON.stringify(usage))
    }
    return usage
  }finally{await Promise.all(workers.map(w=>w.terminate()))}
}
if(import.meta.main&&isMainThread){
  const [path,begin,n,cap='1500',checkpoint,layout]=process.argv.slice(2)
  const seed=Number(begin),starts=Number(n),limit=Number(cap)
  const input=checkpoint&&JSON.parse(readFileSync(checkpoint))
  assert.ok(!layout||layout==='--independent')
  const independent=!!layout
  if(input)assert.ok(seed>=input.seed+input.starts&&input.limit===limit)
  const jobs=schedule(seed,starts,!!input,independent)
  const stream=createWriteStream(path,{flags:'wx'})
  await once(stream,'open')
  const write=async row=>{if(!stream.write(JSON.stringify(row)+'\n'))await once(stream,'drain')}
  await write({seed,starts,limit,names,evaluation:!!input,independent,fit:input&&digest(input)})
  const usage=await panel(jobs,input?.models??{},limit,row=>{
    if(input)delete row.x
    return write(row)
  })
  stream.end(JSON.stringify({usage})+'\n')
  await once(stream,'finish')
}
