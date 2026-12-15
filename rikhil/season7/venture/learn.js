import assert from 'node:assert/strict'
import {initial,size} from './index.js'
import {job} from '../league.js'
import {digest} from './config.js'

export function schedule(c,step,w){
  const enemies=Object.keys(c.train)
  assert.ok(c.version===1&&enemies.length===4&&enemies.every(k=>!c.held[k])&&c.modes.length===4)
  assert.ok([c.seed,c.noise,c.rounds,c.starts,step,c.limit].every(Number.isSafeInteger)&&
    c.seed>=1320000000&&c.seed+c.rounds*c.starts<=1323000000&&
    c.noise>=1323000000&&c.noise+4*c.rounds*c.starts<=1328000000&&
    c.starts>=4&&c.starts%4===0&&step>=0&&step<c.rounds&&c.limit>=300&&c.limit<=1500)
  const tasks=[]
  for(let i=0;i<c.starts;i++){
    const j=step*c.starts+i
    const seed=c.seed+j,enemy=c.train[enemies[j%4]],mode=c.modes[(j>>2)%4]
    for(const seat of [0,1]){
      const task=policy=>job({...c.pilot,venture:{...policy,collect:true}},enemy,seed,seat,mode,c.limit)
      tasks.push(task({fixed:0}))
      for(let k=0;k<2;k++)tasks.push(task({w,explore:c.noise+4*j+2*seat+k}))
    }
  }
  return tasks
}

export const same=g=>[g.result,g.ticks,g.hp,g.hurt,g.first,g.timeout]
export function verify(g,j){
  const s=g.sample
  assert.deepEqual([g.seed,g.seat,g.condition,g.limit],[j.seed,j.seat,j.condition,j.limit])
  assert.ok([-1,0,1].includes(g.result)&&g.ticks>0&&g.ticks<=g.limit&&g.ticks===s.frames)
  assert.ok(s.active<=s.frames&&s.decisions<=s.active&&s.changed<=s.decisions)
  assert.equal(s.chosen[1]+s.chosen[2],s.changed)
  assert.equal(s.chosen[0]+s.changed,s.decisions)
  assert.equal(!!s.first,s.decisions>0)
}
export const init=()=>({w:initial(),avg:initial(),v:Array(size).fill(0),m:Array(size).fill(0)})

// Each stochastic trajectory gets a leave-one-out baseline. Neither the
// deterministic reference nor the sibling's reward depends on its draws.
export function estimate(records){
  assert.ok(records.length>0&&records.length%3===0)
  const grad=Array(size).fill(0),f=Array(size).fill(0)
  let count=0,changed=0,informed=0,decisions=0,points=0,base=0
  for(let i=0;i<records.length;i+=3){
    const ref=records[i]
    assert.ok(!ref.changed&&!ref.g&&!ref.f)
    for(let k=1;k<=2;k++){
      const row=records[i+k],other=records[i+3-k]
      const reward=(row.result+1)/2,baseline=.5+(.25*(ref.result+other.result))
      const advantage=reward-baseline
      assert.ok([-1,0,1].includes(ref.result)&&[-1,0,1].includes(row.result))
      assert.ok(row.g.length===size&&row.f.length===size&&row.g.every(Number.isFinite)&&
        row.f.every(v=>Number.isFinite(v)&&v>=0))
      for(let j=0;j<size;j++){
        grad[j]+=advantage*row.g[j]
        f[j]+=row.f[j]
      }
      count++
      informed+= +(advantage!==0)
      decisions+=row.decisions
      changed+=row.changed
      points+=reward
      base+=(ref.result+1)/2
    }
  }
  return {grad,f,count,changed,informed,decisions,points:points/count,base:base/count}
}

// Exponential smoothing of the score function gradient, with diagonal
// scaling from the accumulated categorical Fisher information. Bound the
// average quadratic KL approximation to stabilize high-cadence updates.
export function update(c,state,step,records){
  const q=estimate(records),{grad,f,count,decisions}=q
  const m=grad.map((g,i)=>.68*state.m[i]+.32*g/count)
  const v=f.map((x,i)=>.68*state.v[i]+.32*x/count)
  const dir=m.map((g,i)=>g/(.8+v[i]))
  const scale=Math.sqrt(dir.reduce((s,d,i)=>s+d*d*f[i],0)/Math.max(1,decisions))
  const lr=.13*(1-.62*step/c.rounds)
  const factor=Math.min(28,lr/Math.max(.00001,scale))
  const w=state.w.map((x,i)=>Math.min(2,Math.max(-2,x+.98*factor*dir[i]-.015*(x-initial()[i]))))
  const avg=w.map((x,i)=>step===0?x:.65*state.avg[i]+.35*x)
  return {state:{w,avg,m,v},metrics:{...q,scale,factor}}
}

export function reduce(tasks,games){
  assert.equal(tasks.length,games.length)
  return games.map((g,i)=>{
    verify(g,tasks[i])
    const ref=games[i-i%3]
    assert.deepEqual(g.sample.first,ref.sample.first)
    const {g:grad,f,decisions,changed}=g.sample
    if(!changed)assert.deepEqual(same(g),same(ref))
    return {result:g.result,ticks:g.ticks,decisions,changed,...(grad?{g:grad,f}:{})}
  })
}

export function replay(c,fit,partial=false){
  assert.equal(digest(c),fit.hash)
  assert.ok(fit.history.length>0&&fit.history.length<=c.rounds)
  assert.equal(fit.done,fit.history.length===c.rounds)
  if(!partial)assert.equal(fit.done,true)
  assert.ok(Number.isFinite(fit.usage.ms)&&fit.usage.ms>=0)
  let state=init(),ticks=0,jobs=0
  for(const [step,{records,metrics}] of fit.history.entries()){
    const tasks=schedule(c,step,state.w)
    assert.equal(records.length,tasks.length)
    for(const r of records){
      assert.ok(Number.isSafeInteger(r.ticks)&&r.ticks>0&&r.ticks<=c.limit)
      assert.ok(r.decisions<=r.ticks&&r.changed<=r.decisions&&r.changed>=0)
      ticks+=r.ticks
      jobs++
    }
    const next=update(c,state,step,records)
    assert.deepEqual(next.metrics,metrics)
    state=next.state
  }
  assert.equal(jobs,fit.usage.jobs)
  assert.equal(ticks,fit.usage.ticks)
  assert.deepEqual(state,fit.state)
  return state
}
