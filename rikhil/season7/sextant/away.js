import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {run,analyze} from '../polar/away.js'
import {digest} from '../matched.js'
import {Equinox,roster} from '../equinox/recipe.js'
import {opponents,classes} from './recipe.js'
import {panels} from './panel.js'
export function comparison(fit){
  const {Sextant}=panels(fit).fresh.players
  const originals=Object.fromEntries(classes.map(k=>[k,roster[k]]))
  return {players:{Equinox,Sextant},bench:{...originals,...opponents(1,false,32),Outlier:read('season7/outlier/local.json')},
    n:40,seed:1513300000,limit:2250}
}
export function additional(fit){
  const {Recurrent}=panels(fit).fresh.players
  return {...comparison(fit),players:{Recurrent}}
}
// Bind the GRU comparison to both original controls without resimulating
// those controls. analyze() checks every seat and starting hash across arms.
export function combine(fit,original,extra){
  const c=comparison(fit),more=additional(fit)
  const first=analyze(original,c)
  assert.equal(extra.hash,digest(more))
  assert.deepEqual(Object.keys(extra.records),['Recurrent'])
  const arm=extra.records.Recurrent
  const sum=rows=>rows.reduce((s,q)=>s+q[1],0)
  assert.equal(extra.usage.jobs,arm.length)
  assert.equal(extra.usage.ticks,sum(arm))
  function versus(name){
    const controls=original.records[name]
    const spec={...c,players:{[name]:c.players[name],...more.players}}
    const usage={jobs:controls.length+arm.length,ticks:sum(controls)+sum(arm)}
    return analyze({hash:digest(spec),records:{[name]:controls,...extra.records},usage},spec)
  }
  return {first,second:versus('Equinox'),gap:versus('Sextant')}
}
if(import.meta.main){
  const fit=read('runs/s7/sextant-pilot-frozen.json')
  const config=comparison(fit),cmd=process.argv[2]
  const result=cmd==='run'?await run(config,'sextant-away'):read('runs/s7/sextant-away.json')
  const extra=cmd==='gru'?await run(additional(fit),'sextant-away-gru'):null
  const reports=extra?combine(fit,result,extra).second:analyze(result,config)
  for(const mode of ['native','settled']){
    const r=reports[mode]
    console.log(mode,r.classes)
    for(const [k,v] of Object.entries(r.byClass))console.log(k,v.delta.mean)
  }
  save('runs/s7/sextant-away'+(extra?'-gru':'')+'-report.json',reports)
}
