import {pool,plan,stats,compact,log} from './pool.js'
import {configs} from './probe.js'
export const base={...configs.Brake,onlyHalf:true}
export const changes={
 Brake:{},Seek:{seek:60},Cross:{cross:.55,minLead:.73,seek:60},
 Clear:{cross:1,focus:.8,priority:.8,drive:1.4,seek:48},
 Fast:{accel:.8,lead:.69,extra:1},Curve:{accel:-.9,lead:.85,extra:.5},Glide:{glide:.3,lead:1.16,extra:1.5},
 Through:{minLead:.62,focus:1.22,priority:.15,seek:52,drive:1.1,cut:1.4},
 Sweep:{drive:1.4,cut:1,shove:.48,focus:1.25,lead:.7,cross:.6,seek:64},
 Cover:{drive:.2,priority:.9,focus:.82,minLead:1.18,seek:50},
 Swerve:{drive:.85,cut:-.3,focus:.96,minLead:.35,priority:.55,seek:85},
 Drift:{drive:.43,cut:1,focus:.91,priority:.23,minLead:.9,drift:1,lead:.81,seek:48},
 Lead:{drive:.8,cut:.5,focus:.94,priority:.85,minLead:.73,drift:.75,lead:.92,accel:.4,seek:60},
 Chase:{drive:3.6,cut:.4,focus:.99,minLead:.95,priority:.4,lead:.65,seek:52},
 Active:{drive:1.8,cut:.2,focus:1.2,priority:.4,minLead:1.12,accel:.15,seek:72},
 Edge:{drive:1.1,cut:1.4,focus:.89,priority:.27,lead:.8,extra:-.3,accel:.66,seek:46}}
export const rate=q=>q.points+.12*q.margin+.06*(q.early-q.paid)+.03*q.fast/q.games
if(import.meta.main){
 const seed=1300030000,n=10,conditions=['far'],enemies=['Quay'],limit=800
 const jobs=plan(seed,n,conditions,enemies,limit)
 await pool(async(play,usage)=>{
  const results={}
  for(const [id,q] of Object.entries({Aurora:null,...changes})){
    const p=q?{...base,...q}:null
    const rows=await play(p,jobs),stats0=stats(rows)
    log(id,stats0)
    results[id]={...stats0,params:p,value:rate(stats0),records:compact(rows)}
  }
  console.log(JSON.stringify({seed,n,conditions,enemies,limit,usage,results}))
 })
}
