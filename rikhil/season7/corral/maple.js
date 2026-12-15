import {pool,panel,compact,stats,log} from './pool.js'
import {controls} from './roster.js'
import {wide,fast} from './wide.js'
export const core=(p={},stats=controls.Maple.build.stats)=>({...controls.Maple,build:{tank:12,stats},corral:{...wide,...p}})
export const charge={depth:590,arc:.78,count:7,brake:7,commit:52,due:135,lead:4,anticipate:.38}
export const choices={
 Maple:controls.Maple,Wide:core(),Charge:core(charge),Firm:core({...charge,extend:210}),
 Correct:core({...charge,drift:7,extend:80}),Dense:core({...charge,count:8,pack:118,depth:650}),
 Fast:core(charge,fast),FastWide:core(wide,fast),Flash:core({...charge,depth:455,pack:195,count:6}),
 Over:core({...charge,depth:720,arc:.48,brake:3.4,lead:9}),
 Veer:core({...charge,twist:75,drift:2.7}),Cover:core({...charge,fallbackNear:495}),
 Health:core(charge,[0,5,7,7,7,0,7,0]),Active:core(charge,[5,7,7,7,7,0,0,0]),
 Cross:core({...charge,arc:1.25,depth:460,due:120,pack:185})}
if(import.meta.main){
  const seed=1290050000,n=3,conditions=['lag','third'],limit=870
  const jobs=panel(seed,n,conditions,['Northstar'],limit)
  await pool(async(play,usage)=>{
    const results={}
    for(const [id,model] of Object.entries(choices)){
      const rows=await play(model,jobs),q=stats(rows)
      log(id,q)
      results[id]={...q,records:compact(rows)}
    }
    console.log(JSON.stringify({seed,n,conditions,limit,usage,results}))
  })
}
