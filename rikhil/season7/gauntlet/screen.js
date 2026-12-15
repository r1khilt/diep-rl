// Development only. Map and controller selection may inspect these games.
// The independent scorecard starts in the next seed block.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {pool} from '../lee/panel.js'
import {compact} from './run.js'
const model=k=>read('models/'+k+'.json')
const kit=k=>read('season7/'+k+'.json')
const opponents={Breakwater:kit('breakwater/safe-still'),Safe:kit('breakwater/safe'),
  Flow:kit('undertow/flow'),Current:kit('current/local'),Shift:kit('undertow/shift'),
  Quay:kit('quay/balanced'),Stream:kit('flank/wild'),Gale:kit('wild/gale'),
  Orbit:model('orbit'),Maple:model('maple'),Snow:model('snow'),Sail:kit('typhoon/sail')}
const scenarios=[['standard','clean'],['arena','clean'],['danny','clean'],['open','clean'],
  ['standard','fixed'],['danny','fixed'],['arena','combined'],['danny','combined']]
const jobs=scenarios.flatMap(([map,mode],i)=>Object.entries(opponents).flatMap(([enemy,rival])=>
  Array.from({length:6},(_,j)=>({seed:1900000000+100*i+(j>>1),seat:j%2,map,mode,rival,enemy,limit:1200}))))
function summarize(results){
  const outcomes=compact(jobs,results)
  const points=Object.fromEntries(Object.keys(opponents).map(name=>[name,
    scenarios.map(([map,mode])=>results.filter(r=>r.enemy===name&&r.map===map&&r.mode===mode)
      .reduce((s,r)=>s+(1-r.result)/2,0))]))
  return {scenarios,opponents:Object.keys(opponents),points,outcomes}
}
const scratch='runs/s7/gauntlet-screen.json',archive='season7/gauntlet/screen.json'
if(process.argv[2]==='publish'){
  save(archive,summarize(read(scratch).results))
}else await pool(async(play,usage)=>{
  const {Tidal:results}=await play({Tidal:model('tidal')},jobs)
  save(scratch,{usage,scenarios,results})
  const summary=summarize(results)
  console.table(summary.points)
  assert.deepEqual(summary,read(archive))
})
