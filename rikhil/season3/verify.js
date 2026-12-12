// Frozen player vs. the prior champion. No selection or tuning in this script.
import { readFileSync, writeFileSync } from 'node:fs'
import { withPool } from '../duel/pool.js'
import { rng } from '../sim/engine.js'
const load = n => JSON.parse(readFileSync('dashboard/'+n+'.json'))
const player=load('candidate'), relay=load('relay')
const jobs=[]
for (let i=0;i<24;i++) {
  const opts={seed:89001+i,side:7000,shapes:100}
  if (i%2) Object.assign(opts,{inputTicks:1,viewTicks:1,jitterTicks:1})
  if (i>=12) {
    const random=rng(opts.seed^0x1234)
    for(const key of ['movementScale','reloadScale','projectileSpeedScale','damageScale'])
      opts[key]=.95+.1*random()
  }
  for(const agents of [[player,relay],[relay,player]]) jobs.push(['farm',opts,agents,4500,false,0,true])
}
await withPool(async play=>{
  const results=await play(jobs)
  const matches=results.map(({players,farming,ticks},i)=>{
    if(i%2){players.reverse();farming.reverse()}
    return {options:jobs[i][1],seat:i%2,ticks,players,farming,result:Number(players[0].alive)-Number(players[1].alive)}
  })
  writeFileSync('dashboard/verification.json',JSON.stringify(matches))
  for(const g of [matches.slice(0,24),matches.slice(24)])
    console.log('W/L/D', [1,-1,0].map(outcome=>g.filter(r=>r.result===outcome).length))
})
