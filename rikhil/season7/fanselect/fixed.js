import {withPool} from '../../season4/pool.js'
import {fixed,Wild,playPanel} from './arena.js'
await withPool(async(play,usage)=>{
  const {summary}=await playPanel(play,{Wild,...fixed},1210020000,5,880,['Squall','Cover'])
  console.log(JSON.stringify({...summary,usage}))
},3)
