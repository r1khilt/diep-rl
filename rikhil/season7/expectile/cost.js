import {save} from '../../season6/common.js'
import {streams,measure} from '../polar/cost.js'
import {setup,actor} from './study.js'
import assert from 'node:assert/strict'

const seeds={train:1727910000,trim:1788450000,knot:1979100000}
export function cost(stage,rounds=5){
  assert.ok(Object.hasOwn(seeds,stage))
  const c=setup(stage,'first'),ids=['Pilot','DoubleQ','Clone','IQL','Ratio']
  const weights=Object.fromEntries(ids.map(id=>[id,actor(c,id)]))
  const data=streams(Object.keys(c.bench).slice(0,4),seeds[stage],c.bench,c.pilot)
  return {stage,...measure(data,weights,rounds)}
}
if(import.meta.main)for(const stage of process.argv.slice(2)){
  const v=cost(stage)
  save('season7/expectile/'+stage+'-cost.json',v)
  console.log(stage,v.frames,Object.entries(v.results).map(([k,q])=>[k,q.medianCPU,q.p95]))
}
