import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {train} from './fit.js'
import {panels,ids,compare,duplicates,reconstruct} from './confirm.js'
import {pairs} from './pool.js'
export const get=id=>read('season7/pincer/'+id+'.json')
export function reproduce(input){
  const {player,...result}=train(get(input))
  const names=input==='train'?['local','tune']:['armed','arm-fit']
  assert.deepEqual(JSON.parse(JSON.stringify(player)),get(names[0]))
  assert.deepEqual(JSON.parse(JSON.stringify(result)),get(names[1]))
}
export function verify(input){
  const {usage,results,same}=input
  assert.deepEqual(input.panels,panels)
  let games=0,ticks=0
  for(const [mode,{seed,n,limit,roster}] of Object.entries(panels)){
    assert.deepEqual(Object.keys(results[mode]),roster)
    for(const enemy of roster){
      const schedule=pairs(seed,n,enemy,mode,limit),full={}
      const entry=results[mode][enemy]
      for(const id of ids){
        full[id]=reconstruct(entry.totals[id].records,schedule)
        games+=full[id].length
        ticks+=full[id].reduce((s,r)=>s+r.ticks,0)
      }
      assert.deepEqual(compare(full),entry)
    }
  }
  assert.equal(usage.jobs,games)
  assert.equal(usage.ticks,ticks)
  assert.deepEqual(duplicates(results.standard),same)
}
if(import.meta.main){
  reproduce('train')
  reproduce('arm')
  verify(get('confirm'))
  console.log('Both fits, all results, confidence intervals and repeated matchups verified.')
}
