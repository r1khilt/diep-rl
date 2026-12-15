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
// Report both camera protocols on the very same starts. One "start"
// contributes two seats to a camera, never four independent trials.
export function comparison(packet){
  const result=analyze(packet,away)
  const cameras={}
  for(const key of ['native','settled']){
    const {classes,opponents}=result[key]
    cameras[key]={classes,opponents}
  }
  const changes={}
  for(const name of Object.keys(away.players)){
    const entries=packet.records[name]
    const changed=entries.filter((row,i)=>i%4<2&&row[0]!==entries[i+2][0]).length
    changes[name]={terminal:result[name],outcome:changed}
  }
  return {hash:packet.hash,usage:packet.usage,starts:away.n*Object.keys(away.bench).length,
    classes:Object.keys(result.native.byClass).length,opponents:Object.keys(away.bench).length,cameras,changes}
}
if(import.meta.main){
  const action=process.argv[2]??'report'
  assert.ok(['run','smoke','report','publish'].includes(action))
  if(action==='publish'){
    const report=comparison(read('season7/windrose/away.json'))
    save('dashboard/s7-windrose-away.json',report)
    console.log(report.changes)
  }else{
    const spec=action==='smoke'?smoke:away
    const name=spec===smoke?'windrose-away-smoke':'windrose-away'
    const packet=action==='report'?read('runs/s7/'+name+'.json'):await run(spec,name)
    const result=analyze(packet,spec)
    for(const camera of ['native','settled'])console.log(camera,result[camera].classes)
    save('runs/s7/'+name+'-report.json',result)
    if(spec===away)save('season7/windrose/away.json',packet)
  }
}
