import {league,focus} from '../../zenith/recipe.js'
import {train,historic,classes,groups,tasks} from './bench.js'
import {field} from '../../strand/study.js'
import {rng} from '../../../sim/engine.js'
import {mutate} from '../../cohort/mutate.js'
import {digest} from '../../matched.js'
import assert from 'node:assert/strict'
const draw=rng(2008830000)
const used=new Set([...Object.values(league),...Object.values(train),...Object.values(field)].map(digest))
export const fresh=Object.fromEntries(classes.flatMap(k=>groups[k].slice(1)))
for(const [name,p] of Object.entries(historic)){
 for(let i=0;i<2;i++){
  let q
  for(let j=0;j<50;j++){
   try{q=mutate(p,draw,.65+draw())}catch(e){
    if(!e.message.includes('Missing mutable controls'))throw e
    break
   }
   const h=digest(q)
   if(!used.has(h)){
    fresh[name+'Alt'+i]=q
    used.add(h)
    break
   }
  }
 }
}
const reserved=new Set([...Object.values(fresh),...Object.values(train)].map(digest))
export const mirrors={...Object.fromEntries(Object.entries(league).filter(([,p])=>p.build.tank===42)),
  Strand:focus.Strand,Haven2:focus.Haven2,Press:focus.HeliosPress}
export const rest=Object.fromEntries(Object.entries(field).filter(([,p])=>!classes.includes(p.build.tank)&&p.build.tank!==42))
for(const p of Object.values(fresh))assert.ok(!Object.values(train).some(a=>digest(a)===digest(p)))
assert.equal(reserved.size,Object.keys(fresh).length+Object.keys(train).length)
const regular=['center','open','arena','clean']
export const panels={
 repeat:[2008840000,5,train,regular],
 transfer:[2008850000,2,fresh,regular],
 delay:[2008860000,2,fresh,['short','jitter','sampled']],
 other:[2008870000,1,rest,['center','clean']],
 mirror:[2008880000,2,mirrors,['center','clean']],
 half:[2008890000,1,mirrors,['half','sampled']]
}
export const plan=id=>tasks(...panels[id])
if(import.meta.main)for(const k in panels)console.log(k,Object.keys(panels[k][2]).length,plan(k).length)
