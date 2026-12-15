import {pool,panel,compact,stats,log} from './pool.js'
import {controls} from './roster.js'
import {core} from './maple.js'
export const choices={Maple:null,Impact:{},Near:{radius:235},Group:{minimum:3},Far:{radius:670,delay:2},
 Early:{extension:200,delay:6,follow:.42,run:4},Sharp:{width:22,delay:5,concentrate:4},
 Soft:{width:68,delay:3,keep:.3,concentrate:.15},Still:{run:0,follow:0,delay:2},
 Tail:{radius:330,follow:.85,extension:220,arc:55,minimum:2},Sweep:{radius:570,concentrate:2,run:5,follow:.52}}
if(import.meta.main){
  const seed=1290060000,n=3,conditions=['third','lag'],limit=850
  const jobs=panel(seed,n,conditions,['Northstar'],limit)
  await pool(async(play,usage)=>{
    const results={}
    for(const [id,p] of Object.entries(choices)){
      const model=p?core({impact:p}):controls.Maple
      const rows=await play(model,jobs),q=stats(rows)
      log(id,q)
      results[id]={...q,records:compact(rows)}
    }
    console.log(JSON.stringify({seed,n,conditions,limit,usage,choices,results}))
  })
}
