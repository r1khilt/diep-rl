import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {modes} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {plan,verify,evaluate} from '../gust/evaluate.js'
import {pack} from '../gust/study.js'
import {panels as original} from '../windrose/recipe.js'
import {player,allocation} from '../ballast/recipe.js'
import {small,config,equip,load} from './data.js'

const {Facets,Intercept,Squall,Sextant,Aurora,Equinox,Orbitals,Solstice}=original.mirror.bench
const b=(level,pilot,m=0,r=0)=>player(allocation(level,m,r),{},pilot)
const familiar=small
const rare={Facets,Intercept,Low:b(1,Solstice),Middle:b(4,Squall,1),Fast:b(5,Aurora,1),Regen:b(2,Equinox,0,1)}
const other={Sextant,Aurora,Armored:b(0,Sextant),Anchor:b(1,Intercept,1),Balance:b(2,Facets,1),
  Slow:b(3,Equinox,0,2),Heal:b(4,Orbitals,0,1),Close:b(4,Solstice,2),Solid:b(5,Squall),
  Wide:b(5,Equinox,2),After:b(6,Orbitals,0,1),Early:b(6,Aurora,2)}
const all=Object.keys(modes)
const panel=(seed,n,pilot,bench,conditions=all,limit=1500)=>({
  kind:'evaluation',adapter:'knot',stride:112,seed,n,pilot,bench,conditions,limit
})
export const cases={
  dev:panel(1975010000,4,equip(5),familiar,['center','open','half','burst'],1050),
  transfer:panel(1975100000,4,equip(5),rare,['physics','arena','near','uneven','loss','jitter']),
  balanced:panel(1975200000,8,equip(5),other),
  fast:panel(1975300000,8,equip(7),other),
  changed:panel(1975400000,8,equip(6),other),
  agile:panel(1975500000,8,equip(5,1),other)
}
export function setup(stage,id,params=load(stage).arms){
  assert.ok(Object.hasOwn(cases,id))
  const c=cases[id],train=config(stage)
  const taken=new Set(Object.values(train.bench).map(digest))
  if(id!=='dev')for(const p of Object.values(c.bench))assert.ok(!taken.has(digest(p)))
  const fixed=constant=>({stride:c.stride,constant})
  const {DoubleQ,MC}=params
  const players={Pilot:fixed(0),Guard:fixed(1),Dart:fixed(7),MC,DoubleQ,
    Blind:{...DoubleQ,blind:true},Greedy:{...DoubleQ,margin:0}}
  return {...c,players}
}
export const actor=(c,id)=>id==='Pilot'?c.pilot:{...c.pilot,knot:c.players[id]}
export function report(c,p){
  const rows=verify(c,p),summary={}
  for(const [k,r] of Object.entries(rows)){
    const t=table(r,rows.Pilot,c.seed,false)
    summary[k]={...t,active:r.filter(q=>q.visits>0).length,changedGames:r.filter(q=>q.changes>0).length}
  }
  return {...summary,measured:table(rows.DoubleQ,rows.Blind,c.seed,false)}
}
export const path=(stage,id)=>'season7/knot/'+stage+'-'+id+'.json'
if(import.meta.main){
  const [op,stage,...items]=process.argv.slice(2)
  assert.ok(['show','run','save','pack','report'].includes(op))
  const first=op==='pack'?+items.shift():0
  assert.ok(items.length)
  for(const [i,id] of items.entries()){
    const c=setup(stage,id),out='runs/s7/gust-test-'+stage+'-'+id+'.json'
    console.log(stage,id,plan(c).length*Object.keys(c.players).length,digest(c))
    if(op==='show')continue
    if(op==='pack'){pack(stage,id,first+i,c);continue}
    if(op==='run')assert.ok(!existsSync(file(out)))
    const p=op==='run'?await evaluate(c,out):read(op==='save'?out:path(stage,id))
    const stats=report(c,p)
    if(op!=='report')save(path(stage,id),p)
    console.log(p.usage)
    for(const [k,{after:a,delta:d,active,changedGames}] of Object.entries(stats))
      console.log(k,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),active??'',changedGames??'')
  }
}
