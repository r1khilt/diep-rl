import {pool,plan,stats,compact,log} from './pool.js'
export const configs={
 Aurora:null,Clock:{},Body:{lead:.52,extra:.35},Screen:{focus:.77},Clear:{focus:1.4},
 Slow:{lead:.3,extra:-.3},Lead:{lead:.9,extra:1},Cut:{drive:2,cut:.75},Direct:{drive:3,cut:0,shove:0},
 Charge:{drive:4,moveOnly:true,end:78},Burst:{drive:2.5,lead:.4,end:72},Soon:{drive:3,lead:.86,end:102,focus:.53},
 Narrow:{drive:2,cut:1.4,focus:.87,stack:1.06},Brake:{drive:.65,cut:.35,focus:1,lead:.65,extra:.6},
 Offset:{stack:1.05,lead:.76,focus:.7},Sweep:{stack:.93,drive:2,shove:.45,lead:.78,extra:1.5}}
if(import.meta.main){
 const seed=1300010000,n=3,conditions=['double','far','stride','standard'],enemies=['Quay'],limit=690
 const jobs=plan(seed,n,conditions,enemies,limit)
 await pool(async(play,usage)=>{
  const results={}
  for(const [id,p] of Object.entries(configs)){
    const rows=await play(p,jobs),q=stats(rows)
    log(id,q)
    results[id]={...q,records:compact(rows)}
  }
  console.log(JSON.stringify({seed,n,conditions,enemies,limit,configs,usage,results}))
 })
}
