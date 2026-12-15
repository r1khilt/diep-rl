import {createTack} from './index.js'
import {play,penta,schedule,file,trim} from './game.js'
import {read,save} from '../../season6/common.js'
import {summarize} from '../league.js'
const detector=read(file('detector')).selected
export const policies={Rapid5:{keep:true},Delay:{wait:550,resume:true},
 Pause:{wait:230,resume:true},Ease:{wait:72,code:1},Step:{wait:72,code:2},
 Orbit:{wait:72,code:6},Inside:{wait:72,code:5},Sweep:{wait:72,code:7},
 Pulse:{wait:72,period:120,on:32,code:3},Stalk:{wait:72,period:160,on:72,code:2}}
export function race(label,arms,seed,n,enemies,conditions){
 const records={},scores={}
 for(const [key,cfg] of Object.entries(arms)){
   const create=key==='Five'?(_,b)=>b:(side,b)=>createTack({detector,...cfg},side,b,trim)
   const rows=Array.from(schedule(seed,n,enemies,conditions),q=>play(q,enemies[q.enemy],create))
   const s=scores[key]={...summarize(rows),changed:rows.filter(g=>g.changes).length}
   records[key]=rows
   console.log(label,key,s.w,s.l,s.d,s.changed)
 }
 save(file(label+'-rows'),records)
 save(file(label),scores)
 return scores
}
if(import.meta.main){
 const scores=race('screen',policies,2111000000,2,penta(2111100000,2),['center','clean','open','arena'])
 const best=Object.keys(scores).filter(k=>k!=='Rapid5').sort((a,b)=>scores[b].points-scores[a].points)
 const shortlist=Object.fromEntries(['Rapid5','Five',...best.slice(0,3)].map(k=>[k,policies[k]??{}]))
 const ranked=race('select',shortlist,2112000000,3,penta(2112100000,3),['center','clean','open','arena','physics'])
 const k=best.slice(0,3).sort((a,b)=>ranked[b].points-ranked[a].points)[0]
 save(file('model'),{detector,routes:{regular:policies[k]}})
}
