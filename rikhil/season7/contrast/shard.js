// Draw one decision per independent start. Fork all patterns at exactly
// the same frame and reject any disagreement before the intervention.
import {Worker,workerData,parentPort,isMainThread} from 'node:worker_threads'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {existsSync,writeFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {equalFrame} from '../regret/sampler.js'
import {actions,step,width,warm} from '../parallax/index.js'
import {createContrast,horizon} from './index.js'

export const signature=c=>createHash('sha256').update(JSON.stringify({c,horizon,actions,step,width,warm})).digest('hex')
export function schedule(c,start,n){
  assert.ok(c.seed===970000000&&Number.isSafeInteger(start)&&Number.isSafeInteger(n)&&
    start>=0&&n>0&&start+n<=2000000)
  const keys=Object.keys({...c.train,...c.held}),m=c.modes.length
  return Array.from({length:n},(_,j)=>{
    const i=start+j,seed=c.seed+i
    return {seed,enemy:keys[i%keys.length],condition:c.modes[Math.floor(i/keys.length)%m],
      seat:Math.floor(i/(keys.length*m))%2,earliest:warm+horizon*Math.floor(rng(seed^0xa71d88b9)()*5)}
  })
}
export function checkPrefix(saved,f,commands,seat,fork){
  if(!saved||!equalFrame(f[0],saved.f[0])||!equalFrame(f[1],saved.f[1])||
      !isDeepStrictEqual(commands[1-seat],saved.commands[1-seat])||
      !fork&&!isDeepStrictEqual(commands[seat],saved.commands[seat]))throw Error('Unmatched prefix')
}
const make=duelWorker()
export function group(c,row){
  const {seed,seat,enemy,condition,earliest}=row
  const roster={...c.train,...c.held},rival=roster[enemy]
  const policies=seat?[rival,c.pilot]:[c.pilot,rival]
  const settings=options(seed,condition),layout={standard:'center',arena:'arena',open:'spread'}[condition]
  let at,x,before,games=0,ticks=0,verified=0
  const prefix=[]
  function branch(code){
    const sim=make(settings,layout,policies.map(p=>p.build))
    const bots=policies.map(p=>createAgent(p,settings.side))
    let t=0,f=sim.observe(),s=sim.audit(),fork
    bots[seat]=createContrast({...c.pilot,contrast:{}},settings.side,bots[seat],obs=>{
      if(t<earliest)return 0
      fork=t
      if(!code){at=t;x=Array.from(obs)}
      else if(t!==at||!isDeepStrictEqual(Array.from(obs),x))throw Error('Unmatched decision')
      return code
    })
    while(t<(fork===undefined?c.limit:fork+horizon)&&s[0].health>0&&s[1].health>0){
      const commands=[bots[0](f[0]),bots[1](f[1])]
      if(!code&&(fork===undefined||t===fork))prefix.push({f,commands})
      else if(code&&t<=at){
        checkPrefix(prefix[t],f,commands,seat,t===at)
        verified++
      }
      if(t===fork){
        const hp=[s[seat].health,s[1-seat].health]
        if(!code)before=hp
        else assert.deepEqual(hp,before)
      }
      f=sim.step(commands);s=sim.audit();t++
    }
    if(fork!==at)throw Error('Missed fork')
    games++;ticks+=t
    if(at===undefined)return
    const us=s[seat].health,them=s[1-seat].health
    const result=Number(us>0)-Number(them>0)
    const y=((before[1]-them)-(before[0]-us))/16+result
    if(!Number.isFinite(y))throw Error('Invalid return')
    return [y,result,t-at]
  }
  const first=branch(0)
  if(!first)return {games,ticks,verified}
  const outcomes=[first,...actions.slice(1).map((_,i)=>branch(i+1))]
  assert.equal(verified,(actions.length-1)*(at+1))
  assert.equal(x.length,width)
  return {games,ticks,verified,at,x,outcomes}
}
if(!isMainThread&&workerData?.contrast){
  parentPort.on('message',rows=>parentPort.postMessage(rows.map(row=>group(workerData.contrast,row))))
}
export async function collect(c,start,n){
  const jobs=schedule(c,start,n),rows=[]
  const workers=Math.min(n,Number(process.env.S4_MAX_WORKERS||2))
  assert.ok(Number.isInteger(workers)&&workers>0)
  const usage={workers,jobs:0,ticks:0,verified:0,matched:0,informative:0,ms:0}
  const begin=performance.now()
  const threads=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{contrast:c}}))
  try{
    let at=0
    await Promise.all(threads.map(async w=>{
      while(at<jobs.length){
        if(existsSync('runs/s7/STOP'))throw Error('Stopped')
        const i=at
        at+=3
        w.postMessage(jobs.slice(i,i+3))
        const [batch]=await once(w,'message')
        for(const [k,g] of batch.entries()){
          usage.jobs+=g.games;usage.ticks+=g.ticks;usage.verified+=g.verified
          if(g.x){
            usage.matched++
            if(g.outcomes.some(x=>x[0]!==g.outcomes[0][0]))usage.informative++
          }
          rows[i+k]=g
        }
        usage.ms=performance.now()-begin
        if(i%60===0)console.log('Contrast progress',JSON.stringify(usage))
      }
    }))
  }finally{await Promise.all(threads.map(w=>w.terminate()))}
  assert.equal(rows.length,n)
  return {hash:signature(c),start,n,usage,rows:rows.map((q,i)=>({...jobs[i],...q}))}
}
if(import.meta.main&&isMainThread){
  const [id,path,start,n]=process.argv.slice(2)
  assert.match(id,/^contrast-[a-z0-9-]+$/)
  const out=await collect(read(path),+start,+n)
  console.log(out.usage)
  if(process.env.CONTRAST_TEMP==='1')writeFileSync('/private/tmp/'+id+'.json',JSON.stringify(out),{flag:'wx'})
  else save('runs/s7/'+id+'.json',out)
}
