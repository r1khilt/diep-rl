import {read,save} from '../../season6/common.js'
import {rivals} from '../orrery/recipe.js'
import {createTack} from './index.js'
import {summary,hard} from './verify.js'
import {play,schedule,entireField,penta,file,trim,all} from './game.js'
import assert from 'node:assert/strict'
const initial=read(file('timed'))
const pilot={...initial,detector:{span:initial.detector.span,pair:true,inward:true}}
save(file('directed'),pilot)
const actor=(side,base)=>createTack(pilot,side,base,trim)
const fix=play({seed:2113100066,seat:1,enemy:'Booster',condition:'clean'},entireField.Booster,actor)
console.log('Original false positive',fix)
save(file('booster'),fix)
function run(name,jobs){
 const repair=process.argv[2]==='repair'
 const original=repair?read(file(name+'-rows')):null
 const records=[]
 for(const [seed,n,enemies,keys] of jobs){
   for(const q of schedule(seed,n,enemies,keys)){
    const b=enemies[q.enemy]
    const rapid=(side,base)=>createTack({detector:pilot.detector,keep:true},side,base,trim)
    const previous=original?.[records.length]
    if(previous){
      assert.deepEqual(previous.Tack,previous.Rapid5)
      for(const k of Object.keys(q))assert.equal(previous.Tack[k],q[k])
    }
    const Tack=previous?.Tack??play(q,b,actor)
    const Rapid5=play(q,b,rapid)
    assert.equal(Rapid5.changes,0)
    if(!Tack.changes)assert.deepEqual([Tack.hp,Tack.ticks],[Rapid5.hp,Rapid5.ticks])
    const row={Tack,Rapid5}
    if(name!=='strict-negative')row.Five=previous?.Five??play(q,b,(_,base)=>base)
    records.push(row)
   }
 }
 if(original)save(file(name+'-duplicates'),original.map(r=>r.Rapid5))
 save(file(name+'-rows'),records)
 if(name==='strict-negative'){
  const hits=records.filter(r=>r.Tack.at!==null).map(r=>r.Tack)
  save(file(name),{cases:records.length,hits})
  console.log(name,records.length,hits.length)
 }else{
  const stats={all:summary(records),regular:summary(records.filter(r=>['center','arena','open','physics','clean'].includes(r.Tack.condition)))}
  for(const seat of [0,1])stats['seat'+seat]=summary(records.filter(r=>r.Tack.seat===seat))
  for(const k of new Set(records.map(r=>r.Tack.condition)))stats[k]=summary(records.filter(r=>r.Tack.condition===k))
  save(file(name),stats)
  console.log(name,stats.all)
 }
}
run('strict-negative',[
 [2115100000,1,rivals(hard,2115200000,2,false,entireField),['clean','open','center']],
 [2115300000,2,rivals(['Booster','TriAngle','Fighter'],2115400000,4,false,entireField),['clean','open','arena']]
])
run('strict-confirm',[[2116000000,3,penta(2116100000,6,false),all]])
