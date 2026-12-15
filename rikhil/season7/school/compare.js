// Use the actual interleaved seeds for each opponent and camera.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {modes} from './run.js'
import {design} from './evaluate.js'
import {summarize,unpack} from './report.js'

export function compare(stage){
  const ids={fresh:['Kitehawk','School','Osprey'],altered:['Kitehawk','School'],ablate:['Coast','School']}[stage]
  assert.ok(Array.isArray(ids))
  const {roster}=design(stage)
  const q=unpack(stage,read('season7/school/evidence.json')[stage])
  assert.deepEqual(summarize(stage,q),read('season7/school/report.json')[stage])
  const players=Object.fromEntries(ids.map((k,i)=>[k,q.arms[i]]))
  const blocks=Object.groupBy(q.rows,([{mode,enemy}])=>mode+'/'+enemy)
  const rows=Object.values(blocks).flat(),n=rows.length/(2*Object.keys(blocks).length)
  const games={}
  for(const [i,k] of ids.entries())games[k]=rows.map(([{mode,enemy,seed,seat},results])=>({
    enemy,condition:mode,seed,seat,tank:roster[enemy].build.tank,result:results[i][0],ticks:results[i][1]
  }))
  const spec={seed:rows[0][0].seed,n,players,bench:roster,conditions:modes,limit:1500}
  return {spec,games,step:8*modes.length}
}
