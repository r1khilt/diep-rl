// Local sibling-engine runs only. Every export contains outcomes, seat
// pairing checks and starting-position hashes. No engine source is stored.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {run,analyze,tasks} from '../polar/away.js'
import {rivals} from '../gust/recipe.js'
import {School} from '../school/independent.js'
import {Haven2} from '../sirocco/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {Sundial} from './recipe.js'
import {Rapid5,Rapid7,Swift,Stout} from './speed.js'

const classes=['Twin','Triplet','MachineGun','TwinFlank','FlankGuard','PentaShot','Hunter',
  'Predator','Rocketeer','Auto5','GunnerTrapper','Streamliner']
const pilots={Haven2,Variable,Sundial,Rapid5,Rapid7,Swift,Stout}
const probe={...rivals(classes,2003900000,1),School,Haven2}
const wide={...rivals(classes,2003910000,2),School,Haven2}
export const cases={
  demo:{n:1,seed:2003000000,bench:{Twin:probe.TwinV0,School,Haven2},limit:320},
  sibling:{n:8,seed:2003100000,bench:probe,limit:2250},
  crossed:{n:18,seed:2003200000,bench:wide,limit:2250}
}
export function arm(id,k){
  assert.ok(Object.hasOwn(cases,id)&&Object.hasOwn(pilots,k))
  return {...cases[id],players:{[k]:pilots[k]}}
}
const tag=(id,k)=>'sundial-away-'+id+'-'+k.toLowerCase()
export const path=(id,k)=>'season7/sundial/'+id+'-'+k.toLowerCase()+'.json'
export function verify(c,q){
  const [k]=Object.keys(c.players)
  assert.equal(q.hash,digest(c))
  assert.deepEqual(Object.keys(q.records),[k])
  const schedule=tasks(c)
  assert.equal(q.usage.jobs,schedule.length)
  const records=q.records[k]
  assert.equal(records.length,schedule.length)
  let ticks=0
  for(const [i,row] of records.entries()){
    assert.equal(row.length,4)
    const [r,t,out,hash]=row
    assert.ok([-1,0,1].includes(r)&&Number.isSafeInteger(t)&&t>0&&t<=c.limit&&t%2===0)
    assert.equal(out,Number(!r&&t===c.limit))
    assert.match(hash,/^[a-f0-9]{16}$/)
    assert.equal(hash,records[i-i%4][3])
    ticks+=t
  }
  assert.equal(ticks,q.usage.ticks)
  return q
}
export function pair(id,k,b='Haven2'){
  assert.notEqual(b,k)
  const p=arm(id,b),q=arm(id,k)
  const spec={...p,players:{...p.players,...q.players}}
  const x=verify(p,read(path(id,b))),y=verify(q,read(path(id,k)))
  const usage={jobs:x.usage.jobs+y.usage.jobs,ticks:x.usage.ticks+y.usage.ticks}
  const packet={hash:digest(spec),usage,records:{...x.records,...y.records}}
  return analyze(packet,spec)
}
if(import.meta.main){
  const [op,id,...keys]=process.argv.slice(2)
  assert.ok(['run','save','report','show'].includes(op)&&keys.length)
  for(const k of keys){
    const c=arm(id,k),name=tag(id,k),raw='runs/s7/'+name+'.json'
    console.log(name,tasks(c).length,digest(c))
    if(op==='show')continue
    if(op==='run')assert.ok(!existsSync(file(raw)))
    if(op!=='report')save(path(id,k),verify(c,op==='run'?await run(c,name):read(raw)))
    const p=verify(c,read(path(id,k)))
    console.log(k,p.usage)
    if(k==='Haven2')continue
    const r=pair(id,k)
    for(const mode of ['native','settled']){
      const {reference:b,candidate:a,delta:d}=r[mode].classes
      console.log(mode,...[a.mean,b.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)))
    }
  }
}
