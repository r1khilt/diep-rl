// Local cross-engine comparison. Keep identical layouts under both cameras.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {analyze,run} from '../polar/away.js'
import {rivals} from '../orrery/recipe.js'
import {corrected,panels} from './recipe.js'
export const away={
  seed:1711000000,n:32,limit:2250,players:panels.short.players,
  bench:{...rivals(corrected,1718200000,2),...panels.mirror.bench}
}
export const smoke={...away,n:1,limit:250,seed:1711100000}
if(import.meta.main){
  const action=process.argv[2]??'report'
  assert.ok(['run','smoke','report'].includes(action))
  const spec=action==='smoke'?smoke:away
  const name=spec===smoke?'windrose-away-smoke':'windrose-away'
  const packet=action==='report'?read('runs/s7/'+name+'.json'):await run(spec,name)
  const result=analyze(packet,spec)
  for(const camera of ['native','settled'])console.log(camera,result[camera].classes)
  save('runs/s7/'+name+'-report.json',result)
  if(spec===away)save('season7/windrose/away.json',packet)
}
