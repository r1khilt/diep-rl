// Development only. Map and controller selection may inspect these games.
// The independent scorecard starts in the next seed block.
import {read,save} from '../../season6/common.js'
import {pool} from '../lee/panel.js'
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
await pool(async(play,usage)=>{
  const result=await play({Tidal:model('tidal')},jobs)
  for(const name of Object.keys(opponents)){
    const table=scenarios.map(([map,mode])=>result.Tidal.filter(r=>r.enemy===name&&r.map===map&&r.mode===mode).reduce((s,r)=>s+(1-r.result)/2,0))
    console.log(name,...table)
  }
  save('runs/s7/gauntlet-screen.json',{usage,scenarios,results:result.Tidal})
})
