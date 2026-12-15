import {pool,pairs,policy,summary} from './pool.js'
import {pilots} from './roster.js'
const seed=1250010000,n=8,limit=740
const configs={Near:{},Vertical:{axis:'y'},Wide:{axis:'x'},Short:{until:55},Late:{start:64},
  Dodge:{trust:0,avoid:10,sweep:1.5},Line:{axis:'y',avoid:1,trust:0,shove:4,ceiling:2},
  Broad:{axis:'x',shove:3,cross:.2},Soft:{trust:2},Early:{until:30,axis:'y',shove:5},
  Screen:{start:75,shove:3,ceiling:1,sweep:.7,cross:.2},Wait:{start:120,axis:'y',cross:.1}}
await pool(async(play,usage)=>{
  const results={}
  for(const [id,player] of Object.entries({Quay:pilots.Quay,...Object.fromEntries(Object.entries(configs).map(([k,p])=>[k,policy(p)]))})){
    const q=summary(await play(player,pairs(seed,n,'Tidal','standard',limit)))
    console.error(id,q.w,q.l,q.d,Math.round(q.margin*100),Math.round(q.band*100),Math.round(q.active*100))
    results[id]=q
  }
  console.log(JSON.stringify({seed,n,limit,configs,usage,results}))
})
