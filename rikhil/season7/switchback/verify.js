import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {bench,play,schedule,conditions} from './game.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
const timing={clean:['center','open','physics','clean'],delayed:['short','uneven','jitter'],sampled:['half','sampled'],burst:['burst']}
export function analyze(records){
 const {Sextant,Turnstile,Switchback}=records
 const summary=filter=>{
   const rows=Switchback.filter(filter)
   const scores=Object.fromEntries(Object.entries(records).map(([k,gs])=>[k,summarize(gs.filter(filter))]))
   const vs=gs=>{
     const ref=gs.filter(filter)
     const grid=Array.from({length:3},()=>[0,0,0])
     for(const [i,r] of ref.entries()){
       const g=rows[i]
       assert.deepEqual([g.seed,g.seat,g.condition,g.enemy],[r.seed,r.seat,r.condition,r.enemy])
       grid[r.result+1][g.result+1]++
     }
     return {grid,...interval(rows,ref,4000,1580000000)}
   }
   return {scores,vsSextant:vs(Sextant),vsTurnstile:vs(Turnstile),active:rows.filter(g=>g.overrides).length}
 }
 const masks={all:()=>true,original:g=>!g.enemy.includes('V'),changed:g=>g.enemy.includes('V'),
   Twin:g=>g.enemy.startsWith('Twin'),Triplet:g=>g.enemy.startsWith('Triplet')}
 for(const [k,modes] of Object.entries(timing))masks[k]=g=>modes.includes(g.condition)
 for(const k of [...conditions,'jitter'])masks['mode-'+k]=g=>g.condition===k
 return Object.fromEntries(Object.entries(masks).map(([k,f])=>[k,summary(f)]))
}
if(import.meta.main){
 const n=Number(process.argv[2]||6),enemies=bench(1580200000,3),model=read('season7/switchback/local.json')
 const players={Sextant:{...model,fixed:0},Turnstile:{...model,fixed:1},Switchback:model}
 const records={Sextant:[],Turnstile:[],Switchback:[]}
 let mode
 for(const q of schedule(1585000000,n,enemies,[...conditions,'jitter'])){
   if(q.condition!==mode){mode=q.condition;console.log(mode,records.Switchback.length)}
   for(const [k,p] of Object.entries(players))records[k].push(play(q,enemies[q.enemy],p))
   const [a,b,c]=Object.values(records).map(r=>r.at(-1))
   assert.deepEqual(a.decision,b.decision)
   assert.deepEqual(a.decision,c.decision)
   const chosen=model.rules[a.decision?.key]??0
   if(chosen!==2)assert.deepEqual(c,chosen===1?b:a)
 }
 const games=Object.values(records).flat()
 const usage={jobs:games.length,ticks:games.reduce((s,g)=>s+g.ticks,0)}
 save('runs/s7/switchback-verify.json',records)
 const results=analyze(records)
 save('season7/switchback/verification.json',{n,usage,results})
 console.log(usage,results.all)
}
