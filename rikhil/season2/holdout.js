import {readFileSync,writeFileSync} from 'node:fs'
import {withPool} from '../duel/pool.js'
import {defaults} from './policy.js'
const previous=JSON.parse(readFileSync('models/penta.json'))
const chosen={scout:defaults,combat:previous.combat}
writeFileSync('dashboard/farmer.json',JSON.stringify(chosen,null,2))
await withPool(async play=>{
  const seeds=[83001,83002,83003,83004,83005]
  const games=await play(seeds.map(seed=>['farm',{seed},[chosen],24000,true,40]))
  const output=games.map((g,i)=>({...g,seed:seeds[i]}))
  writeFileSync('dashboard/fresh.json',JSON.stringify(output))
  console.log(output.map(g=>[g.seed,g.ticks,g.players[0].level,g.players[0].alive]))
})
