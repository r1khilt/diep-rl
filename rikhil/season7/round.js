import {opponents,tournament,ranking} from './league.js'
import {withPool} from '../season4/pool.js'
import {save} from '../season6/common.js'
const names=['Hybrid','Annihilator','Destroyer','Spread','Factory','Penta','Tempo','Fusion','Ranger','Gunner','Overlord','Fighter','Ram','Rocketeer','Spike','Triplet','Sprayer','Booster']
const roster=Object.fromEntries(names.map(x=>[x,opponents[x]]))
await withPool(async(play,usage)=>{
  await tournament(play,roster,21010000,12,['standard','arena','lag'],1500,rows=>{
    const ranks=ranking(rows)
    save('runs/s7/round.json',{usage,rows,ranks})
    console.log(usage.jobs,usage.ticks,Math.round(usage.ms/1000),'s',ranks.slice(0,5).map(x=>[x.name,x.points.toFixed(3)]))
  })
},16)
