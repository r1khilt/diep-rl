// Verify functioning opponents over the actual native schedule. Run only
// inside the repository, with a local sibling simulator available.
import {read,save,count} from '../../season6/common.js'
import assert from 'node:assert/strict'
import {instrument} from './native.js'
import {classes,fastClasses} from '../away.js'
import {interval} from '../stats.js'

const inspect=instrument(),policy=read('season7/vtrace/cross.json')
const seed=841000000,per=3,repeats=40,limit=2250
const rows=[],outcomes=[],replacements=[],settled=[],shared=[]
function probe(job,alternate){
  let fingerprint
  const {result,setup,activity}=inspect({...job,policy,limit,inspect:f=>{
    fingerprint??=[f.gridX,f.gridY]
  }},alternate)
  return {...result,...setup,...activity,fingerprint}
}
for(let i=0;i<per;i++){
  for(const enemy of classes)for(const fast of fastClasses.includes(enemy)?[false,true]:[false]){
    const start={seed:seed+enemy*2000+Number(fast)*1000+i,enemy,fast}
    const row=probe(start)
    rows.push(row)
    if([12,25,26,33,52].includes(enemy)){
      const other=probe({...start,settle:true})
      assert.deepEqual(row.positions,other.positions)
      settled.push(other)
    }
    shared.push(probe({seed:843000000+i,enemy,fast,limit:2}))
  }
  console.log('Scripted',count(rows))
}
for(let i=0;i<repeats;i++){
  const job={seed:842000000+i,enemy:42}
  const original=probe(job),replaced=probe(job,policy)
  for(const key of ['build','side','positions','fingerprint','noise','dodges'])assert.deepEqual(original[key],replaced[key])
  outcomes.push(original);replacements.push(replaced)
  if((i+1)%10===0)console.log('Scripted vs matched replacement',count(outcomes),count(replacements))
}
const by=classes.map(enemy=>{
  const panel=rows.filter(r=>r.enemy===enemy)
  const totals=Object.fromEntries(['calls','move','fire','created','selfDamage','inflicted','contacts'].map(k=>
    [k,panel.reduce((s,r)=>s+r[k],0)]))
  return {enemy,...count(panel),...totals,neverCreated:panel.filter(r=>!r.created).length}
})
const unique=games=>new Set(games.map(r=>[r.side,...r.fingerprint].join('/'))).size
const publicStarts=unique(rows),sharedStarts=unique(shared)
const paired=interval(replacements,outcomes,4000,seed)
const ordinary=rows.filter(r=>settled.some(g=>g.seed===r.seed))
const damage=games=>({affected:games.filter(r=>r.selfDamage>0).length,total:games.reduce((s,r)=>s+r.selfDamage,0)})
const summary={seed,per,repeats,limit,by,publicStarts,sharedStarts,all:count(rows),dodges:rows.filter(r=>r.dodges).length,
  defaultFlags:{...count(ordinary),...damage(ordinary)},settled:{...count(settled),...damage(settled)},
  scripted:count(outcomes),alternate:count(replacements),paired}
console.table(by)
console.log({publicStarts,dodges:summary.dodges,paired})
save('runs/s7/fairness-panel.json',{summary,rows,outcomes,replacements,settled,shared})
if(process.argv.includes('--check')){
  const paired=outcomes.map(({seed,result},i)=>[seed,result,replacements[i].result])
  assert.deepEqual({summary,paired},read('season7/fairness/confirmation.json'))
}
