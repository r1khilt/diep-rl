// Platform repeats use the same policy bytes and schedule. Preserve all
// discrepancies, including changes in health with identical outcomes.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {check,match} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {panels} from './recipe.js'

export function replicas(){
  const spec=panels.joint
  const packets={Mac:read('season7/vega/joint.json'),Linux:read('season7/vega/joint-linux.json')}
  const players={},games={}
  for(const [platform,q] of Object.entries(packets)){
    const g=check(spec,q)
    for(const [id,p] of Object.entries(spec.players)){
      players[id+platform]={platform,policy:p}
      games[id+platform]=g[id]
    }
  }
  return {spec:{...spec,players},games,packets}
}
export function audit(replay=false){
  const {spec,games,packets}=replicas()
  const methods={},contrasts={},layouts=new Set()
  let replays=0,changed=0,exact=0
  for(const id of Object.keys(panels.joint.players)){
    const mac=games[id+'Mac'],linux=games[id+'Linux']
    const q=table(linux,mac,spec.seed,false)
    const {after,base,tickChanges}=q
    let identical=0
    for(const [i,a] of mac.entries()){
      const x=packets.Mac.records[id][i],y=packets.Linux.records[id][i]
      if(x.every((v,j)=>v===y[j]))identical++
      if(a.result===linux[i].result)continue
      layouts.add(a.seed)
      if(replay){
        const actual=match(panels.joint,a,id)
        const expected=replay==='Linux'?y:x
        assert.deepEqual(actual,expected,id+' '+a.seed+' seat '+a.seat)
        replays++
      }
    }
    methods[id]={mac:base.mean,linux:after.mean,outcomes:q.changed,tickChanges,identical}
    exact+=identical
    changed+=q.changed
  }
  for(const key of ['Mac','Linux']){
    const t=table(games['Vega'+key],games['Shield'+key],spec.seed,false)
    const {mean,lo,hi}=t.delta
    contrasts[key]={mean,lo,hi}
  }
  return {methods,contrasts,changed,exact,layouts:layouts.size,replays}
}
if(import.meta.main){
  const [op='audit']=process.argv.slice(2)
  assert.ok(['audit','Mac','Linux'].includes(op))
  console.log(audit(op==='audit'?false:op))
}
