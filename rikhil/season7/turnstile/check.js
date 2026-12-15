import {evaluate,arms,game} from './run.js'
import {Equinox,roster} from '../equinox/recipe.js'
import {mutate} from '../wild/shards.js'
import {familyOf} from '../wild/field.js'
import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
import assert from 'node:assert/strict'
export function variant(k,i){
 const w=roster[k]
 return mutate(w,familyOf(w.build.tank),rng(1543000000+10*w.build.tank+i),.75)
}
export function analyze(raw){
 const {Keep,Turnstile}=raw
 const stats=gs=>({...summarize(gs),activated:gs.filter(x=>x.kind).length,modified:gs.filter(x=>x.changed).length,
 changed:gs.reduce((s,x)=>s+x.changed,0),hidden:gs.reduce((s,x)=>s+x.hidden,0)})
 const conversions={drawWin:0,drawLoss:0,winLoss:0,lossWin:0,winDraw:0,lossDraw:0}
 const names=['Loss','Draw','Win']
 for(const [i,g] of Keep.entries()){
  const q=Turnstile[i]
  if(g.result!==q.result)conversions[names[1+g.result].toLowerCase()+names[1+q.result]]++
  if(!q.changed)assert.deepEqual(g,q)
 }
 return {Keep:stats(Keep),Turnstile:stats(Turnstile),conversions,delta:interval(Turnstile,Keep,4000,1543000000)}
}
if(import.meta.main){
 const scale=Number(process.argv[2]||1)
 assert.ok(Number.isInteger(scale)&&scale>=1&&scale<=128)
 const p=read('season7/turnstile/local.json'),players={Keep:arms.Keep,Turnstile:p}
 const data={},stats={}
 let seed=1544000000
 for(const k of ['Triplet','Twin']){
  for(const [label,bench,n,modes] of [
    ['fresh',[roster[k]],32,['standard','physics']],
    ['modes',[roster[k]],32,['open','arena']],
    ['variants',[0,1,2,3].map(i=>variant(k,i)),12,['standard','physics','open','arena']]
  ]){
    const id=k+'-'+label
    const raw={Keep:[],Turnstile:[]}
    for(const [i,b] of bench.entries()){
      const rows=evaluate(players,k+i,b,seed,n*scale,modes)
      seed+=n*scale
      for(const a in rows)raw[a].push(...rows[a])
    }
    data[id]=raw
    stats[id]=analyze(raw)
    console.log(id,stats[id].delta)
    save('runs/s7/turnstile-check.json',data)
  }
 }
 const combined={}
 for(const k of ['Twin','Triplet','']){
   const sets=Object.keys(data).filter(n=>n.startsWith(k))
   combined[k||'both']=analyze(Object.fromEntries(['Keep','Turnstile'].map(a=>[a,sets.flatMap(n=>data[n][a])])))
 }
 save('season7/turnstile/combined.json',combined)
 const controls={...roster,Spread:Equinox}
 const others={}
 for(const [k,b] of Object.entries(controls)){
  if(['Triplet','Twin'].includes(k))continue
  const n=(['Spread','Hunter','Predator','Sprayer'].includes(k)?12:2)*scale
  const rows=[]
  for(let i=0;i<n;i++){
   for(const seat of [0,1])rows.push(game(p,b,seed,seat,['standard','physics','arena','open'][i%4]))
   seed++
  }
  others[k]=rows
  if(rows.some(x=>x.kind))console.log('off-target',k,rows.filter(x=>x.kind).length)
 }
 const controlsSummary=Object.fromEntries(Object.entries(others).map(([k,rows])=>[k,{games:rows.length,
   activated:rows.filter(x=>x.kind).length,changed:rows.filter(x=>x.changed).length,ticks:rows.reduce((s,g)=>s+g.ticks,0)}]))
 save('runs/s7/turnstile-controls.json',others)
 save('season7/turnstile/check.json',{scale,stats,controlsSummary})
}
