import {save} from '../../season6/common.js'
import {streams,measure} from '../polar/cost.js'
import {entireField} from '../sextant/panel.js'
import {arms,Haven,Haven2} from './recipe.js'
const {Windrose,Align,Compass,Rudder,Sirocco,Navigation}=arms
export function timed(){
  const names=['Triplet','Twin','Tank','Auto5','PentaShot','SpreadShot','Factory','Rocketeer']
  const rows=streams(names,1791100000,entireField,Windrose)
  return measure(rows,{Windrose,Align,Compass,Rudder,Navigation,Sirocco,Haven,Haven2},7)
}
if(import.meta.main){
  const data=timed()
  save('season7/sirocco/cost.json',data)
  for(const [id,r] of Object.entries(data.results))console.log(id,data.frames,r.medianCPU,r.medianWall,r.p95,r.p99)
}
