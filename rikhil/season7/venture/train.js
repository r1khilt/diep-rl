import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {recipe,digest} from './config.js'
import {init,schedule,update,reduce,replay} from './learn.js'
export const threads=()=>process.env.S4_DEDICATED==='1'?Number(process.env.S4_MAX_WORKERS||3):3
export async function train(c,output,previous=null,limits={}){
  const started=performance.now()
  const seconds=limits.seconds??Number(process.env.S7_SECONDS||0)
  const steps=limits.steps??Number(process.env.S7_STEPS||0)
  assert.ok(Number.isFinite(seconds)&&seconds>=0&&Number.isSafeInteger(steps)&&steps>=0)
  const hash=digest(c),history=previous?[...previous.history]:[]
  const prior=previous?.usage??{jobs:0,ticks:0,ms:0}
  let state=previous?replay(c,previous,true):init()
  if(previous?.done){
    if(output)save(output,previous)
    return previous
  }
  let last=previous
  const start=history.length
  await withPool(async(play,usage)=>{
    let longest=0
    for(let step=start;step<c.rounds;step++){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      if(step>start&&((steps&&step-start>=steps)||
        (seconds&&performance.now()-started+1.4*longest>=seconds*1000)))break
      const before=performance.now()
      const tasks=schedule(c,step,state.w)
      const records=reduce(tasks,await play(tasks))
      const next=update(c,state,step,records)
      state=next.state
      const {base,points,informed,changed,decisions}=next.metrics
      history.push({records,metrics:next.metrics})
      const total={workers:usage.workers,jobs:prior.jobs+usage.jobs,
        ticks:prior.ticks+usage.ticks,ms:prior.ms+usage.ms}
      last={hash,history,state,usage:total,done:step+1===c.rounds}
      if(output)save(output,last)
      console.log(step,base,points,informed,changed,decisions,total.jobs,total.ticks,Math.round(total.ms))
      longest=Math.max(longest,performance.now()-before)
    }
  },threads())
  console.log(last.done?'done':'checkpoint',history.length,c.rounds)
  return last
}
if(import.meta.main){
  const [name,path,prior]=process.argv.slice(2)
  if(name==='smoke'||name==='pilot'){
    const c=recipe(name),dir='season7/venture/work/'
    save(dir+name+'-in.json',c)
    await train(c,dir+name+'.json',prior?read(prior):null)
  }else{
    assert.match(name,/^venture-[a-z0-9-]+$/)
    const packet=read(path),c=packet.config??packet
    const output='runs/s7/'+name+'.json'
    const previous=prior?read(prior):packet.previous
    const local=existsSync(file(output))?read(output):null
    if(local&&previous){
      replay(c,local,true)
      replay(c,previous,true)
      const n=Math.min(local.history.length,previous.history.length)
      assert.deepEqual(local.history.slice(0,n),previous.history.slice(0,n))
    }
    const resume=local&&(!previous||local.history.length>=previous.history.length)?local:previous
    await train(c,output,resume)
  }
}
