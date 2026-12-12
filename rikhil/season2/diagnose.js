import { progressionWorker } from '../sim/episode.js'
import { createPenta } from '../duel/progression.js'
import { readFileSync } from 'node:fs'
const make=progressionWorker()
for (const seed of [65002,65003,65001]) {
  const sim=make({seed}), bot=createPenta(JSON.parse(readFileSync('models/penta.json')))
  let [f]=sim.observe()
  let hp=1,prev=0
  console.time(String(seed))
  for(let i=1;i<=8000;i++) {
    const act=bot(f)
    ;[f]=sim.step([act])
    if(f.healthFraction<hp-.04||i%500===0||!f.alive) {
      const nearest=f.entities.filter(o=>o.color>=7&&o.color<=11).sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y))[0]
      console.log(seed,i,f.level,f.score,f.healthFraction, f.gridX,f.gridY,act.dx,act.dy,nearest?.color,nearest?.x,nearest?.y)
    }
    hp=f.healthFraction
    if(!f.alive) break
  }
  console.timeEnd(String(seed))
}
