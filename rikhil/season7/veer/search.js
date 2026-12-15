// Antithetic evolution strategies. Each plus/minus pair faces exactly the
// same layouts, both seats and opponents. The four ablations reuse those
// schedules, with independently optimized weights. Raw scores are stored
// so the optimizer state can be reconstructed without repeating physics.
import assert from 'node:assert/strict'
import {Worker,workerData,isMainThread,parentPort} from 'node:worker_threads'
import {once} from 'node:events'
import {availableParallelism} from 'node:os'
import {existsSync} from 'node:fs'
import {read,file,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {digest} from '../matched.js'
import {match,modes} from '../polar/bench.js'
import {gaussian} from '../gyre/gaussian.js'
import {initial,attach,valid} from './policy.js'

const round=x=>Math.round(x*1e9)*1e-9+0
const clamp=(x,r)=>Math.max(-r,Math.min(x,r))
export const cap=(c)=>4*c.iterations*c.directions*c.starts
export function validate(c){
  const {family,model,seed,directions,iterations,starts,sigma,rate,limit,conditions,bench,pilot}=c
  assert.equal(family,'veer')
  assert.ok([seed,directions,iterations,starts,limit].every(Number.isSafeInteger))
  assert.ok(directions>=2&&directions<=48&&iterations>0&&iterations<=400)
  assert.ok(starts>=1&&starts<=32&&limit>=120&&limit<=1500)
  assert.ok(seed>=2020000000&&seed+cap(c)/4<=2027000000)
  assert.ok(sigma>=.02&&sigma<=.5&&rate>0&&rate<=.2)
  assert.ok(conditions.length&&new Set(conditions).size===conditions.length)
  for(const k of conditions)assert.ok(Object.hasOwn(modes,k)&&!modes[k].transport?.inputTicks)
  const keys=Object.keys(bench)
  assert.ok(keys.length>=3&&new Set(Object.values(bench).map(digest)).size===keys.length)
  for(const k of keys){
    assert.match(k,/^[A-Z][A-Za-z0-9]*$/)
    assert.ok(bench[k].build.tank===42)
  }
  const g=initial(model)
  assert.ok(valid(g));attach(pilot,g)
  return cap(c)
}

// A shuffled block includes each pilot once. Use an independent stream
// for directions, so model width cannot change the game schedule.
export function schedule(c,i){
  const {seed,conditions,starts,directions,bench}=c
  const random=rng(seed^Math.imul(0x7f4a7c15,i+1))
  const offset=Math.floor(random()*conditions.length)
  const total=starts*directions,first=seed+total*i
  let order=[]
  return Array.from({length:total},(_,j)=>{
    if(!order.length){
      order=Object.keys(bench)
      for(let a=order.length-1;a>0;a--){
        const b=Math.floor(random()*(a+1)),v=order[a]
        order[a]=order[b];order[b]=v
      }
    }
    return {seed:first+j,enemy:order.pop(),condition:conditions[(offset+j)%conditions.length]}
  })
}

export function init(c){
  const {theta}=initial(c.model),zeros=()=>theta.map(()=>0)
  return {theta,mean:[...theta],first:zeros(),second:zeros(),step:0}
}
export function generation(c,state){
  const i=state.step,random=rng((c.seed^0x24962f9b)+Math.imul(i,0x6ab37253))
  const tasks=schedule(c,i)
  const noise=Array.from({length:c.directions},()=>state.theta.map(()=>round(gaussian(random))))
  const genes=noise.flatMap(vector=>[1,-1].map(sign=>({id:c.model,
    theta:state.theta.map((x,j)=>round(clamp(x+sign*c.sigma*vector[j],5)))})))
  assert.ok(genes.every(valid))
  return {noise,tasks,genes,hash:digest([tasks,genes])}
}

// Rank the absolute paired effects, retaining sign and half-ranks for
// ties. A fully tied pair contributes zero even when other pairs improve.
export function effects(rows){
  const score=arm=>arm.reduce((s,[r,,edge])=>s+r+.32*edge/100,0)/arm.length
  const delta=Array.from({length:rows.length/2},(_,i)=>round(score(rows[2*i])-score(rows[2*i+1])))
  return delta.map(x=>{
    if(!x)return 0
    const rank=delta.reduce((a,y)=>a+(Math.abs(y)<Math.abs(x)?1:Math.abs(y)===Math.abs(x)?.5:0),0)
    return Math.sign(x)*rank/delta.length
  })
}
export function update(c,state,g,rows){
  const plus=effects(rows),n=plus.length,step=state.step+1
  const first=[],second=[],mean=[]
  const rate=c.rate*(1-.65*(step-1)/c.iterations)
  const theta=state.theta.map((v,j)=>{
    let grad=0
    for(let i=0;i<n;i++)grad+=g.noise[i][j]*plus[i]
    grad=grad/(2*n*c.sigma)
    const m=first[j]=round(.9*state.first[j]+.1*grad)
    const u=second[j]=round(.99*state.second[j]+.01*grad*grad)
    const dx=(m/(1-.9**step))/(Math.sqrt(u/(1-.99**step))+1e-6)
    const next=round(clamp(v+rate*(dx-.009*v),3))
    mean[j]=round(state.mean[j]+Math.max(1/step,.12)*(next-state.mean[j]))
    return next
  })
  return {theta,mean,first,second,step}
}

export function play(c,g,task){
  const spec={players:{Agent:attach(c.pilot,g)},bench:c.bench,limit:c.limit}
  const [r,t,,a,b]=match(spec,task,'Agent')
  return [r,t,Math.round(100*clamp((a-b)/178,1))+0]
}
if(!isMainThread&&workerData?.veer){
  const c=workerData.veer
  parentPort.on('message',([g,task])=>parentPort.postMessage(play(c,g,task)))
}

export function audit(c,q,partial=false){
  const expected=validate(c)
  assert.equal(q.hash,digest(c))
  assert.ok(q.history.length<=c.iterations)
  assert.equal(q.done,q.history.length===c.iterations)
  if(!partial)assert.equal(q.done,true)
  let state=init(c),jobs=0,ticks=0
  for(const h of q.history){
    const g=generation(c,state)
    assert.equal(h.hash,g.hash)
    assert.equal(h.rows.length,c.directions*2)
    for(const arm of h.rows){
      assert.equal(arm.length,c.starts*2)
      for(const row of arm){
        assert.equal(row.length,3)
        const [r,t,edge]=row
        assert.ok([-1,0,1].includes(r)&&Number.isInteger(t)&&t>0&&t<=c.limit)
        assert.ok(Number.isInteger(edge)&&Math.abs(edge)<=100&&r*edge>=0)
        jobs++;ticks+=t
      }
    }
    state=update(c,state,g,h.rows)
    assert.equal(h.state,digest(state))
  }
  assert.deepEqual(q.state,state)
  assert.deepEqual([jobs,ticks],[q.usage.jobs,q.usage.ticks])
  if(!partial)assert.equal(jobs,expected)
  return {id:c.model,theta:state.mean}
}

export async function search(c,path,stop=c.iterations){
  validate(c)
  const workers=Math.min(14,availableParallelism(),Number(process.env.S4_MAX_WORKERS||1))
  assert.ok(Number.isSafeInteger(workers)&&workers>0)
  const q={hash:digest(c),history:[],state:init(c),done:false,usage:{jobs:0,ticks:0,ms:0,workers}}
  if(path&&existsSync(file(path))){
    const previous=read(path)
    audit(c,previous,true)
    assert.ok(!previous.done)
    Object.assign(q,previous)
    q.usage.workers=workers
  }
  const begin=performance.now(),past=q.usage.ms
  const pool=workers===1?[]:Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{veer:c}}))
  try{
    while(q.state.step<Math.min(stop,c.iterations)&&!existsSync(file('runs/s7/STOP'))){
      const g=generation(c,q.state),count=c.starts*2
      const rows=g.genes.map(()=>Array(count))
      let next=0
      await Promise.all((pool.length?pool:[null]).map(async w=>{
        while(next<rows.length*count){
          const job=next++,i=job%rows.length,j=Math.floor(job/rows.length)
          const task={...g.tasks[(i>>1)*c.starts+(j>>1)],seat:j&1}
          let value
          if(w){
            w.postMessage([g.genes[i],task])
            value=(await once(w,'message'))[0]
          }else value=play(c,g.genes[i],task)
          rows[i][j]=value
          q.usage.jobs++;q.usage.ticks+=value[1]
        }
      }))
      q.state=update(c,q.state,g,rows)
      q.history.push({hash:g.hash,rows,state:digest(q.state)})
      q.done=q.state.step===c.iterations
      q.usage.ms=past+Math.round(performance.now()-begin)
      if(path)save(path,q)
      if(q.state.step%3===0||q.done)console.log('Veer',q.state.step,'jobs',q.usage.jobs,'ticks',q.usage.ticks,
        'ms',q.usage.ms,'effects',effects(rows).filter(Boolean).length)
    }
    audit(c,q,true)
    return q
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
}
