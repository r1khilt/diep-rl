import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'

const load=stem=>read('runs/s7/wild7-'+stem+'.json')
const merge=load('pilot'),replay=load('replayed'),ablate=load('ablate'),verify=load('verify')
assert.deepEqual(merge.best,read('season7/wild/gale.json'))
assert.equal(replay.reports.Kestrel.different.length,0)
function paired(records){
  const first=Object.values(records)[0]
  const starts=first.filter((_,i)=>i%2===0).map(r=>[r.seed,r.condition,r.enemy])
  const outcomes={}
  for(const [id,rows] of Object.entries(records)){
    assert.equal(rows.length,starts.length*2)
    outcomes[id]=rows.map((r,i)=>{
      assert.deepEqual([r.seed,r.condition,r.enemy],starts[i>>1])
      assert.equal(r.seat,i%2)
      return r.result
    })
  }
  return {starts,outcomes}
}
const audit={
  local:merge.sources.map(o=>({shard:o.id,games:o.usage.jobs,ticks:o.usage.ticks})),
  merge:paired(Object.fromEntries(Object.entries(merge.results).map(([id,q])=>[id,q.records]))),
  replay:{losses:replay.reports.Kestrel.selected.games,changed:replay.reports.Kestrel.different.length,
    matchedStarts:replay.bank.length},
  ablate:paired(ablate.records),verify:paired({Gale:verify.records})
}
for(const stem of ['guard-final','guard-jitter']){
  const q=load(stem)
  assert.deepEqual(q.policies.Sweep,read('season7/wild/guard/sweep.json'))
  assert.deepEqual(interval(q.records.Sweep,q.records.Kestrel,4000,q.seed),q.reports.Sweep.delta)
  audit[stem]=paired(q.records)
}
save('season7/wild/outcomes.json',audit)
