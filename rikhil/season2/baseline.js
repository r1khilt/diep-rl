import { withPool } from '../duel/pool.js'
import { readFileSync, writeFileSync } from 'node:fs'
const old = JSON.parse(readFileSync('models/penta.json'))
const seeds = [81001,81002,81003,81004,81005]
await withPool(async play => {
  const results = await play(seeds.map(seed => ['farm',{seed},[old],24000,true]))
  writeFileSync('models/baseline-v2.json', JSON.stringify(results.map((r,i)=>({seed:seeds[i],...r})),null,2))
  console.log(results.map(r=>[r.ticks,r.players[0].level,r.players[0].alive]))
})
