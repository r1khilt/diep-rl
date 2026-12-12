import { withPool } from './pool.js'
import { readFileSync, writeFileSync, renameSync } from 'node:fs'
const load = file => JSON.parse(readFileSync('models/' + file + '.json'))
const combat = load('combat'), farm = load('farming')
const learned = { combat:combat.mu, farm:farm.history.at(-1) }
for(const dir of ['models','dashboard']) writeFileSync(dir+'/penta.json',JSON.stringify(learned,null,2))
const gens = [0,3,7,10,14]
const data = { combat, farm, gens, matrix:[], progression:[], solo:[], complete:false }
function save() {
  writeFileSync('dashboard/data.tmp', JSON.stringify(data))
  renameSync('dashboard/data.tmp','dashboard/data.json')
}
save()
await withPool(async play => {
  const pairs = []
  for(const [i,a] of gens.entries()) for(const b of gens.slice(0,i)) pairs.push([a,b])
  for(const [a,b] of pairs.reverse()){
    const jobs = Array.from({length:8},(_,k)=>[62000+k,k%2===1]).flatMap(([seed,stress])=>
      [[a,b],[b,a]].map(([x,y])=>[combat.history[x],combat.history[y],seed,stress,900]))
    const games = await play(jobs)
    const record = { a,b, games: games.map((r,i)=>({seed:jobs[i][2],stress:jobs[i][3],seat:i%2,
      ticks:r.ticks,kill:i%2?-r.kill:r.kill,margin:i%2?-r.margin:r.margin})) }
    data.matrix.push(record)
    save()
    console.log(a,b,record.games.map(r=>r.kill).join(','))
  }
  const trainingMap = {side:7000, shapes:100}
  const jobs = Array.from({length:12},(_,i)=>['farm',{ ...trainingMap,seed:63000+Math.floor(i/2) },
    i%2 ? [{},learned] : [learned,{}], 4500])
  data.progression = await play(jobs)
  save()
  const solo = [65001,65002,65003].flatMap(seed=>[{},learned].map(policy=>['farm',{ seed },[policy],24000,true]))
  data.solo = await play(solo)
  data.complete=true
  save()
  console.log(data.solo.map(r=>[r.ticks,r.players[0].tank,r.players[0].level]))
})
