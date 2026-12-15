import {read} from '../../season6/common.js'
import {pool,stats,log,compact} from './pool.js'
import {interval} from '../stats.js'
import {jobs} from './select.js'
export const selected=read('season7/bastion/local.json').bastion
export const arms={Bastion:selected,Legacy:{...selected,legacy:true},NoMinions:{...selected,focus:0},
 NoDrive:{...selected,drive:0},NoSearch:{...selected,seek:0},Late:{...selected,start:80},Opening:{...selected,end:80}}
export const spec={seed:1300500000,n:12,conditions:['double','stride','far'],enemies:['Quay']}
export const limit=1500
export function summary(rows,base){
  const byMode={}
  for(const mode of spec.conditions){
    const x=rows.filter(g=>g.condition===mode),y=base.filter(g=>g.condition===mode)
    byMode[mode]={stats:stats(x),delta:interval(x,y)}
  }
  return {...stats(rows),delta:interval(rows,base),byMode,records:compact(rows)}
}
if(import.meta.main){
 const schedule=jobs(spec,limit)
 await pool(async(play,usage)=>{
  const results={}
  let base
  for(const [id,p] of Object.entries(arms)){
    const rows=await play(p,schedule)
    base??=rows
    results[id]=summary(rows,base)
    log(id,results[id])
    console.error(results[id].delta)
  }
  console.log(JSON.stringify({spec,limit,usage,results}))
 })
}
