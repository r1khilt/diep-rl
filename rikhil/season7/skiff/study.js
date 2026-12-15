// Match recurrent tactical choices with frozen steering and the underlying
// pilot on the same layouts. A comparison never supplies rival identity.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {modes} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {plan,verify,evaluate} from '../gust/evaluate.js'
import {pack} from '../gust/study.js'
import {Variable} from '../sirocco/extension.js'
import {bench,fresh,broader,Speed5,Move1} from './recipe.js'
import {entireField} from '../sextant/panel.js'
import {config,load} from './data.js'
const {Factory,...unrelated}=entireField
const design=(seed,n,pilot,bench,conditions=Object.keys(modes),limit=1500)=>({
  kind:'evaluation',adapter:'skiff',stride:32,seed,n,pilot,bench,conditions,limit
})
export const panels={
  dev:design(1985010000,6,Variable,bench,['center','physics','half','burst'],1200),
  transfer:design(1985100000,4,Speed5,fresh,['open','short','near','loss','uneven']),
  steady:design(1985200000,12,Variable,broader),
  armored:design(1985300000,12,Speed5,broader),
  moved:design(1985400000,12,Move1,broader),
  changed:design(1985500000,10,Variable,fresh),
  altered:design(1985600000,10,Speed5,fresh),
  control:design(1985700000,2,Variable,unrelated,['center','half','jitter','burst'])
}
export function setup(stage,id,arms=load(stage).arms){
  assert.ok(Object.hasOwn(panels,id))
  const c=panels[id],control=constant=>({stride:c.stride,constant})
  const {DoubleQ,MC}=arms
  if(['transfer','changed','altered','control'].includes(id)){
    const old=new Set(Object.values(config(stage).bench).map(digest))
    for(const w of Object.values(c.bench))assert.ok(!old.has(digest(w)))
  }
  const players={Pilot:control(0),Press:control(2),Dash:control(3),Chase:control(8),
    MC,DoubleQ,Greedy:{...DoubleQ,margin:0},Guarded:{...DoubleQ,margin:.12}}
  return {...c,players}
}
export const actor=(c,k)=>k==='Pilot'?c.pilot:{...c.pilot,skiff:c.players[k]}
export const path=(stage,id)=>'season7/skiff/'+stage+'-'+id+'.json'
export function report(c,p){
  const r=verify(c,p),out={}
  for(const [name,games] of Object.entries(r)){
    out[name]={...table(games,r.Pilot,c.seed,false),changes:games.filter(g=>g.changes).length}
  }
  out['DoubleQ vs Press']=table(r.DoubleQ,r.Press,c.seed,false)
  return out
}
if(import.meta.main){
  const [op,stage,...items]=process.argv.slice(2)
  assert.ok(['show','pack','run','save','report'].includes(op))
  const first=op==='pack'?+items.shift():0
  assert.ok(items.length)
  for(const [i,id] of items.entries()){
    const c=setup(stage,id),raw='runs/s7/gust-test-'+stage+'-'+id+'.json'
    console.log(stage,id,plan(c).length*Object.keys(c.players).length,digest(c))
    if(op==='show')continue
    if(op==='pack'){pack(stage,id,first+i,c);continue}
    if(op==='run')assert.ok(!existsSync(file(raw)))
    const p=op==='run'?await evaluate(c,raw):read(op==='save'?raw:path(stage,id))
    const summary=report(c,p)
    if(op!=='report')save(path(stage,id),p)
    console.log(p.usage)
    for(const [k,{after:a,delta:d,changes}] of Object.entries(summary))
      console.log(k,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),changes??'')
  }
}
