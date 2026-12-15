import {save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {streams,measure} from '../polar/cost.js'
import {makeTiller} from './index.js'
import {load,competitors} from './archive.js'
import {pilot,training,unseen} from './recipe.js'
export function timed(arms){
  const bench={...training,...unseen}
  const frames=streams(Object.keys(bench),1619700000,bench,pilot)
  return measure(frames,{Pilot:null,...arms},9,(cfg,side)=>{
    const base=createAgent(pilot,side)
    return cfg?makeTiller(cfg,side,base):base
  })
}
if(import.meta.main){
  const result=timed(competitors(load('scale')))
  save('season7/tiller/cost.json',result)
  for(const [id,r] of Object.entries(result.results))console.log(id,result.frames,r.medianCPU,r.medianWall,r.p95,r.p99)
}
