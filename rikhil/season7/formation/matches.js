import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {compileAway} from '../away.js'
import {native} from '../phase/native.js'
import {isolated} from '../fairness/round.js'
import {stress} from '../transfer/stress.js'
import {opponents} from '../league.js'
import {createAgent} from '../../season4/agents.js'
import {formation,createFormation} from './index.js'

const model=name=>read('models/'+name+'.json')
export const baseline=read('season7/citadel/local.json')
const {Forge,Sparrow}=read('season7/recipes/elite.json').bench
export const training={Kestrel:model('kestrel'),Bolt:model('bolt'),Snow:model('snow'),Forge,
  Gale:read('season7/wild/gale.json'),Citadel:baseline,Ram:opponents.Ram}
export const held={Breach:model('breach'),Sparrow,Maple:model('maple'),Atlas:model('atlas'),
  Snare:read('season7/exploiters/snare.json'),Pulse:model('pulse')}
export const benchmark={Kestrel:training.Kestrel,...held}
const home={
  standard:{condition:'standard'},spread:{condition:'danny'},arena:{condition:'arena'},
  sampled:{condition:'danny',transport:{inputTicks:2,stride:2}},
  burst:{condition:'danny',transport:{inputTicks:2,viewTicks:2,jitterTicks:2,drop:.2,burst:4}}
}
export const modes=['standard','sampled','native','settled','burst']
export function validate(name,seed,size){
  if(!/^formation[\w-]*$/.test(name)||!Number.isInteger(seed)||!Number.isInteger(size)||
     size<1||seed<880000000||seed+size>890000000)throw Error('Invalid formation run')
}
export function schedule(seed,count,enemies,conditions,limit){
  if(!Number.isInteger(limit)||limit<2||limit%2)throw Error('Expected even game cap')
  const jobs=[]
  for(const [i,condition] of conditions.entries())for(let j=0;j<count;j++)for(const enemy of enemies)
    for(const seat of [0,1])jobs.push({seed:seed+i*count+j,seat,enemy,condition,limit})
  return jobs
}
if(!isMainThread){
  const {roster,source}=workerData
  const engines={}
  parentPort.on('message',({player,job})=>{
    const {seed,seat,enemy,condition,limit}=job
    const policies=[player,roster[enemy]]
    let result
    if(condition==='native'||condition==='settled'){
      const play=engines[condition]??=native(isolated(source,condition==='settled'))
      const calls=[0,0]
      result=play({seed,seat,policies,limit,inspect(i,f,a){
        if(f.tick!==2*calls[i]++||a.alternate||a.stat!==undefined||a.tank!==undefined)
          throw Error('Invalid paired native game')
        if(f.tick===0){
          const b=policies[i^seat].build
          assert.equal(f.tank,b.tank)
          assert.deepEqual(f.stats,b.stats)
        }
      }})
      assert.equal(calls[0],calls[1])
      assert.equal(calls[0]*2,result.ticks)
    }else{
      if(!Object.hasOwn(home,condition))throw Error('Invalid home condition '+condition)
      const {channels,...game}=stress({seed,seat,policies,limit,...home[condition]})
      result={...game,used:channels[0].used,drops:channels[0].dropped}
    }
    parentPort.postMessage({...result,enemy,condition,limit})
  })
}

export async function pool(roster,conditions,run){
  // Fail closed if the shared registry hasn't yet learned this controller.
  const probe=formation(),test=createAgent(probe,3000)
  const f={tick:0,gridX:130,gridY:160,alive:true,healthFraction:1,
    entities:[{x:452,y:26,radius:31,sides:1,color:15},{x:80,y:40,radius:16,sides:1,color:2}]}
  assert.deepEqual(test(f),createFormation(probe,3000)(f),'Formation registry missing')
  const source=conditions.some(k=>['native','settled'].includes(k))?compileAway():null
  const workers=Math.min(availableParallelism(),Number(process.env.S4_MAX_WORKERS||2),Number(process.env.S4_WORKERS||Infinity))
  if(!Number.isInteger(workers)||workers<1)throw Error('Invalid worker count')
  const pool=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{roster,source}}))
  const usage={workers,jobs:0,ticks:0,ms:0}
  async function play(candidates,jobs){
    const start=performance.now(),out=candidates.map(()=>[])
    let index=0
    await Promise.all(pool.map(async worker=>{
      while(index<jobs.length*candidates.length){
        const i=index++,j=i%jobs.length,k=Math.floor(i/jobs.length)
        worker.postMessage({job:jobs[j],player:candidates[k]})
        ;[out[k][j]]=await once(worker,'message')
      }
    }))
    const starts=new Map()
    for(const list of out)for(const g of list){
      if(g.starts){
        if(!starts.has(g.seed))starts.set(g.seed,[g.side,g.starts])
        assert.deepEqual([g.side,g.starts],starts.get(g.seed))
      }
      usage.jobs++
      usage.ticks+=g.ticks
    }
    usage.ms+=performance.now()-start
    return out
  }
  try{return await run(play,usage)}
  finally{await Promise.all(pool.map(w=>w.terminate()))}
}
