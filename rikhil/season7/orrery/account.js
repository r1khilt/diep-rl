// Preserve per-experiment physical simulation counts. Early detector variants
// reused the same search jobs. Their totals include only their own validation.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
const group=rows=>rows.reduce((s,r)=>({jobs:s.jobs+(r.games??1),ticks:s.ticks+r.ticks}),{jobs:0,ticks:0})
const archived=(d,name)=>read('season7/'+d+'/'+name+'.json')
const scratch=name=>read('runs/s7/'+name+'.json')
export function verify(cost){
  const turn=archived('turnstile','check')
  const report=archived('turnstile','training').report
  const rules={
    'turnstile-search':group(Object.values(report).flat().flatMap(r=>r.stage)),
    'turnstile-verify':group(Object.values(turn.stats).flatMap(r=>[r.Keep,r.Turnstile])),
    'turnstile-control':group(Object.values(turn.controlsSummary)),
    'bramble-audit':group([archived('bramble','audit')])
  }
  const bramble=archived('bramble','pilot')
  const {games,ticks}=bramble.usage
  rules['bramble-fit']={jobs:games,ticks}
  for(const k of ['exploratory','strict']){
    const result=archived('bramble',k)
    rules['bramble-'+k]=group(result.matched.flatMap(row=>row.slice(2,4).map(ticks=>({ticks}))))
  }
  for(const [k,v] of Object.entries(rules))assert.deepEqual(v,cost[k])
  for(const [family,jobs,ticks] of [['bramble',9858,1757689],['turnstile',3008,2687851]]){
    const rows=Object.entries(cost).filter(([k])=>k.startsWith(family+'-')).map(([,r])=>({games:r.jobs,ticks:r.ticks}))
    assert.deepEqual(group(rows),{jobs,ticks})
  }
  return cost
}
if(import.meta.main){
  const turn=archived('turnstile','check')
  const results=Object.values(archived('turnstile','training').report).flat().flatMap(r=>r.stage)
  const cost={
    'turnstile-screen':group(Object.values(scratch('turnstile-screen')).flatMap(q=>Object.values(q).flat())),
    'turnstile-search':group(results),
    'turnstile-verify':group(Object.values(turn.stats).flatMap(r=>[r.Keep,r.Turnstile])),
    'turnstile-control':group(Object.values(turn.controlsSummary)),
    'bramble-screen':group(scratch('bramble-base')),
    'bramble-fit':group([archived('bramble','pilot').usage]),
    'bramble-audit':group([archived('bramble','audit')]),
    'bramble-first-audit':group([scratch('bramble-audit-0')]),
    'bramble-second-audit':group([scratch('bramble-audit-strict-0')])
  }
  for(const k of ['exploratory','strict']){
    const result=archived('bramble',k)
    cost['bramble-'+k]=group(result.matched.flatMap(r=>[{ticks:r[2]},{ticks:r[3]}]))
  }
  console.log(cost)
  save('season7/orrery/work.json',verify(cost))
}
