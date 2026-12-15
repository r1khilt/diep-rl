import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {run,analyze,tasks} from '../polar/away.js'
import {table} from '../polar/paired.js'
import {digest} from '../matched.js'
import {rivals} from '../gust/recipe.js'
import {Rapid5} from '../sundial/speed.js'
import {Arc} from './release.js'

const fresh=rivals(['Rocketeer'],2131800000,8)
const others=rivals(['Hunter','Predator','AutoGunner','Destroyer','Hybrid','Annihilator','GunnerTrapper','Skimmer'],2131810000)
const original=read('season7/wild/first-wave.json').roster[55]
const seen=new Set([digest(original)])
for(const p of Object.values(fresh)){assert.ok(!seen.has(digest(p)));seen.add(digest(p))}
const make=(seed,n,bench)=>({seed,n,limit:2250,bench,players:{Rapid5,Arc}})
export const schedules={
  sibling:make(2131000000,16,{Original:original,...fresh}),
  other:make(2131100000,6,others),
  repeat:make(2131200000,32,rivals(['Rocketeer'],2131820000,12))
}
const path=k=>'season7/arc/'+k+'.json'
export function unpack(k,mode,q=read(path(k))){
  assert.ok(['native','settled'].includes(mode))
  const c=schedules[k]
  analyze(q,c)
  const plans=tasks(c),games={}
  for(const [id,rows] of Object.entries(q.records)){
    games[id]=plans.map(({condition,seed,seat,enemy},i)=>{
      const [result,ticks]=rows[i]
      return {enemy,seed,seat,condition,tank:c.bench[enemy].build.tank,result,ticks}
    }).filter(x=>x.condition===mode)
  }
  return {spec:{...c,conditions:[mode]},games}
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  assert.ok(['run','report','save'].includes(op)&&keys.length)
  for(const k of keys){
    assert.ok(Object.hasOwn(schedules,k))
    const name='arc-'+k,raw='runs/s7/'+name+'.json',c=schedules[k]
    if(op==='run')assert.ok(!existsSync(file(raw)))
    const q=op==='run'?await run(c,name):read(op==='save'?raw:path(k))
    const v=analyze(q,c)
    console.log(k,q.usage,v.Rapid5,v.Arc)
    for(const mode of ['native','settled']){
      const {games:g}=unpack(k,mode,q)
      const {base:b,after:a,delta:d,grid,tickChanges}=table(g.Arc,g.Rapid5,c.seed,false)
      console.log(mode,b.w,b.l,b.d,a.w,a.l,a.d,...[b.mean,a.mean,d.mean,d.lo,d.hi].map(x=>(x*100).toFixed(3)),tickChanges,JSON.stringify(grid))
    }
    if(op!=='report')save(path(k),q)
  }
}
