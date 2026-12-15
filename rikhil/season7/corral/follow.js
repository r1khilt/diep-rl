// Independent, exploratory follow-up. With the duel model held fixed,
// compare late engagement against both component policies on new starts.
import {pool,panel,compact,stats,log} from './pool.js'
import {choices,switcher} from './late.js'
import {report} from './confirm.js'
import {read} from '../../season6/common.js'
export const seed=1290800000,n=16,limit=1500
export function summarize(rows){
  return {totals:Object.fromEntries(Object.entries(rows).map(([id,games])=>[id,{...stats(games),records:compact(games)}])),
    vsMaple:report(rows.Switch,rows.Maple),vsCorral:report(rows.Switch,rows.Corral)}
}
if(import.meta.main){
  const jobs=panel(seed,n,['third'],['Northstar'],limit)
  const {selected}=read('season7/corral/late.json')
  const models={Maple:switcher(null),Corral:switcher({}),Switch:switcher(choices[selected])}
  if(process.argv[2]==='model')console.log(JSON.stringify(models.Switch))
  else await pool(async(play,usage)=>{
    const rows={}
    for(const [id,model] of Object.entries(models)){
      const matches=rows[id]=await play(model,jobs)
      log(id,stats(matches))
    }
    const data=summarize(rows)
    console.log(JSON.stringify({seed,n,limit,usage,selected,...data}))
  })
}
