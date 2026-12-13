import {withPool} from '../season4/pool.js'
import {read,save,count} from './common.js'
import {rng} from '../sim/engine.js'
const trap=read('models/trap.json'),tempo=read('models/tempo.json'),pivot=read('models/pivot.json')
const rand=rng(14000000),history=[]
const explorer=collect=>({...trap,horizon:{seed:Math.floor(rand()*4294967296),collect,explore:true}})
await withPool(async(play,usage)=>{
 for(let b=0;b<48;b++){
  const jobs=Array.from({length:50},(_,i)=>({kind:'endgame',seed:14000000+50*b+i,seat:(i+b)%2,
    policies:[explorer(true),i%5===0?explorer(false):i%5===1?pivot:tempo],limit:1500}))
  const games=await play(jobs)
  save('runs/horizon/'+b+'.json',games)
  history.push({...count(games),choices:games.reduce((n,r)=>n+r.decisions.length,0)})
  save('dashboard/s6-horizon.json',{history,usage,stage:b===47?'Data ready':'Self-play',updated:Date.now()})
 }
},1)
