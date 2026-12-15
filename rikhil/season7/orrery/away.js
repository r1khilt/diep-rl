// Only the local, second engine uses these conditions. Compare cameras
// separately, with one shared start hash per layout across seats and pilots.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {analyze,run} from '../polar/away.js'
import {Reference,rivals,traps} from './recipe.js'
import {Orrery} from './repair.js'

export const away={
  seed:1572100000,n:40,limit:2250,players:{Reference,Orrery},
  bench:{Equinox:read('models/equinox.json'),Solstice:read('models/solstice.json'),
    Aurora:read('models/aurora.json'),...rivals([...traps,'Rocketeer','Hybrid','Sprayer'],1578500000,2,true)}
}
if(import.meta.main){
  const cmd=process.argv[2]??'report'
  assert.ok(['run','report','smoke'].includes(cmd))
  const spec=cmd==='smoke'?{...away,n:1,limit:220,seed:1572190000}:away
  const name='orrery-away'+(cmd==='smoke'?'-smoke':'')
  const packet=cmd==='report'?read('runs/s7/'+name+'.json'):await run(spec,name)
  const result=analyze(packet,spec)
  for(const k of ['native','settled'])console.log(k,result[k].classes)
  save('runs/s7/'+name+'-report.json',result)
  if(cmd!=='smoke')save('season7/orrery/away.json',packet)
}
