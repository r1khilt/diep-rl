import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {compile} from './network.js'
import {digest} from './config.js'

export const reward=b=>b.balance/70+.75*b.result
export function diagnostic(c,fit,part,iterations=4000){
  assert.ok(part.done&&part.hash===digest(c)&&part.offset===0&&part.n===fit.usage.starts)
  const gate=compile(fit.Cascade.model),plain=compile(fit.Reward.model)
  const stats={active:0,starts:0,labels:0,disagreements:0}
  const blocks=Array.from({length:16},()=>[])
  const rows=[]
  for(let j=0;j<part.n;j++){
    if(Math.floor(j/16)%4!==3)continue
    const block={n:0,count:0,sse:0,sseZero:0,Orbitals:0,NoAction:0,Reward:0,Cascade:0}
    stats.starts++
    for(let seat=0;seat<2;seat++){
      const g=part.groups[2*j+seat]
      assert.deepEqual([g.seed,g.seat],[c.seed+j,seat])
      if(!g.first)continue
      block.n++
      const {id,mean}=gate(g.first.x),other=plain(g.first.x).id
      const [ref,...alts]=g.branches
      const values=g.branches.map(b=>reward(b)-reward(ref))
      block.Orbitals+=values[1]
      block.NoAction+=values[2]
      block.Reward+=values[other]
      block.Cascade+=values[id]
      for(const [i,a] of alts.entries()){
        if(ref.reaction===null||a.reaction===null)continue
        const y=a.reaction-ref.reaction
        block.sse+=(24*mean[2+i]-y)**2
        block.sseZero+=y*y
        block.count++
      }
      stats.disagreements+= +(other!==id)
    }
    stats.active+=block.n
    stats.labels+=block.count
    blocks[j%16].push(block)
    rows.push(block)
  }
  assert.equal(rows.length,part.n/4)
  function calculate(sample){
    const np=sample.reduce((s,b)=>s+b.n,0),nr=sample.reduce((s,b)=>s+b.count,0)
    assert.ok(np>0&&nr>0)
    const sum=k=>sample.reduce((s,b)=>s+b[k],0)
    const result={}
    for(const k of ['Orbitals','NoAction','Reward','Cascade'])result[k]=sum(k)/np
    result.vsReward=result.Cascade-result.Reward
    result.vsOrbitals=result.Cascade-result.Orbitals
    result.reactionRMSE=Math.sqrt(sum('sse')/nr)
    result.reactionReduction=Math.sqrt(sum('sseZero')/nr)-result.reactionRMSE
    return result
  }
  const point=calculate(rows)
  const close=(a,b)=>assert.ok(Math.abs(a-b)<.0001)
  close(point.Cascade,fit.Cascade.metrics.observedGain)
  close(point.Reward,fit.Reward.metrics.observedGain)
  close(point.reactionRMSE,fit.Cascade.metrics.reactionRMSE)
  const random=rng(1377950000)
  const draws=Array.from({length:iterations},()=>calculate(blocks.flatMap(group=>
    group.map(()=>group[Math.floor(random()*group.length)]))))
  const metrics=Object.fromEntries(Object.entries(point).map(([k,mean])=>{
    const v=draws.map(q=>q[k]).sort((a,b)=>a-b)
    return [k,{mean,lo:v[Math.floor(iterations*.025)],hi:v[Math.ceil(iterations*.975)-1]}]
  }))
  return {...stats,metrics}
}
