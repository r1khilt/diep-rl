// Compare on fresh starts, then lock one restart per model family
// before facing a separate pilot roster. No validation score is backfed.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {check,plan} from '../polar/bench.js'
import {experiment} from '../polar/experiment.js'
import {table} from '../polar/paired.js'
import {Gyre,gear} from '../gyre/cross.js'
import {conditions} from '../gyre/recipe.js'
import {Haven2} from '../sirocco/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {Windrose} from '../windrose/recipe.js'
import {families,attach} from './policy.js'
import {bench,load,stages} from './recipe.js'

const first=id=>id[0].toUpperCase()+id.slice(1)
export const hold={Haven2,Plain:gear(Windrose,1),Tough:gear(Haven2,3),Balanced:gear(Haven2,5),
  Swift:gear(Variable,6),Quick:gear(Variable,5,2),Mobile:gear(Gyre,4,1),Vital:gear(Variable,3,0,1)}
const prev=new Set(Object.values(bench).map(digest))
for(const w of Object.values(hold))assert.ok(!prev.has(digest(w)))
function entrants(stage,source=load){
  assert.ok(['pilot','train','scale'].includes(stage))
  const players={Variable,Gyre}
  for(let i=0;i<stages[stage].repeats*families.length;i++){
    const gene=source(stage,i)
    assert.equal(gene.id,families[i%families.length])
    players[first(gene.id)+Math.floor(i/families.length)]=attach(Gyre,gene)
  }
  return players
}
const seed=stage=>({pilot:2027000000,train:2027200000,scale:2027400000})[stage]
export function qualify(stage,source=load){
  const players=entrants(stage,source)
  return {seed:seed(stage),n:stage==='pilot'?2:8,limit:1500,bench,players,conditions:conditions.regular}
}
export function select(stage,c,q){
  const games=check(c,q)
  const score=id=>games[id].reduce((a,g)=>a+(g.result+1)*.5,0)/games[id].length
  const picked={}
  for(const id of families){
    const names=Array.from({length:stages[stage].repeats},(_,j)=>first(id)+j)
    picked[first(id)]=names.sort((a,b)=>score(b)-score(a))[0]
  }
  return picked
}
export function confirmation(stage){
  const c=qualify(stage),selected=select(stage,c,read('season7/veer/'+stage+'.json'))
  const players={Variable,Gyre}
  for(const [id,k] of Object.entries(selected))players[id]=c.players[k]
  const gene=players.Memory.prismarc.experts.Gyreregular.breakwater.veer
  // Keep trained weights fixed when removing a signal. The independently
  // trained Blind and Instant arms test the cost of never having it.
  players.NoSpeed=attach(Gyre,{...gene,id:'blind'})
  players.NoState=attach(Gyre,{...gene,id:'instant'})
  return {seed:seed(stage)+100000,n:stage==='pilot'?4:28,bench:hold,players,limit:1500,conditions:conditions.regular}
}
export function spec(key){
  assert.match(key,/^(pilot|train|scale)(hold)?$/)
  return key.endsWith('hold')?confirmation(key.slice(0,-4)):qualify(key)
}
export function report(c,q){
  const rows=check(c,q)
  return Object.fromEntries(Object.entries(rows).map(([id,v])=>[id,table(v,rows.Gyre,c.seed,false)]))
}
if(import.meta.main){
  const [op,...args]=process.argv.slice(2)
  const keys=op==='pack'?args.slice(1):args
  const panels=Object.fromEntries(keys.map(k=>[k,spec(k)]))
  if(op==='report'){
    for(const [k,c] of Object.entries(panels)){
      const q=read('season7/veer/'+k+'.json')
      console.log(k,plan(c).length,q.usage)
      for(const [id,{after:a,delta:d}] of Object.entries(report(c,q)))
        console.log(id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(x*100).toFixed(3)))
    }
  }else await experiment('veer',panels)
}
