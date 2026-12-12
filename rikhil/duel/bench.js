// Independent style checks. These parameter sets were not included in training.
import { readFileSync, writeFileSync } from 'node:fs'
import { duelWorker } from '../sim/episode.js'
import { match } from './match.js'
const make = duelWorker()
const { combat } = JSON.parse(readFileSync('models/penta.json'))
const styles = {
  rush: { range: 90, pressure: 2, orbit: .2, lead: .9, dodge: .7 },
  kite: { range: 520, pressure: 1.2, orbit: -1, period: 80, lead: 1, dodge: 3 }
}
const results = {}
for (const [name, opponent] of Object.entries(styles)) {
  const games = []
  for (let seed = 71000; seed < 71004; seed++) {
    for (const seat of [0,1]) {
      const pair = seat ? [opponent, combat] : [combat, opponent]
      const {kill,ticks} = match(make, ...pair, seed, seed%2===1, 900)
      games.push({seed,seat,ticks,result:seat ? -kill : kill})
    }
  }
  results[name] = {opponent,games}
  console.log(name,games.map(g=>g.result))
}
writeFileSync('models/styles.json', JSON.stringify(results,null,2))
