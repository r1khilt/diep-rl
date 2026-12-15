import {read} from '../../season6/common.js'
import {path} from './game.js'
import {check,report} from './run.js'
import {interval} from '../stats.js'
export function diff(rows,arm,base){
 const games=id=>rows.map(({job,out})=>({...job,result:out[id][0]}))
 return interval(games(arm),games(base),4000,1799995001)
}
if(import.meta.main)for(const id of process.argv.slice(2)){
 const d=read(path(id)),result=check(id,d)
 console.log(id,JSON.stringify(result))
 const keys=Object.keys(result)
 for(const other of keys)if(other!=='Selene')console.log('Selene vs',other,diff(d.rows,'Selene',other))
 for(const k of ['condition','enemy'])for(const x of new Set(d.rows.map(r=>r.job[k]))){
   const rows=d.rows.filter(r=>r.job[k]===x)
   console.log(x,rows.length,keys.map(arm=>report(rows,arm).score))
 }
}

if(import.meta.main&&process.argv.slice(2).includes('duel')){
 const {rows}=read(path('duel'))
 for(const id of Object.keys(rows[0].out)){
   const games=rows.map(({job,out})=>({...job,result:out[id][0]}))
   console.log('Score against Lumen',id,interval(games,null,4000,1799995002))
 }
}
