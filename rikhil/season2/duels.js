import { readFileSync,writeFileSync } from 'node:fs'
import { withPool } from '../duel/pool.js'

const load=file=>JSON.parse(readFileSync(file))
const scout=load('dashboard/farmer.json'), old=load('models/penta.json')
await withPool(async play=>{
  const jobs=Array.from({length:8},(_,i)=>['farm',{seed:84001+(i>>1)},i%2?[old,scout]:[scout,old],24000,false,40])
  const games=await play(jobs)
  const records=games.map(({players,path,ticks},i)=>{
    const ordered=i%2?[...players].reverse():players
    const result=Number(ordered[0].alive)-Number(ordered[1].alive)
    return {seed:jobs[i][1].seed,seat:i%2,ticks,result,players:ordered,path:path.map(([t,a,b])=>i%2?[t,b,a]:[t,a,b])}
  })
  console.log(records.map(r=>[r.seed,r.seat,r.ticks,r.result,...r.players.map(p=>p.level)]))
  writeFileSync('dashboard/duels.json',JSON.stringify(records))
})
