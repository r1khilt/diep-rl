import {pool,pairs,policy,summary} from './pool.js'
import {pilots} from './roster.js'
const aligned=process.argv[2]==='aligned'
const seed=aligned?1250210000:1250200000,n=aligned?20:12,limit=750
const actions=aligned?{Direct:{delay:0,rule:'shield'},Shallow:{delay:0,arc:.54},Cover:{delay:0,rule:'follow'},Clear:{delay:0},
  Fan:{delay:0,arc:1.45},Onset:{delay:0,arc:1.3,end:60},Alt:{delay:0,rule:'alternate',arc:1.2},
  Follow:{delay:0,rule:'follow',arc:.56},Edge:{delay:0,gate:.3,arc:1.5}}:{Guard:{rule:'shield'},LeftRight:{rule:'alternate',arc:1.45},Guarded:{gate:.5},
  Clear:{},Cover:{rule:'follow'},Fan:{arc:1.45},Onset:{arc:1.3,end:60},Shallow:{arc:.54},Fast:{delay:1},Early:{delay:3}}
await pool(async(play,usage)=>{
  const results={}
  for(const [id,q] of Object.entries({Quay:null,...actions})){
    const player=q?policy({launch:q,until:0}):pilots.Quay
    const r=summary(await play(player,pairs(seed,n,'Tidal','standard',limit)))
    console.error(id,r.w,r.l,r.d,Math.round(r.margin*100))
    results[id]=r
  }
  console.log(JSON.stringify({seed,n,limit,actions,usage,results}))
})
