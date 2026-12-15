// Freeze the best two-tick qualification entry for a transfer test.
// Keep the original five-opponent Gyre confirmation untouched.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {experiment} from '../polar/experiment.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {Variable} from '../sirocco/extension.js'
import {Haven2} from '../sirocco/recipe.js'
import {trainingLines} from '../sundial/pressure.js'
import {Rapid5,Rapid7,equip} from '../sundial/speed.js'
import {choice,finalists} from './selection.js'
import {selected as regular,Gyre,gear,panels as existing} from './cross.js'
import {bench,hold,conditions} from './recipe.js'
import {compose} from './genome.js'
export const qualified=choice('train','half',read('season7/gyre/trainhalf.json'))
assert.equal(qualified.id,'Fixed0')
assert.ok(!qualified.gene.net)
const {Dynamic0,Fixed2}=finalists('train','half')
export const pair=(g=qualified.gene)=>compose(Variable,[regular.gene,g])
export const Dual5=equip(pair(),5),Dual7=equip(pair(),7)
const Dynamic5=equip(pair(Dynamic0),5),Next5=equip(pair(Fixed2),5)
const pilots={Rapid5,Dual5,Rapid7,Dual7}
const pool=existing.gearpool.bench
const league=Object.fromEntries(Object.entries(trainingLines()).filter(([,w])=>w.build.tank===42))
const archive=new Set([...Object.values(bench),...Object.values(hold)].map(digest))
for(const w of [...Object.values(pool),...Object.values(league)])assert.ok(!archive.has(digest(w)))
const make=(seed,n,bench,players=pilots,settings=conditions.half)=>({seed,n,bench,players,conditions:settings,limit:1500})
const compact={Haven2,Rapid5,Gyre,Slow:gear(Variable,4),Mobile:gear(Variable,6,1)}
export const panels={
  halves:make(1768100000,4,compact),
  rivalhalf:make(1768200000,18,pool),
  trainedhalf:make(1768300000,12,league),
  nexthalf:make(1768400000,12,pool,{Rapid5,Dual5,Dynamic5,Next5}),
  pairedcontrol:make(1768500000,6,compact,{Gyre5:equip(Gyre,5),Dual5},[...conditions.regular,...conditions.gaps])
}
if(import.meta.main){
  if(process.argv[2]==='report')for(const k of process.argv.slice(3)){
    const c=panels[k],p=read('season7/gyre/'+k+'.json'),g=check(c,p)
    for(const [id,r] of Object.entries(g)){
      const b=g[id.endsWith('7')?'Rapid7':'Rapid5']??g.Gyre5
      const {after:a,delta:d,grid}=table(r,b,c.seed,false)
      console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(x*100).toFixed(3)),JSON.stringify(grid))
    }
  }
  else await experiment('gyre',panels)
}
