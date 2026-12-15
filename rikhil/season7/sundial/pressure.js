// A development gauntlet drawn exclusively from the training league after
// epoch two. Never resolve an external assessment packet or blind fixture.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {source} from '../cohort/archive.js'
import {experiment} from '../polar/experiment.js'
import {modes,check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {digest} from '../matched.js'
import {Haven2} from '../sirocco/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {Sundial} from './recipe.js'
import {Rapid5,Rapid7,Stout,Swift} from './speed.js'
import {School} from '../school/independent.js'
import {gear} from '../gyre/cross.js'

export function trainingLines(){
  const roster=source(3).bank.lines
  assert.equal(roster.length,48)
  assert.equal(new Set(roster.map(x=>digest(x.actor))).size,48)
  return Object.fromEntries(roster.map(({id,actor},i)=>['Line'+String(i+1).padStart(2,'0')+id.replace(/[^a-zA-Z0-9]/g,''),actor]))
}
const opponents=trainingLines()
const byClass=k=>Object.fromEntries(Object.entries(opponents).filter(([,a])=>a.build.tank===k))
const subset=Object.fromEntries(Object.entries(opponents).filter(([,a])=>a.build.tank!==42))
const general={Haven2,Variable,Rapid5,Rapid7,Sundial,Swift,Stout}
const make=(seed,n,bench,players)=>({seed,n,bench,players,limit:1500,conditions:Object.keys(modes)})
export const panels={
  lines:make(2004100000,5,subset,general),
  peers:make(2004200000,5,byClass(42),general),
  factories:make(2004300000,16,{...byClass(52),School},{Haven2,Five:gear(Haven2,5),Rapid5,Rapid7,Stout}),
  raiders:make(2004400000,8,opponents,{Haven2,School})
}

// Keep the two start ranges disjoint and average both score conventions.
// The 14 mirrors count for 14/48 by pilot or 1/9 by class.
export function merge(a=read('season7/sundial/lines.json'),b=read('season7/sundial/peers.json')){
  const x=check(panels.lines,a),y=check(panels.peers,b)
  const rows={}
  assert.deepEqual(Object.keys(x),Object.keys(y))
  for(const k in x){
    rows[k]=[...x[k],...y[k]]
    assert.equal(new Set(rows[k].map(q=>q.seed)).size,rows[k].length/2)
    assert.equal(new Set(rows[k].map(q=>q.enemy)).size,48)
    assert.equal(new Set(rows[k].map(q=>q.tank)).size,9)
  }
  return rows
}
export function summary(rows,base='Haven2'){
  return Object.fromEntries(Object.entries(rows).map(([k,r])=>[k,{
    classes:table(r,rows[base],2004900000,true),rivals:table(r,rows[base],2004900000,false)
  }]))
}
if(import.meta.main){
  if(process.argv[2]==='report'){
    const results=summary(merge())
    for(const [k,data] of Object.entries(results))for(const [group,w] of Object.entries(data))
      console.log(k,group,...[w.after.mean,w.delta.mean,w.delta.lo,w.delta.hi].map(x=>(100*x).toFixed(3)))
  }else await experiment('sundial',panels)
}
