import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {measure,streams} from '../polar/cost.js'
import {experiment} from '../polar/experiment.js'
import {rivals} from '../gust/recipe.js'
import {field} from '../strand/study.js'
import {trainingLines} from '../sundial/pressure.js'
import {actors} from '../auriga/recipe.js'
import {Lumen,Straight} from '../lumen/recipe.js'
import {panels as source} from './collect.js'
import {load} from './fit.js'
import {equip} from './index.js'

const {Auriga,Vortex}=actors
const {models}=load()
export const Flat=equip(Auriga,models.flat),Pool=equip(Auriga,models.pool)
export const Memory=equip(Auriga,models.memory),Attention=equip(Auriga,models.attention)
export const Kepler=equip(Auriga,models.both),Conservative=equip(Auriga,models.both,{risk:.8})
export const Partial=equip(Auriga,models.both,{blend:.55}),Whole=equip(Auriga,models.both,{rule:{narrow:true}})
export const players={Lumen,Straight,Flat,Pool,Attention,Memory,Kepler}
const all=source.learn.conditions
const names=['GunnerTrapper','Overlord','PentaShot','Triplet','Auto5','Hunter','Streamliner','Booster',
  'Predator','AutoTrapper','Annihilator','Skimmer']
const other=['Sniper','Assassin','TwinFlank','MachineGun','Hybrid','Rocketeer','Twin','Gunner']
const pick=keys=>Object.fromEntries(keys.map(k=>[k,field[k]]))
const cohort=trainingLines()
const known=new Set(Object.values(source).flatMap(s=>Object.values(s.bench)).map(digest))
const fresh=Object.fromEntries(Object.entries(cohort).filter(([,a])=>!known.has(digest(a))))
const outsiders=rivals(names,1799350000,3)
const reserve=rivals(other,1799360000,3)
for(const bench of [outsiders,reserve,fresh])for(const w of Object.values(bench))assert.ok(!known.has(digest(w)))
const panel=(seed,n,bench,conditions,arms=players)=>({seed,n,bench,conditions,players:arms,limit:1500})
const short={Lumen,Straight,Flat,Memory,Kepler}
export const panels={
  recheck:panel(1799266000,2,outsiders,['lag1','lag5','lag9','displaced','longView'],{Lumen,Kepler,Conservative}),
  foreign:panel(1799267000,3,fresh,['lag3','lag7','mid','thin','longView'],{Lumen,Kepler,Conservative}),
  screen:panel(1799230000,2,pick(names),['lag3','lag7','longView']),
  blend:panel(1799231000,2,pick(other),['lag1','mid','displaced'],{Lumen,Straight,Kepler,Partial,Conservative,Whole}),
  matches:panel(1799232000,3,outsiders,all),
  others:panel(1799234000,4,reserve,all),
  lines:panel(1799236000,5,fresh,all,short),
  field:panel(1799240000,5,field,all,short),
  risk:panel(1799243000,4,reserve,all,{Lumen,Straight,Kepler,Partial,Conservative,Whole}),
  control:panel(1799245000,2,pick(names),['half','near','sampled','lag4','lag8','jitter','burst','clean','loss'],
    {Lumen,Kepler})
}
export function report(k,base='Lumen',spec=panels[k]){
  const g=check(spec,read('season7/kepler/'+k+'.json'))
  for(const [id,rows] of Object.entries(g)){
    const {after:a,delta:d,changed,tickChanges}=table(rows,g[base],spec.seed,false)
    console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),changed,tickChanges)
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else if(op==='cost'){
    const data=streams(['Hunter','SpreadShot','GunnerTrapper','Rocketeer','Factory','Overlord'],
      1799390000,field,Vortex,['lag3','lag5','longView','thin'])
    save('season7/kepler/cost.json',measure(data,players,7))
  }else await experiment('kepler',panels)
}
