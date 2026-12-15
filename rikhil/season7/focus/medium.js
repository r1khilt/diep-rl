// Reconstruct the full-rate comparison from the pinned inputs and compact
// outcome/tick pairs. The same layouts recur across opponents within a mode.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {spec,study,Intercept,Orbitals,NoAction} from './recipe.js'
import {checked,design,digest,schedule,difference} from '../matched.js'
import {interval} from '../stats.js'
const Medium={...Intercept,intercept:{...Intercept.intercept,net:read('season7/posterior/medium.json')}}
export const players={Intercept,Medium,Orbitals,NoAction}
export function audit(r){
  const starts=schedule(design(spec))
  assert.equal(r.hash,digest({...spec,players}))
  assert.deepEqual(Object.keys(r.records),Object.keys(players))
  let ticks=0
  const rows={}
  for(const id of Object.keys(players)){
    assert.equal(r.records[id].length,starts.length)
    rows[id]=starts.map((q,i)=>{
      const [result,t]=r.records[id][i]
      assert.ok([-1,0,1].includes(result)&&Number.isSafeInteger(t)&&t>0&&t<=spec.limit)
      ticks+=t
      return {...q,result}
    })
  }
  assert.equal(r.usage.jobs,starts.length*Object.keys(players).length)
  assert.equal(r.usage.ticks,ticks)
  return Object.fromEntries(Object.entries(rows).map(([id,gs])=>{
    const counts=[1,-1,0].map(result=>gs.filter(g=>g.result===result).length)
    return [id,{counts,score:interval(gs),gain:difference(rows.Orbitals,gs).points}]
  }))
}
if(import.meta.main){
  const c=study(read('runs/s7/intercept-medium-fit.json'))
  assert.deepEqual(c.players,players)
  const q=read('runs/s7/focus-medium.json')
  const games=checked(q,c,{...spec,players})
  const records=Object.fromEntries(Object.entries(games).map(([k,v])=>[k,v.map(g=>[g.result,g.ticks])]))
  const packet={hash:digest({...spec,players}),usage:q.usage,records}
  console.log(audit(packet))
  save('season7/focus/medium.json',packet)
}
