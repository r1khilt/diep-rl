// Isolate the timing correction and its interaction with Luff. Vortex,
// Frozen and Petrel are controls. Tern relaxes only the late-game veto,
// after a calibrated odd release offset of at least seven ticks.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {modes,check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {rivals} from '../gust/recipe.js'
import {entireField} from '../sextant/panel.js'
import {trainingLines} from '../sundial/pressure.js'
import {Haven2} from '../sirocco/recipe.js'
import {School} from '../school/independent.js'
import {delayedPilot} from './index.js'

export const Vortex=read('models/vortex.json')
assert.equal(digest(Vortex),'0d8e4f28ba2a0f1d6b60f63cf6f8880158d47956d53c3c5ed9cca721268839f2')
export const wrap=(petrel,pilot=Vortex)=>delayedPilot(pilot,petrel)
export const Petrel=wrap('Petrel'),Tern=wrap('Tern'),Frozen=wrap('Frozen')
const Early=wrap('Early'),Later=wrap('Later')
const arms={Vortex,Frozen,Petrel,Tern}
const all={...arms,Early,Later}
const primary=['Twin','Triplet','MachineGun','PentaShot']
const extra=['TripleTwin','FlankGuard','Auto5','Sprayer','Gunner','TwinFlank','TripleShot','AutoGunner']
const odd=['lag1','lag3','lag5','lag7','lag9']
const even=['half','sampled','lag4','lag6','lag8','lag10','nearEven','longEven','twinDelay']
const view=['nearOdd','mid','thin','displaced','longView']
const broad={...entireField,Factory:School,SpreadShot:Haven2}
const saved=trainingLines()
const trial=(seed,n,bench,conditions,players=arms)=>({seed,n,bench,conditions,players,limit:1500})
export const panels={
  opener:trial(1769735000,8,Object.fromEntries(primary.map(k=>[k,entireField[k]])),odd,{...arms,Early}),
  turning:trial(1769737000,12,rivals(primary,1769755000,3),['lag1','lag3','nearOdd'],{Vortex,Frozen,Petrel,Tern,Early}),
  timing:trial(1769700000,2,rivals(primary,1769750000),odd,all),
  transfer:trial(1769702000,6,rivals(primary,1769751000,4),odd),
  downlink:trial(1769704000,6,rivals(primary,1769752000,4),view),
  wide:trial(1769706000,4,rivals(extra,1769753000,3),[...odd,...view]),
  field:trial(1769710000,4,broad,[...odd,...view]),
  lines:trial(1769715000,4,saved,[...odd,...view]),
  control:trial(1769720000,2,rivals([...primary,...extra],1769754000,2),even),
  ordinary:trial(1769726000,2,broad,Object.keys(modes),{Vortex,Petrel,Tern}),
  // Two opposing classes whose existing specialist should remain intact.
  guard:trial(1769730000,6,{Vortex,Haven2,Rocketeer:entireField.Rocketeer,School},[...odd,...view],{Vortex,Petrel,Tern})
}
export function compare(k,base='Vortex',data=read('season7/tern/'+k+'.json')){
  const c=panels[k],g=check(c,data)
  assert.ok(Object.hasOwn(g,base))
  return Object.fromEntries(Object.entries(g).map(([id,r])=>[id,table(r,g[base],c.seed,false)]))
}
if(import.meta.main){
  const [op,...args]=process.argv.slice(2)
  if(op==='report'){
    const [base,...keys]=args
    for(const k of keys)for(const [id,r] of Object.entries(compare(k,base))){
      const {after:a,delta:d,grid}=r
      console.log(k,id,base,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),JSON.stringify(grid))
    }
  }else await experiment('tern',panels)
}
