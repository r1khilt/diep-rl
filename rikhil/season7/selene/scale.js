import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {check,run} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {trainingLines} from '../sundial/pressure.js'
import {Lumen} from '../lumen/recipe.js'
import {equip} from './index.js'

export const Vortex=read('models/vortex.json')
export const Selene=equip(Vortex),Press=equip(Vortex,{pressure:true}),Fixed=equip(Vortex,{fixed:true})
export const Layer=equip(Lumen),LayerPress=equip(Lumen,{pressure:true}),LayerMove=equip(Lumen,{pass:true,pressure:true})
export const Direct=equip(Vortex,{direct:true}),Straight=equip(Vortex,{straight:true})
const lines=trainingLines()
const all=Object.fromEntries(Object.entries(lines).filter(([,w])=>w.build.tank===42))
const held=Object.fromEntries(Object.entries(all).filter((_,i)=>i%2===1))
const odd=['lag1','lag3','lag5','lag7','lag9','nearOdd','mid','thin','displaced','longView']
const even=['half','sampled','near','far','lag4','lag6','lag8','lag10','nearEven','longEven','twinDelay']
const make=(seed,n,bench,conditions,players)=>({seed,n,bench,conditions,players,limit:1500})
export const panels={
  rivals:make(1799600000,12,all,odd,{Vortex,Lumen,Selene,Layer,Press,LayerPress}),
  wings:make(1799610000,20,held,odd,{Vortex,Straight,Direct,Fixed,Selene,Press}),
  duel:make(1799620000,28,{Vortex,Lumen,Selene,Layer,Press,LayerPress},odd,{Vortex,Lumen,Selene,Layer,Press,LayerPress,LayerMove}),
  guard:make(1799630000,2,lines,[...even,'burst','uneven','center'],{Vortex,Lumen,Selene,Layer,LayerPress}),
  field:make(1799640000,4,lines,odd,{Vortex,Lumen,Selene,Layer,LayerPress})
}

// Local duel.json and guard.json use a different comparison protocol.
// Prefix every larger panel to keep the original measurements intact.
export const expanded=Object.fromEntries(Object.entries(panels).map(([k,p])=>['large'+k,p]))
export function compare(key,packet=read('season7/selene/large'+key+'.json')){
  assert.ok(Object.hasOwn(panels,key))
  const p=panels[key],g=check(p,packet),base=g.Lumen??g.Vortex
  for(const [name,rows] of Object.entries(g)){
    const {after:a,delta:d}=table(rows,base,p.seed,false)
    console.log(key,name,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  assert.ok(['run','save','report'].includes(op)&&keys.length)
  for(const k of keys){
    assert.ok(Object.hasOwn(panels,k))
    const out='runs/s7/selene-'+k+'.json',dest='season7/selene/large'+k+'.json'
    if(op==='report'){compare(k);continue}
    if(op==='run')assert.ok(!existsSync(file(out)))
    const q=op==='run'?await run(panels[k],out):read(out)
    check(panels[k],q)
    if(existsSync(file(dest)))assert.equal(digest(q),digest(read(dest)))
    else save(dest,q)
    console.log(k,q.usage)
  }
}
