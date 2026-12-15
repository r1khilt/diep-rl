import {withPool} from '../../season4/pool.js'
import {createAgent} from '../../season4/agents.js'
import {player,evaluate} from './arena.js'
const profiles={
  short:{gap:280,lead:.42},
  close:{gap:210,lead:1.02,focus:1,avoid:2},
  broad:{gap:435,lead:.48,sweep:33,turn:46},
  focus:{gap:435,lead:.6,focus:1},
  wide:{gap:620,lead:.24,focus:-1,anticipate:.5},
  coast:{gap:750,lead:.81,turn:32,orbit:.4,vertical:610,strafe:1.9},
  press:{gap:400,lead:.29,extra:-1,orbit:.6,avoid:9,drive:3},
  roll:{gap:515,lead:.95,drift:-31,turn:19,orbit:2.5},
  basic:{},split:{gap:520,lead:.4,sweep:46,pulse:11,margin:37,avoid:12}
}
const seed=1030020000,n=2,limit=630
createAgent(player(),3000)
await withPool(async(play,usage)=>{
  const players={}
  for(const tank of [39,43])for(const move of [0,5])for(const [name,p] of Object.entries(profiles))
    players[tank+'-'+move+'-'+name]=player(tank,move,p)
  const results=(await evaluate(play,players,seed,n,limit)).map(({rows,...r})=>r)
  for(const {id,stats:q,margin} of results)console.error(id,q.w,q.l,q.d,Math.round(margin*100))
  console.log(JSON.stringify({seed,n,limit,usage,results}))
},3)
