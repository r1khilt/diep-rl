// Small, reproducible CLI for a local head-to-head against Season 1.
import { readFileSync } from 'node:fs'
import { createEpisode } from '../sim/episode.js'
import { rollout } from '../duel/rollout.js'
const load=name=>JSON.parse(readFileSync(new URL('../dashboard/'+({commander:'commander-model'}[name]??name)+'.json',import.meta.url)))
const seed=Number(process.argv[2]??85001)
const size=process.argv[3]??'small'
if (!['small','full'].includes(size)) throw Error('Expected small or full')
const small=size==='small'
const selected=process.argv[4]??'relay'
if (!['candidate','relay','sentry','commander','vanguard','captain2'].includes(selected)) throw Error('Expected candidate, relay, sentry, commander, vanguard or captain2')
const result=rollout(createEpisode,{seed,side:small?7000:22300,shapes:small?100:1000},[load(selected),load('penta')],small?4500:24000,false,0,true)
console.log('Seed',seed,'·',size,'·',result.ticks/25,'simulated seconds')
console.table(result.players.map(({level,score,alive,tank},i)=>({
  player:i?'Legacy':selected[0].toUpperCase()+selected.slice(1),level,score:Math.round(score),shapeXP:result.farming[i].polygonXP,alive,
  build:({0:'Basic',1:'Twin',3:'Triple Shot',14:'Penta Shot'})[tank]
})))
