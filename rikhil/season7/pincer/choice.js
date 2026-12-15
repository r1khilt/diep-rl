import {pool,pairs,policy,summary} from './pool.js'
import {pilots} from './roster.js'
export const configs={
  Quay:null,Early:{until:30,axis:'y',shove:5},
  Screen:{start:75,shove:3,ceiling:1,sweep:.7,cross:.2},Wait:{start:120,axis:'y',cross:.1},
  Short:{until:16,shove:5,axis:'y',sweep:1.1,trust:0},Dwell:{start:80,sweep:2,shove:1,trust:1},
  Wind:{until:25,axis:'x',shove:3,sweep:3,trust:0},Escape:{until:45,axis:'x',shove:6,cross:.1},
  Push:{until:36,axis:'y',shove:3,avoid:.5,ceiling:3,trust:0},
  Sail:{start:45,axis:'x',shove:1,sweep:1,cross:.1,avoid:2}
}
if(import.meta.main){
  const seed=1250020000,n=20,limit=750
  await pool(async(play,usage)=>{
    const results={}
    for(const [id,p] of Object.entries(configs)){
      const q=summary(await play(p?policy(p):pilots.Quay,pairs(seed,n,'Tidal','standard',limit)))
      console.error(id,q.w,q.l,q.d,Math.round(q.margin*100),Math.round(q.band*100))
      results[id]=q
    }
    console.log(JSON.stringify({seed,n,limit,configs,usage,results}))
  })
}
