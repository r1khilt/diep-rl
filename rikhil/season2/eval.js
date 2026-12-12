import { readFileSync,writeFileSync,renameSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { withPool } from '../duel/pool.js'
import { metaGame } from './league.js'

const load=p=>JSON.parse(readFileSync(p))
const old=load('models/penta.json'),current=load('models/scout.json')
const baseline=load('models/baseline-v2.json'),history=load('dashboard/training.json').history
const roster={Legacy:old,Scout:{combat:old.combat,scout:{}},G06:{combat:old.combat,scout:history[5].mu},G12:current}
const state={roster,solo:{},matches:[],complete:false}
function save(){
  writeFileSync('dashboard/s2.tmp',JSON.stringify(state))
  renameSync('dashboard/s2.tmp','dashboard/s2.json')
}
save()
await withPool(async play=>{
  for(const name of ['G12','Scout','Legacy']) {
    const results=await play(baseline.map(({seed})=>['farm',{seed},[roster[name]],24000,true,40]))
    state.solo[name]=results.map((r,i)=>({seed:baseline[i].seed,...r}))
    if(name==='Legacy')assert.deepEqual(state.solo[name].map(({path,...r})=>r),baseline)
    console.log(name,results.map(r=>[r.players[0].level,r.players[0].tank,r.ticks]))
    save()
  }
  const policies=Object.values(roster)
  for(let a=3;a>0;a--)for(let b=0;b<a;b++){
    const jobs=Array.from({length:16},(_,k)=>{
      const opts={seed:82001+Math.floor(k/2),side:7000,shapes:100}
      if(k>=8)Object.assign(opts,{inputTicks:1,viewTicks:1,jitterTicks:1})
      return ['farm',opts,k%2?[policies[b],policies[a]]:[policies[a],policies[b]],4500]
    })
    const games=await play(jobs)
    games.forEach(({ticks,players},i)=>{
      const ordered=i%2?[...players].reverse():players
      const result=Number(ordered[0].alive)-Number(ordered[1].alive)
      state.matches.push({a,b,seed:jobs[i][1].seed,seat:i%2,stress:i>=8,ticks,players:ordered,result})
    })
    console.log('pair',a,b,state.matches.slice(-16).map(m=>m.result).join(','))
    save()
  }
  state.meta=metaGame(4,state.matches)
  state.complete=true
  save()
  writeFileSync('models/league.json',JSON.stringify({roster,...state.meta},null,2))
  console.log('mixture',state.meta.weights)
})
