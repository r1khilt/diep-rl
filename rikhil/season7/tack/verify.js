import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {createTack} from './index.js'
import {entireField,trim,play,schedule,file,penta,all} from './game.js'
import {rivals} from '../orrery/recipe.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'

const pilot=read(file('timed'))
export function summary(rows){
 const out={}
 for(const k in rows[0]){
   const games=rows.map(r=>r[k])
   const compare=key=>interval(games,rows.map(r=>r[key]),4000,2119900000)
   out[k]={...summarize(games),detected:games.filter(g=>g.at!=null).length,
     changed:games.filter(g=>g.changes).length,
     actions:games.reduce((s,g)=>s+(g.changes??0),0),
     vsRapid5:compare('Rapid5'),vsFive:compare('Five')}
 }
 return out
}
function verify(label,seed,n,enemies,modes){
 const records=[]
 let last
 for(const q of schedule(seed,n,enemies,modes)){
  if(last!==q.condition)console.log(label,last=q.condition,records.length)
  const row={}
  for(const [name,p] of Object.entries({Rapid5:{detector:pilot.detector,keep:true},Five:null,Tack:pilot})){
   row[name]=play(q,enemies[q.enemy],(side,base)=>p?createTack(p,side,base,trim):base)
  }
  if(!row.Tack.changes)assert.deepEqual([row.Tack.hp,row.Tack.ticks],[row.Rapid5.hp,row.Rapid5.ticks])
  records.push(row)
 }
 save(file(label+'-rows'),records)
 const stats={all:summary(records)}
 const filter=(k,f)=>stats[k]=summary(records.filter(r=>f(r.Tack)))
 for(const k of modes)filter(k,g=>g.condition===k)
 for(const k of Object.keys(enemies))filter(k,g=>g.enemy===k)
 filter('targeted',g=>['center','arena','open','clean','physics'].includes(g.condition))
 if(enemies.PentaShot)filter('unseen',g=>g.enemy!=='PentaShot')
 for(const seat of [0,1])filter('seat'+seat,g=>g.seat===seat)
 save(file(label),stats)
 console.log(stats.all,stats.targeted)
}
export const hard=['Booster','TriAngle','Fighter','OctoTank','QuadTank','TripleShot','TripleTwin','TwinFlank','Triplet','Sprayer','Streamliner']
if(import.meta.main){
 const off=rivals(hard,2113200000,2,true,entireField)
 verify('negative',2113100000,1,off,['center','arena','clean'])
 verify('confirm',2114000000,4,penta(2114100000,5),all)
}
