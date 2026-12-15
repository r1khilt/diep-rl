import {save} from '../../season6/common.js'
import {streams,measure} from '../polar/cost.js'
import {setup,actor} from './study.js'

export function cost(stage='skiff',rounds=5){
  const c=setup(stage,'dev'),ids=['Pilot','Press','DoubleQ','Greedy']
  const players=Object.fromEntries(ids.map(k=>[k,actor(c,k)]))
  const rows=streams(Object.keys(c.bench),1989100000,c.bench,c.pilot)
  return {stage,...measure(rows,players,rounds)}
}
if(import.meta.main){
  const stage=process.argv[2]??'skiff'
  const p=cost(stage)
  save('season7/skiff/'+stage+'-cost.json',p)
  console.log(stage,p.frames,Object.entries(p.results).map(([id,v])=>[id,v.medianCPU,v.p95]))
}
