import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {table} from '../polar/paired.js'
import {plan,evaluate,verify as check} from '../gust/evaluate.js'
import {pack} from '../gust/study.js'
import {rivals,focus,extra} from '../gust/recipe.js'
import {Windrose} from '../windrose/recipe.js'
import {cases as mirrors} from '../knot/study.js'
import {player,allocation} from '../ballast/recipe.js'
import {verify} from './archive.js'

const pilot=player(allocation(5))
const skills=['Twin','PentaShot','Triplet','MachineGun']
const situations=['half','open','jitter','loss','burst']
const wide=[...skills,'TripleTwin','FlankGuard','TwinFlank','Auto5','Gunner','Annihilator','Rocketeer','Sprayer']
const trim=(seed,n,bench,conditions=situations)=>({kind:'evaluation',adapter:'trim',pilot,stride:96,
  seed,n,bench,conditions,limit:1500})
const gust=(seed,n,bench)=>({kind:'evaluation',pilot:Windrose,stride:56,seed,n,bench,
  conditions:['jitter','burst','storm','fog','gust','wake','crest','haze'],limit:1500})
const small=trim(1786700000,3,rivals(skills,1788330000,1))
const study=trim(1786800000,6,rivals(wide,1788340000,2),[...situations,'near','physics','uneven'])
export const cases={
  trim:{first:small,repeat:study},
  trimlarge:{scale:{...study,seed:1786900000,bench:rivals(wide,1788350000,2)}},
  knot:{first:{...mirrors.transfer,seed:1976000000,n:3},
    repeat:{...mirrors.balanced,seed:1976100000,n:5}},
  knotlarge:{scale:{...mirrors.agile,seed:1976200000,n:6}},
  train:{first:gust(1726000000,3,rivals([...focus,...extra],1728650000,1)),
    repeat:gust(1726100000,6,rivals([...focus,...extra],1728670000,2))}
}
export function setup(stage,id){
  assert.ok(Object.hasOwn(cases,stage)&&Object.hasOwn(cases[stage],id))
  const c=cases[stage][id],{arms}=verify(stage)
  const players={Pilot:{stride:c.stride,constant:0}}
  if(stage==='train')players.Align={stride:c.stride,constant:1}
  return {...c,players:{...players,...arms}}
}
// Use the same deployment registry as ordinary duels. The evaluation
// wrapper additionally records how many commands actually changed.
export function actor(c,key){
  assert.ok(Object.hasOwn(c.players,key))
  return key==='Pilot'?c.pilot:{...c.pilot,[c.adapter??'gust']:c.players[key]}
}
export function report(c,p){
  const rows=check(c,p),out={}
  for(const [name,values] of Object.entries(rows)){
    const summary=table(values,rows.Pilot,c.seed,false)
    out[name]={...summary,changedGames:values.filter(v=>v.changes).length}
  }
  for(const [a,b] of [['IQL','Clone'],['IQL','DoubleQ'],['Ratio','DoubleQ'],['Limited','DoubleQ']])
    out[a+' vs '+b]=table(rows[a],rows[b],c.seed,false)
  return out
}
export const path=(stage,id)=>'season7/expectile/'+stage+'-'+id+'.json'
if(import.meta.main){
  const [op,stage,...items]=process.argv.slice(2)
  assert.ok(['run','show','pack','save','report'].includes(op))
  const n=op==='pack'?+items.shift():0
  assert.ok(items.length)
  for(const [i,id] of items.entries()){
    const c=setup(stage,id),key='iql'+id
    console.log(stage,id,plan(c).length*Object.keys(c.players).length,digest(c))
    if(op==='show')continue
    if(op==='pack'){pack(stage,key,n+i,c);continue}
    const local='runs/s7/gust-test-'+stage+'-'+key+'.json'
    if(op==='run')assert.ok(!existsSync(file(local)))
    const p=op==='run'?await evaluate(c,local):read(op==='save'?local:path(stage,id))
    const result=report(c,p)
    if(op!=='report')save(path(stage,id),p)
    console.log(p.usage)
    for(const [name,{after:a,delta:d,changedGames}] of Object.entries(result))
      console.log(name,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),changedGames??'')
  }
}
