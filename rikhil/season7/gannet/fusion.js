// Evaluate the two interventions separately and together. Every treatment
// keeps the same Rapid build, full-rate Gyre and Rocketeer specialist.
import {read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {modes,check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {rivals} from '../gust/recipe.js'
import {Rapid5} from '../sundial/speed.js'
import {trainingLines} from '../sundial/pressure.js'
import {Haven2} from '../sirocco/recipe.js'
import {Arc} from '../arc/release.js'
import {School} from '../school/independent.js'
import {prototypes} from '../estuary/field.js'
import {Dual5,Dual7} from '../gyre/paired.js'
import {Pair,Neural,Core,Vortex,panels as previous} from './recipe.js'

const all=Object.keys(modes),half=['half','sampled','near','far']
const factorial={Rapid5,Pair,Neural,Core,Vortex}
const direct={Haven2,Rapid5,Arc,Vortex}
const lines=trainingLines()
const subset=mirror=>Object.fromEntries(Object.entries(lines).filter(([,w])=>(w.build.tank===42)===mirror))
const pilot=rivals(['PentaShot','Triplet','Hunter','Rocketeer','Twin','GunnerTrapper','Auto5','MachineGun'],2141510000)
const fixed=previous.fixed.bench,mirror=previous.mirrors.bench
const trial=(seed,n,bench,players,conditions=all)=>({seed,n,bench,players,conditions,limit:1500})
const novel=rivals(['PentaShot','Triplet','Hunter','Rocketeer','Twin','GunnerTrapper','Auto5','MachineGun',
  'Sniper','Hybrid','Predator','Streamliner','TwinFlank','Ranger','OctoTank','Overlord'],2141520000,3)
export const panels={
  combined:trial(2140500000,2,{...pilot,Haven2,Rapid5},factorial,['clean','sampled','near','burst']),
  showdown:trial(2140510000,8,mirror,factorial,half),
  challenge:trial(2140520000,5,subset(true),factorial,half),
  timing:trial(2140530000,5,mirror,{Pair,Neural,Core,Vortex},all.filter(k=>!half.includes(k))),
  fixedfive:trial(2140540000,5,fixed,direct,['center','open','physics','clean','arena']),
  latefive:trial(2140550000,5,fixed,direct,['short','burst','uneven','loss','jitter']),
  halffive:trial(2140560000,5,fixed,direct,half),
  generalize:trial(2140570000,4,novel,factorial),
  outsiders:trial(2140580000,5,subset(false),direct),
  insiders:trial(2140590000,8,subset(true),direct),
  direct:trial(2140600000,6,{Haven2,Rapid5,Armor:prototypes.Armor,School},{Rapid5,Vortex}),
  long:trial(2140610000,10,{Haven2,Rapid5,Dual7,Armor:prototypes.Armor,School},{Rapid5,Dual5,Vortex},all,3000)
}
if(import.meta.main){
  if(process.argv[2]==='report')for(const k of process.argv.slice(3)){
    const c=panels[k],g=check(c,read('season7/gannet/'+k+'.json'))
    for(const [name,a] of Object.entries(g)){
      const {after:x,delta:d,grid}=table(a,g.Rapid5??g.Pair,c.seed,false)
      console.log(k,name,x.w,x.l,x.d,...[x.mean,d.mean,d.lo,d.hi].map(n=>(100*n).toFixed(3)),JSON.stringify(grid))
    }
  }
  else await experiment('gannet',panels)
}
