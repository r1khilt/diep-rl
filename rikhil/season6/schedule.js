// Negative control. Reuse a different start's decisions from the same seat.
// Keep action timings relative to the first frame, recompute all movement and aim.
import {read,save,count} from './common.js'
import {withPool} from '../season4/pool.js'
const hunt=read('models/hunt.json'),tempo=read('models/tempo.json')
const {results:{Hunt:rows}}=read('dashboard/s6-hunt.json')
await withPool(async(play,usage)=>{
 const games=await play(rows.map(({seed,seat},i)=>{
   const donor=rows[(i+2)%rows.length]
   const policy={...hunt,gate:{...hunt.gate,schedule:donor.intervals}}
   return {kind:'endgame',seed,seat,limit:1500,policies:[policy,tempo]}
 }))
 save('dashboard/s6-schedule.json',{games,usage,summary:count(games)})
 console.log(count(games))
},5)
