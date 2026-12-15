// Additional explanatory ablation on exactly the confirmation rows.
// No retraining or selection. The normal forecast continues updating.
import assert from 'node:assert/strict'
import {save,read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {interval} from '../stats.js'
import {check} from './run.js'
import {createUndertow} from './index.js'
import {path,held,play} from './game.js'
const config={aim:true,onlyHidden:true}
export function diagnostic(out,confirm){
 assert.equal(out.source,digest(confirm))
 assert.equal(out.results.length,confirm.rows.length)
 const make=key=>confirm.rows.map(({job,out:arms},j)=>({...job,result:key==='Hidden'?out.results[j][0]:arms[key][0]}))
 const b=make('Hidden')
 return Object.fromEntries(['Echo','Vortex','Linear','Hidden'].map(name=>{
   const g=make(name)
   return [name,{score:g.reduce((n,r)=>n+(r.result+1)/2,0)/g.length,vsHidden:interval(g,b,4000,1795590900)}]
 }))
}
if(import.meta.main){
 const confirm=read(path('confirm'))
 check('confirm',confirm)
 if(process.argv[2]==='run'){
   const results=confirm.rows.map(({job})=>{
     const g=play(job,held,(side,pilot)=>createUndertow(config,side,pilot))
     assert.equal(g.active,g.hidden)
     return [g.result,g.ticks,...g.hp,g.active,g.aimed]
   })
   save(path('hidden'),{source:digest(confirm),results})
 }
 console.log(JSON.stringify(diagnostic(read(path('hidden')),confirm)))
}
