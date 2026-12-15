import {read,save} from '../../season6/common.js'
import {study,panels} from './study.js'
import {file} from './game.js'
const ledger={}
function tally(k,games){
 ledger[k]={games:games.length,ticks:games.reduce((sum,g)=>sum+g.ticks,0)}
}
for(const k of ['dev','phase'])tally(k,read(file(k+'-rows')).flatMap(Object.values))
for(const k in panels)tally(k,Object.values(study(k).games).flat())
tally('speed',read(file('cost')).streams)
const all=Object.values(ledger)
const totals={ledger,games:all.reduce((s,g)=>s+g.games,0),ticks:all.reduce((s,g)=>s+g.ticks,0)}
save(file('report'),totals)
console.log(totals)
