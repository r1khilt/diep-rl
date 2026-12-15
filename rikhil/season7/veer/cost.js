// Replay only full-rate mirrors, the feeds on which Veer is active.
import {save} from '../../season6/common.js'
import {measure,streams} from '../polar/cost.js'
import {Gyre} from '../gyre/cross.js'
import {conditions} from '../gyre/recipe.js'
import {confirmation,hold} from './panel.js'

export function timing(stage){
  const {Variable,Gyre:base,Fixed,Blind,Instant,Memory}=confirmation(stage).players
  const names=['Haven2','Tough','Quick','Mobile']
  const frames=streams(names,stage==='pilot'?2029100000:2029200000,hold,Gyre,conditions.regular)
  return measure(frames,{Variable,Gyre:base,Fixed,Blind,Instant,Memory},6)
}
if(import.meta.main){
  const stage=process.argv[2]??'pilot'
  const cost=timing(stage)
  save('season7/veer/'+stage+'-cost.json',cost)
  console.log(cost.frames,Object.entries(cost.results).map(([k,v])=>[k,v.medianCPU,v.p95]))
}
