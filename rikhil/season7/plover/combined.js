// One controller, no delivery or opposing class labels. Test both changes
// jointly and separately before treating the combination as an upgrade.
import {read,save} from '../../season6/common.js'
import {delayedPilot} from '../tern/index.js'
import {modes,check} from '../polar/bench.js'
import {experiment} from '../polar/experiment.js'
import {table} from '../polar/paired.js'
import {streams,measure} from '../polar/cost.js'
import {rivals} from '../gust/recipe.js'
import {entireField} from '../sextant/panel.js'
import {trainingLines} from '../sundial/pressure.js'
import {School} from '../school/independent.js'
import {Haven2} from '../sirocco/recipe.js'
import {Rapid5} from '../sundial/speed.js'
import {Vortex,Halo,Plover} from './recipe.js'
import {cirrus} from './playable.js'

export const Early=delayedPilot(Vortex,'Early')
export const Cirrus=cirrus(Vortex)
export const High=delayedPilot(Halo,'Tern')
export const Narrow=delayedPilot(Plover,'Early')
export const players={Vortex,Halo,Early,Cirrus,Narrow}
const labels=['Predator','Hunter','PentaShot','Triplet','Twin','MachineGun']
const feed=['near','sampled','lag1','lag3','lag5','lag7','lag9','thin']
const all=Object.keys(modes)
const odd=['lag1','lag3','lag5','lag7','lag9','thin','mid','nearOdd','displaced','longView']
const main={...entireField,SpreadShot:Haven2,Factory:School}
const make=(seed,n,bench,players,conditions)=>({seed,n,limit:1500,players,bench,conditions})
const short={Vortex,Cirrus,Narrow}
const early={Vortex,High,Cirrus,Narrow}
const problems=['Predator','Hunter','MachineGun','Twin','PentaShot','Triplet','GunnerTrapper','Ranger',
  'AutoGunner','Auto5','Fighter','Rocketeer','Hybrid','Destroyer','Overlord','Booster']
export const panels={
  join:make(1789500000,3,rivals(labels,1789800000,2),players,feed),
  shiftjoin:make(1789510000,5,rivals(labels,1789810000,4),early,odd),
  mixed:make(1789520000,6,rivals(problems,1789820000,3),players,all),
  diverse:make(1789530000,8,main,{Haven2,Rapid5,...short},all),
  watch:make(1789540000,4,main,players,odd),
  linecheck:make(1789550000,4,trainingLines(),players,odd),
  core:make(1789560000,8,trainingLines(),{Haven2,Rapid5,...short},all),
  oddcase:make(1789570000,5,rivals(problems,1789830000,3),early,odd),
  slow:make(1789580000,8,{Vortex,School,Haven2,Rapid5},players,feed),
  guardjoin:make(1789590000,3,rivals(labels,1789840000,2),short,
    ['burst','nearEven','lag4','lag8','half','loss','clean','physics','jitter','uneven'])
}
export function report(k){
  const c=panels[k],g=check(c,read('season7/plover/'+k+'.json'))
  for(const [id,r] of Object.entries(g)){
    const {after:a,delta:d,grid}=table(r,g.Vortex,c.seed,false)
    console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(v=>(100*v).toFixed(3)),JSON.stringify(grid))
  }
}
if(import.meta.main){
  if(process.argv[2]==='cost'){
    const frames=streams(labels,1789490000,entireField,Vortex,['half','lag1','lag7','burst'])
    const q=measure(frames,players,7)
    save('season7/plover/cost.json',q)
    console.log(q.frames,q.results.Cirrus)
  }else if(process.argv[2]==='report')process.argv.slice(3).forEach(report)
  else await experiment('plover',panels)
}
