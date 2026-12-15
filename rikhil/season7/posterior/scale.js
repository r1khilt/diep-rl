import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {availableParallelism} from 'node:os'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {file,read,save} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {createPosterior} from './index.js'
import {digest} from '../matched.js'

export const ids=['Adaptive','Fixed','Intercept','Orbitals','NoAction']
export function schedule({version,shard,seed,modes,n,limit,bench,held}){
  assert.equal(version,1)
  assert.ok(Number.isInteger(shard)&&shard>=0&&shard<=6)
  assert.equal(seed,shard?1411000000+10000*(shard-1):1410900000)
  assert.deepEqual(modes,shard?['standard','physics','arena','open','lag']:['standard'])
  assert.equal(n,shard?8:1)
  assert.equal(limit,shard?1500:240)
  assert.equal(Object.keys(bench).length,16)
  assert.deepEqual(held,Object.keys(bench).slice(8))
  const starts=[]
  for(let k=0;k<n;k++)for(const condition of modes)for(const enemy in bench)
    starts.push({seed:seed+starts.length,condition,enemy})
  return starts
}
export function unpack(row,limit){
  assert.ok(Array.isArray(row)&&row.length===17)
  assert.ok(row.every(v=>Number.isSafeInteger(v)&&v>=0))
  return row.slice(0,10).map(v=>{
    const ticks=v>>2,result=(v&3)-1
    assert.ok(v<=(limit<<2)+2&&ticks>0&&result<=1)
    return {ticks,result}
  })
}
export function audit(spec,data){
  const starts=schedule(spec)
  assert.equal(data.hash,digest(spec))
  assert.equal(data.rows.length,starts.length)
  let jobs=0,ticks=0
  for(const row of data.rows)if(row!==null){
    for(const g of unpack(row,spec.limit)){jobs++;ticks+=g.ticks}
  }
  assert.deepEqual([data.usage.jobs,data.usage.ticks,data.complete],[jobs,ticks,jobs===starts.length*10])
  return starts
}

function evaluator({bench,medium,limit}){
  const {Orbitals,Intercept,SafeStill}=bench
  const make=duelWorker()
  const actors=side=>[
    ...['adaptive','fixed'].map(mode=>()=>createPosterior({...Orbitals,posterior:{mode,medium}},side,createAgent(SafeStill,side))),
    ()=>createAgent(Intercept,side),()=>createAgent(Orbitals,side),
    ()=>createAgent({...Orbitals,orbitals:{...Orbitals.orbitals,blind:true}},side)]
  return ({seed,condition,enemy})=>{
    const rival=bench[enemy],opts=options(seed,condition),build=actors(opts.side)
    const layout=({open:'spread',arena:'arena'})[condition]??'center'
    const codes=[],times=ids.map(()=>0),updates=[0,0]
    for(let seat=0;seat<2;seat++)for(let j=0;j<ids.length;j++){
      const i=(j+seed+seat)%ids.length
      const builds=[Orbitals.build,rival.build]
      if(seat)builds.reverse()
      const sim=make({...opts},layout,builds)
      const agent=build[i](),other=createAgent(rival,opts.side)
      let f=sim.observe(),hp=sim.audit(),t=0
      while(t<limit&&hp.every(p=>p.health>0)){
        const start=performance.now()
        const action=agent(f[seat])
        times[i]+=performance.now()-start
        const response=other(f[1-seat])
        f=sim.step(seat?[response,action]:[action,response])
        hp=sim.audit()
        t++
      }
      if(i<2)updates[i]+=agent.sample().updates
      const result=Number(hp[seat].health>0)-Number(hp[1-seat].health>0)
      codes[5*seat+i]=4*t+result+1
    }
    return [...codes,...times.map(ms=>Math.round(ms*1000)),...updates]
  }
}

async function run(tag,input){
  assert.match(tag,/^[a-z0-9-]+$/)
  const spec=read(input),out='runs/s7/'+tag+'.json',starts=schedule(spec)
  const data=existsSync(file(out))?read(out):{hash:digest(spec),rows:starts.map(()=>null),
    complete:false,usage:{jobs:0,ticks:0,ms:0}}
  audit(spec,data)
  const pending=starts.map((_,i)=>i).filter(i=>!data.rows[i])
  if(!pending.length)return console.log('Complete',data.usage)
  const {usage,rows}=data,begin=performance.now(),previous=usage.ms
  const count=Math.max(1,Math.min(pending.length,availableParallelism(),+process.env.S4_MAX_WORKERS||2,+process.env.S4_WORKERS||Infinity))
  usage.workers=count
  function checkpoint(){
    usage.ms=previous+Math.round(performance.now()-begin)
    data.complete=usage.jobs===10*starts.length
    save(out,data)
  }
  const workers=[]
  try{
    await Promise.all(Array.from({length:count},()=>new Promise((resolve,reject)=>{
      const worker=new Worker(new URL(import.meta.url),{workerData:spec})
      workers.push(worker)
      let index
      function next(){
        index=pending.shift()
        if(index===undefined)return resolve()
        worker.postMessage(starts[index])
      }
      worker.on('error',reject).on('exit',code=>{if(index!==undefined)reject(Error('Worker exited '+code))})
      worker.on('message',row=>{
        try{
          const games=unpack(row,spec.limit)
          rows[index]=row
          usage.jobs+=games.length
          usage.ticks+=games.reduce((s,g)=>s+g.ticks,0)
          if(usage.jobs%80===0)checkpoint()
          next()
        }catch(e){reject(e)}
      })
      next()
    })))
  }finally{
    await Promise.all(workers.map(w=>w.terminate()))
    checkpoint()
  }
  audit(spec,data)
  console.log(JSON.stringify(usage))
}
if(!isMainThread&&workerData?.version===1){
  const play=evaluator(workerData)
  parentPort.on('message',start=>parentPort.postMessage(play(start)))
}else if(import.meta.main)await run(...process.argv.slice(2))
