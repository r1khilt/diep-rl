import assert from 'node:assert/strict'
import {pairs,pool,policy} from './pool.js'
import {configs} from './choice.js'
export const ids=['Quay','Wind','Early','Escape','Screen','Wait']
if(import.meta.main){
  const seed=+(process.argv[2]??1250100000),n=+(process.argv[3]??128),limit=850
  const jobs=pairs(seed,n,'Tidal','standard',limit)
  const rows=jobs.map(({seed,seat})=>({seed,seat,branches:[]}))
  await pool(async(play,usage)=>{
    for(const id of ids){
      const games=await play(policy(configs[id]??{until:0}),jobs)
      games.forEach(({features,hp,result,ticks},i)=>{
        const row=rows[i]
        if(features)row.x??=features
        assert.deepEqual(features,row.x)
        const margin=hp[0]/138-hp[1]/178
        row.branches.push([result,ticks,+margin.toFixed(5)])
      })
      const wins=games.filter(g=>g.result===1).length,losses=games.filter(g=>g.result===-1).length
      console.error(id,wins,losses,games.length-wins-losses,usage.ticks)
    }
    console.log(JSON.stringify({seed,n,limit,ids,usage,rows}))
  })
}
