// Each mirror seed is one distinct game. Longer horizons are diagnostic only.
import {withPool} from '../season4/pool.js'
import {save,read,report} from './common.js'
const tempo=read('models/tempo.json')
const rows=[]
await withPool(async(play,usage)=>{
  const status=()=>report('Long mirror audit',usage,{target:64,review:true,counter:true})
  status()
  for(let j=0;j<8;j++){
    rows.push(...await play(Array.from({length:8},(_,i)=>({kind:'endgame',policies:[tempo,tempo],
      seed:9200000+j*8+i,seat:0,limit:15000}))))
    status()
  }
  const curve=[30,60,120,180,300,450,600].map(s=>({seconds:s,kos:rows.filter(r=>r.result&&r.ticks<=25*s).length}))
  console.log(curve)
  save('dashboard/s6-long.json',{rows,curve,usage})
  report('Mirror audit complete',{...usage,workers:0},{review:true,counter:true,finished:true,long:true})
},5)
