import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {streams,measure} from '../polar/cost.js'
import {Strand} from '../strand/study.js'
import {lineup,focus} from './recipe.js'
import {quick} from './quick.js'

export function verify(tape,players){
  const results={}
  for(const [id,p] of Object.entries(players)){
    const use={frames:0,encoded:0,requests:0,steps:0,skipped:0,maximum:0}
    for(const {side,frames} of tape){
      const base=createAgent(p,side),next=quick(p,side,createAgent)
      for(const f of frames){
        const q=next(f)
        assert.deepEqual(q,base(f))
        assert.deepEqual(next(f),q)
        use.frames++
      }
      const stats=next.forecasts()
      assert.equal(stats.groups,2)
      assert.ok(stats.encoded<=frames.length&&stats.maximum<=32)
      for(const k of ['encoded','requests','steps','skipped'])use[k]+=stats[k]
      use.maximum=Math.max(use.maximum,stats.maximum)
    }
    results[id]=use
  }
  return results
}

if(import.meta.main){
  const {Zenith,ZenithFive,ZenithMonte}=lineup
  const players={Zenith,ZenithFive,ZenithMonte}
  const modes=['center','clean','near','lag7','lag8','jitter','burst']
  const tape=streams(Object.keys(focus),2008191000,focus,Strand,modes)
  const counts=verify(tape,players)
  console.log('exact parity',counts)
  const pairs=Object.fromEntries(Object.entries(players).flatMap(([k,w])=>[
    [k,{w,fast:false}],[k+'Quick',{w,fast:true}]
  ]))
  const create=({w,fast},side)=>fast?quick(w,side,createAgent):createAgent(w,side)
  const cost=measure(tape,pairs,6,create)
  save('season7/zenith/benchmark.json',{counts,cost})
  for(const [id,item] of Object.entries(cost.results))console.log(id,item.medianCPU,item.p95,item.p99)
}
