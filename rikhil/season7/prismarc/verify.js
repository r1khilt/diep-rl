import {read,save} from '../../season6/common.js'
import {summarize} from '../league.js'
import {load,schedule,play,train} from './game.js'
import {roster} from '../equinox/recipe.js'
import {interval} from '../stats.js'
import assert from 'node:assert/strict'

export function report(records){
 const stats={}
 const groups={all:g=>true,known:g=>Object.hasOwn(train,g.enemy),held:g=>!Object.hasOwn(train,g.enemy),
   clean:g=>['center','arena','open','physics'].includes(g.condition),stress:g=>!['center','arena','open','physics'].includes(g.condition)}
 for(const k of new Set(records.Keep.map(g=>g.enemy)))groups[k]=g=>g.enemy===k
 for(const k of new Set(records.Keep.map(g=>g.condition)))groups[k]=g=>g.condition===k
 for(const [k,mask] of Object.entries(groups)){
   const a=records.Keep.filter(mask),b=records.Arc.filter(mask)
   for(const [i,g] of b.entries()){
     const ref=a[i]
     assert.equal(ref.at,g.at)
     if(!g.id||g.id==='Keep')assert.deepEqual(g,ref)
   }
   stats[k]={base:summarize(a),arc:summarize(b),delta:interval(b,a,4000,1630000000),
     detected:b.filter(g=>g.id).length,switched:b.filter(g=>g.id&&g.id!=='Keep').length}
 }
 return stats
}
if(import.meta.main){
 const n=Number(process.argv[2]||4),seed=Number(process.argv[3]||1635000000)
 const held={Facets:load('facets'),Squall:load('squall'),Beacon:load('beacon'),Intercept:read('season7/intercept/local.json')}
 const all={...train,...held}
 const modes=['center','arena','open','physics','short','jitter','sampled','burst']
 const p=read('season7/prismarc/local.json')
 const records={Keep:[],Arc:[]}
 let mode
 for(const q of schedule(seed,n,all,modes)){
   if(q.condition!==mode){mode=q.condition;console.log(mode,records.Keep.length)}
   for(const [k,params] of Object.entries({Keep:{fixed:'Keep'},Arc:p}))records[k].push(play(q,all[q.enemy],params))
 }
 const controls=[]
 for(const q of schedule(1639000000,1,roster,['center','short','half','burst'])){
   controls.push(play(q,roster[q.enemy],p))
 }
 save('runs/s7/prismarc-verify.json',{controls,records})
 const stats=report(records)
 const games=Object.values(records).flat().concat(controls)
 const usage={jobs:games.length,ticks:games.reduce((s,g)=>s+g.ticks,0)}
 const offTarget=controls.filter(x=>x.id)
 save('season7/prismarc/verification.json',{seed,n,usage,stats,controlGames:controls.length,offTarget})
 console.log(usage,stats.all,stats.held,offTarget.length)
}
