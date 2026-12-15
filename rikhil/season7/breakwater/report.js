// Expand the exact seat pairs. Resample entire starts within each opponent
// and condition so the balance of opponents is fixed in every bootstrap.
import {read,save} from '../../season6/common.js'
import {compact,expand} from '../ripple/report.js'
import {interval} from '../stats.js'
import {transitions} from '../duelist/diagnose.js'

export function summarizePanel(data,id){
 const ids=Object.keys(data.games)
 if(!ids.includes(id))throw Error('Unknown policy')
 const rows=Object.fromEntries(ids.map(k=>[k,expand(data,k).map(r=>({...r,condition:r.enemy+'/'+r.condition}))]))
 const seed=data.tasks[0].seed
 const compare=key=>{
   const selected=k=>rows[k].filter(r=>key==='all'||r.condition===key)
   const focus=selected(id)
   const scores={},diff={}
   for(const k of ids){
     const a=selected(k)
     scores[k]=[1,-1,0].map(result=>a.filter(g=>g.result===result).length)
     if(k!==id)diff[k]=transitions(focus,a,seed)
   }
   return {scores,points:interval(focus,null,4000,seed),diff}
 }
 return Object.fromEntries(['all',...new Set(rows[id].map(g=>g.condition))].map(k=>[k,compare(k)]))
}

if(import.meta.main){
 const [name='breakwater-confirm',id='Safe']=process.argv.slice(2)
 if(!/^breakwater-[\w.-]+$/.test(name))throw Error('Invalid report name')
 const raw=read('runs/s7/'+name+'.json')
 if(raw.phase&&raw.phase!=='complete')throw Error('Incomplete search')
 const data=compact(raw)
 const result=summarizePanel(data,id)
 for(const [k,r] of Object.entries(result)){
   console.log(k,r.scores,r.points)
   for(const [ref,delta] of Object.entries(r.diff))console.log('vs',ref,delta.points)
 }
 save('runs/s7/'+name+'-compact.json',data)
}
