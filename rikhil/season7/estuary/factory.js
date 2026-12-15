// Follow-up on a new schedule after observing the peer panel. No policy
// is tuned on this diagnostic and no opponent identity reaches the pilot.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {rivals} from '../orrery/recipe.js'
import {entireField} from '../sextant/panel.js'
import {initial,prototypes,hashes,dev,hold,fresh,threats} from './field.js'
import {file,run,spec,load} from './run.js'
import {interval} from '../stats.js'
import {schedule} from './run.js'
import {match} from '../polar/bench.js'
import {digest} from '../matched.js'
const {School,Sundial,Rapid5,Stout}=initial
const {Armor}=prototypes
const {trim,...Lead}=Armor
const Plain={...Lead,ballast:{...Lead.ballast,lead:0}}
export const players={Sundial,Rapid5,Stout,Plain,Lead,Armor}
const changed=rivals(['Factory'],2070800000,3,false,entireField)
export const bench={School,Pursuit:read('season7/school/pursuit.json'),Pincer:read('season7/pincer/local.json'),...changed}
const old=new Set(Object.values({...initial,...fresh,...threats,...prototypes}).map(q=>digest(q)))
const checklist=Object.values(bench).map(q=>digest(q))
assert.equal(new Set(checklist).size,6)
for(const h of checklist.slice(1))assert.ok(!old.has(h))
export const study=[players,bench,2070070000,[...dev,...hold],3]
export function analyze(packet){
 assert.deepEqual(packet.config,spec(...study))
 const rows=Object.keys(players)
 const slots=schedule(packet.config)
 assert.equal(packet.records.length,slots.length)
 assert.equal(packet.records.flat().length,packet.usage.jobs)
 assert.equal(packet.records.flat().reduce((n,g)=>n+g[1],0),packet.usage.ticks)
 const result={hash:digest(packet),actors:hashes(players),rivals:hashes(bench),panels:{}}
 for(const [key,filter] of [
  ['all',()=>true],['school',k=>k==='School'],['other',k=>k!=='School'],['new',k=>k.startsWith('Factory')]
 ]){
  const arms={},contrasts={},data={}
  for(const [j,id] of rows.entries()){
   const a=data[id]=slots.map((q,i)=>{
    const [result,ticks,timeout,hp,enemyHP]=packet.records[i][j]
    assert.equal(result,Number(hp>0)-Number(enemyHP>0))
    assert.equal(timeout,Number(hp>0&&enemyHP>0))
    return {...q,condition:q.enemy+'/'+q.condition,result,ticks}
   }).filter(q=>filter(q.enemy))
   const mean=r=>r.reduce((s,q)=>s+(q.result+1)/2,0)/r.length
   arms[id]={mean:mean(a),first:mean(a.filter(q=>q.seat===0)),second:mean(a.filter(q=>q.seat===1)),
    counts:[1,0,-1].map(v=>a.filter(q=>q.result===v).length)}
  }
  for(const id of ['Armor','Plain','Lead']){
   const delta=contrasts[id]={}
   for(const base of rows)if(base!==id)delta[base]=interval(data[id],data[base],4000,2070810000)
  }
  result.panels[key]={arms,contrasts}
 }
 return result
}
if(import.meta.main){
 const data=process.argv.includes('--check')?load('factory'):run('factory',...study)
 const report=analyze(data)
 if(process.argv.includes('--check')){
  assert.deepEqual(report,load('factory-report'))
  const slots=schedule(data.config)
  let count=0
  for(const [i,q] of slots.entries())for(const [j,id] of q.ids.entries()){
   if(!process.argv.includes('--full')&&i%36>=2)continue
   assert.deepEqual(match({players,bench,limit:1500},q,id),data.records[i][j])
   count++
  }
  console.log('Exact replays',count)
 }
 else save(file('factory-report'),report)
 for(const [k,v] of Object.entries(report.panels))console.log(k,v.arms.Armor.mean,v.contrasts.Armor)
}
