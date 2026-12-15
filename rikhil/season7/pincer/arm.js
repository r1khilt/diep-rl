// Train on terminal outcomes after a camera-visible decision. Skip repeated
// games when the reference trajectory never reaches the decision.
import assert from 'node:assert/strict'
import {pairs,pool,policy} from './pool.js'
import {configs} from './choice.js'
export const names=['Early','Direct','Clear','Shallow','Cover','Onset']
export const actions=[null,{delay:0,rule:'shield'},{delay:0},{arc:.54},{rule:'follow'},{arc:1.3,end:60}]
export const opening=configs.Early
if(import.meta.main){
  const seed=+(process.argv[2]??1250300000),n=+(process.argv[3]??112),limit=900
  const jobs=pairs(seed,n,'Tidal','standard',limit)
  const rows=jobs.map(({seed,seat})=>({seed,seat,branches:[]}))
  await pool(async(play,usage)=>{
    for(let j=0;j<actions.length;j++){
      const indices=rows.map((r,i)=>i).filter(i=>!j||rows[i].x)
      const games=await play(policy({...opening,arm:{actions,action:j}}),indices.map(i=>jobs[i]))
      games.forEach(({features,hp,result,ticks},i)=>{
        const row=rows[indices[i]]
        if(!j&&features)row.x=features
        assert.deepEqual(features,row.x)
        const margin=hp[0]/138-hp[1]/178
        row.branches.push([result,ticks,+margin.toFixed(5)])
      })
      if(j)for(const r of rows)if(!r.x)r.branches.push(r.branches[0])
      const wins=games.filter(g=>g.result===1).length,losses=games.filter(g=>g.result===-1).length
      console.error(names[j],wins,losses,games.length-wins-losses,usage.ticks)
    }
    console.log(JSON.stringify({seed,n,limit,names,opening,actions,usage,rows}))
  })
}
