// Report challenger outcomes against Tidal separately from cross-play.
// A match's admission does not depend on timeouts or remaining health.
import {read,save} from '../../season6/common.js'
import {compact,expand} from '../ripple/report.js'
import {interval} from '../stats.js'
import {transitions} from '../duelist/diagnose.js'

export function analyze(data,challenger,passive){
 const ids=Object.keys(data.games)
 if(!ids.includes(challenger)||!ids.includes(passive))throw Error('Unknown challenger or control')
 const records=Object.fromEntries(ids.map(id=>[id,expand(data,id)]))
 const compare=filter=>{
   const results={}
   for(const id of ids){
     const rows=records[id].filter(filter)
     if(!rows.length)continue
     const score=[1,-1,0].map(k=>rows.filter(g=>g.result===k).length)
     const seed=data.tasks[0].seed
     results[id]={score,points:interval(rows,null,4000,seed)}
     if(id!==challenger)results[id].delta=transitions(records[challenger].filter(filter),rows,seed)
   }
   return results
 }
 const by=Object.fromEntries(data.tasks.map(({condition,enemy})=>[
   enemy+'/'+condition,compare(g=>g.condition===condition&&g.enemy===enemy)
 ]))
 return {by,tidal:compare(g=>g.enemy==='Tidal'),all:compare(()=>true)}
}
if(import.meta.main){
 const [name='undertow-screen',challenger='Stone',passive=challenger+'Still']=process.argv.slice(2)
 if(!/^undertow[\w.-]+$/.test(name))throw Error('Invalid result file')
 const raw=read('runs/s7/'+name+'.json')
 const data=compact(raw)
 const result=analyze(data,challenger,passive)
 for(const [k,s] of Object.entries({...result.by,Tidal:result.tidal})){
   if(!s[challenger])continue
   console.log(k,s[challenger].score,s[challenger].points,'vs passive',s[passive].delta.points)
 }
 save('runs/s7/'+name+'-compact.json',data)
}
