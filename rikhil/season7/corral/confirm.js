import {pool,panel,compact,stats,log} from './pool.js'
import {controls,bench} from './roster.js'
import {core} from './maple.js'
import {interval} from '../stats.js'
import {read} from '../../season6/common.js'
export const plan={third:[1290200000,16],open:[1290300000,6],slow:[1290400000,6],lag:[1290500000,6]}
export const limit=1500
export function report(a,b){
  const map=rows=>rows.map(r=>({...r,result:r.result>0?1:-1}))
  const score=interval(a,b)
  const win=interval(map(a),map(b))
  const pairs={converted:0,regressed:0}
  for(let i=0;i<a.length;i++){
    if(a[i].result===1&&b[i].timeout)pairs.converted++
    if(a[i].result===-1&&b[i].timeout)pairs.regressed++
  }
  return {score,win,...pairs}
}
export function compare(full){
  const results={}
  for(const name of Object.keys(bench)){
    const records={},q={}
    for(const id of ['Maple','Corral']){
      const rows=full[id].filter(r=>r.enemy===name)
      records[id]=rows
      q[id]={...stats(rows),records:compact(rows)}
    }
    results[name]={...q,paired:report(records.Corral,records.Maple)}
  }
  const repeated={}
  for(const id of ['Maple','Corral']){
    const a=results.Intercept[id].records,b=results.Northstar[id].records
    repeated[id]=a.filter((r,i)=>r.every((v,j)=>b[i][j]===v)).length
  }
  return {results,repeated}
}
if(import.meta.main){
  const file=process.argv[2]??'season7/corral/search.json'
  const {selected}=read(file)
  const scale=process.argv[3]==='fresh'
  const starts=+(process.argv[5]??32),seed=+(process.argv[4]??1292000000)
  const cap=+(process.argv[6]??3)
  if(scale&&(!Number.isInteger(starts)||starts<1||!Number.isInteger(cap)||cap<1||cap>128))
    throw Error('Invalid fresh comparison')
  const schedule=scale?Object.fromEntries(Object.keys(plan).map((key,i)=>[key,[seed+i*starts,starts]])):plan
  const models={Maple:controls.Maple,Corral:core({impact:selected})}
  if(process.argv[3]==='model')console.log(JSON.stringify(models.Corral))
  else await pool(async(play,usage)=>{
    const results={}
    for(const [mode,[seed,n]] of Object.entries(schedule)){
      const jobs=panel(seed,n,[mode],Object.keys(bench),limit),full={}
      for(const [id,model] of Object.entries(models)){
        full[id]=await play(model,jobs)
        for(const name of Object.keys(bench))log([mode,name,id].join('/'),stats(full[id].filter(r=>r.enemy===name)))
      }
      results[mode]=compare(full)
    }
    console.log(JSON.stringify({plan:schedule,limit,selected,usage,results}))
  },scale?cap:3)
}
