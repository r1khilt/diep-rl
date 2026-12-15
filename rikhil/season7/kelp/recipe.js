import {read,save} from '../../season6/common.js'
import {check,modes} from '../polar/bench.js'
import {streams,measure} from '../polar/cost.js'
import {experiment} from '../polar/experiment.js'
import {table} from '../polar/paired.js'
import {rivals} from '../gust/recipe.js'
import {entireField} from '../sextant/panel.js'
import {transplant,roster} from '../gannet/trim.js'
import {audit} from './archive.js'

const {actors}=audit(),{Vortex,Ratio,Large,Clone}=roster('implicit')
const {Sum,Mean,SumRatio,MeanRatio,SumSafe,MeanSafe}=Object.fromEntries(
  Object.entries(actors).map(([k,spec])=>[k,transplant(spec)]))
const first={Vortex,Ratio,Large,Clone,Sum,Mean,SumRatio,MeanRatio,SumSafe,MeanSafe}
// The two thresholded policies were both competitive in the small screen.
// Keep them through replication without changing their margins.
const second={Vortex,Ratio,SumRatio,MeanRatio,SumSafe,MeanSafe}
const targets=['Twin','PentaShot','Triplet','TripleTwin','MachineGun','Auto5','FlankGuard','Sprayer']
const transfer=['Hunter','Predator','AutoGunner','Ranger','Destroyer','Hybrid','Streamliner','GunnerTrapper']
const varied=['open','half','sampled','burst','uneven','physics']
const all=Object.keys(modes)
const make=(seed,n,bench,players,conditions)=>({seed,n,bench,players,conditions,limit:1500})
export const panels={
  first:make(1789200000,2,rivals(targets,1789400000),first,varied),
  replicate:make(1789210000,6,rivals(targets,1789410000,4),second,all),
  transfer:make(1789220000,6,rivals(transfer,1789420000,4),second,all),
  broad:make(1789230000,8,entireField,second,all),
  compare:make(1789240000,6,rivals(targets,1789430000,3),first,varied)
}
export function timing(){
  const bench=Object.fromEntries(targets.slice(0,4).map(k=>[k,entireField[k]]))
  const traces=streams(Object.keys(bench),1789250000,bench,Vortex,['center','half','near','burst'])
  const q=measure(traces,first,7)
  save('season7/kelp/cost.json',q)
  for(const [k,stats] of Object.entries(q.results))console.log(k,stats.medianCPU,stats.p95)
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='cost')timing()
  else if(op==='report')for(const k of keys){
    const c=panels[k],g=check(c,read('season7/kelp/'+k+'.json'))
    for(const [id,r] of Object.entries(g)){
      const {after:a,delta:d,grid}=table(r,g.Vortex,c.seed,false)
      console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(v=>(100*v).toFixed(3)),JSON.stringify(grid))
    }
  }else await experiment('kelp',panels)
}
