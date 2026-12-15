import {save} from '../../season6/common.js'
import {streams,measure} from '../polar/cost.js'
import {panels,Renewal,corrected} from './recipe.js'
export function timed(){
  const {bench,players}=panels.short
  const frames=streams([...corrected,'SpreadShot','Factory','Auto5','Rocketeer'],1711300000,bench,players.Orrery)
  return measure(frames,{...players,Renewal},9)
}
if(import.meta.main){
  const data=timed()
  save('season7/windrose/cost.json',data)
  for(const [id,r] of Object.entries(data.results))console.log(id,data.frames,r.medianCPU,r.medianWall,r.p95,r.p99)
}
