import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {summary} from './run.js'
const get=k=>read('season7/tidepool/'+k+'.json')
const ledger={}
function account(name,rows){
 const all=rows.flatMap(r=>Object.values(r))
 assert.equal(rows.length%2,0)
 for(let i=0;i<rows.length;i+=2){
  const left=rows[i],right=rows[i+1]
  for(const key of Object.keys(left)){
   const a=left[key],b=right[key]
   assert.equal(a.seat,0)
   assert.equal(b.seat,1)
   assert.equal(a.seed,b.seed)
   assert.equal(a.enemy,b.enemy)
   assert.equal(a.condition,b.condition)
  }
 }
 ledger[name]={games:all.length,ticks:all.reduce((s,g)=>s+g.ticks,0)}
}
const groups=get('fit').modes
const training=groups.flatMap(k=>{
 const rows=get('train-'+k).map(([Variable,Reef])=>({Variable,Reef}))
 account('train-'+k,rows)
 return rows
})
const dev=['burst','reduced','heavy','fastIn','slowIn'].flatMap(k=>{
 const rows=get('dev-'+k+'-rows')
 account('dev-'+k,rows)
 return rows
})
const checks=['burst','other','shift'].flatMap(k=>{
 const rows=get('check-'+k+'-rows')
 account('check-'+k,rows)
 return rows
})
const support=['burst','other','shift'].flatMap(k=>{
 const rows=get('support-'+k+'-rows')
 account('support-'+k,rows)
 return rows
})
for(const id of ['rapid','variable'])for(const profile of ['burst','shift','off']){
 const key=id+'-'+profile
 account(key,get(key+'-rows'))
}
const all=Object.values(ledger)
const games=all.reduce((s,g)=>s+g.games,0),ticks=all.reduce((s,g)=>s+g.ticks,0)
save('season7/tidepool/report.json',{ledger,games,ticks,training:summary(training),dev:summary(dev),checks:summary(checks),support:summary(support)})
console.log(ledger,games,ticks)
