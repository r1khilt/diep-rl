// Restrict timing comparisons to the exact same starts in both panels.
// Only the cadence profile changes. Preserve both seats in every draw.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
import {sets,schedule} from './confirm.js'
export function sensitivity({results}){
  const {primary,cadence}=results
  const matching=schedule(sets.cadence)
  const rows=(data,id)=>{
    const jobs=schedule(data)
    assert.equal(data.records[id].length,jobs.length)
    return data.records[id].map(([result,ticks,timeout],i)=>({...jobs[i],result,ticks,timeout:!!timeout}))
  }
  const clean={},slow={},bySeat={},timing={}
  for(const id of ['control','learned']){
    const all=rows(primary,id)
    bySeat[id]=[0,1].map(seat=>summarize(all.filter(g=>g.seat===seat)))
    clean[id]=all.slice(0,matching.length)
    slow[id]=rows(cadence,id)
    assert.equal(clean[id].length,matching.length)
    assert.equal(slow[id].length,matching.length)
    timing[id]={clean:summarize(clean[id]),slow:summarize(slow[id]),slowMinusClean:interval(slow[id],clean[id])}
  }
  return {bySeat,timing,cleanGain:interval(clean.learned,clean.control),slowGain:interval(slow.learned,slow.control)}
}
if(import.meta.main)console.log(JSON.stringify(sensitivity(read('season7/fanselect/confirm.json'))))
