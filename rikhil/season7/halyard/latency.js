import {read,save} from '../../season6/common.js'
import {measure} from '../sextant/latency.js'
import {compile} from '../sextant/network.js'
import {readings,compileHalyard} from './network.js'
import {path} from './freeze.js'

export function latency(){
  const actors={gru:read('season7/sextant/scale.json').actors.full}
  for(const id of readings)actors[id]=read(path(id)).actor
  return measure(actors,read('season7/sextant/scale-dev.json'),7,
    actor=>actor.mode==='halyard'?compileHalyard(actor):compile(actor))
}
if(import.meta.main){
  const times=latency()
  save(path('latency'),times)
  for(const [id,r] of Object.entries(times.records))
    console.log(id,r.medianCPU.toFixed(2),r.medianWall.toFixed(2),r.p95.toFixed(2))
}
