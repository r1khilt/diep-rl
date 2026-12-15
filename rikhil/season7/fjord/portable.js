// A sheet stores every physically simulated leaf once, plus a single
// selected leaf index per policy. Training observations stay local.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {schedule} from '../tandem/collect.js'
import {table} from '../polar/paired.js'
import {config} from './recipe.js'
import {packet} from './data.js'
import {compare,entrants} from './evaluate.js'
import {paths} from './tree.js'

export const sheets=['check','hold','adapt']
const name=k=>'season7/fjord/'+k+'-sheet.json'
const mask=h=>h.reduce((a,v,j)=>a+(v?1<<j:0),0)
function tasks(stage){
  const c=config(stage),all=[]
  for(let i=0;i<c.parts;i++)all.push(...schedule(config(stage,i)))
  const step=c.conditions.length*Object.keys(c.bench).length
  const col=t=>(t.seed-c.seed)%step
  return {step,all:all.sort((a,b)=>col(a)-col(b)||a.seed-b.seed||a.seat-b.seat)}
}
export function assemble(stage){
  assert.ok(sheets.includes(stage))
  const records=new Map(),shards=[]
  const {spec,games,orders,usage}=compare(stage,undefined,(key,i)=>{
    const raw=packet(key,i)
    shards.push(digest(raw))
    for(const r of raw.records)records.set(2*r.seed+r.seat,[mask(r.history),r.rows])
    return raw
  })
  const leaves=games.Rapid5.map(t=>records.get(2*t.seed+t.seat))
  const selection=Object.fromEntries(Object.entries(orders).map(([id,q])=>[id,q.join('')]))
  const result={hash:digest(spec),shards,leaves,selection,usage}
  assert.deepEqual(restore(stage,result).games,games)
  return result
}
export function restore(stage,data){
  assert.ok(sheets.includes(stage))
  const q=data??read(name(stage))
  const {spec,groups,picked}=entrants(stage)
  const {step,all}=tasks(stage),keys=Object.keys(groups)
  assert.equal(q.hash,digest(spec))
  assert.equal(q.shards.length,config(stage).parts)
  assert.equal(new Set(q.shards).size,q.shards.length)
  for(const h of q.shards)assert.match(h,/^[a-f0-9]{64}$/)
  assert.deepEqual(Object.keys(q.selection),keys)
  assert.equal(q.leaves.length,all.length)
  const usage={jobs:0,ticks:0},games={}
  for(const id of keys){
    assert.equal(q.selection[id].length,all.length)
    assert.match(q.selection[id],/^[0-8]+$/)
    games[id]=[]
  }
  for(const [j,[bits,rows]] of q.leaves.entries()){
    assert.ok(bits===0||Number.isSafeInteger(bits)&&bits>0&&bits<16&&(bits&1))
    const history=bits?[1,bits&2,bits&4,bits&8]:[]
    const index=paths({history,rows})
    for(const r of rows){
      const [result,ticks,hp]=r
      assert.ok(r.length===3&&r.every(Number.isSafeInteger))
      assert.ok(Math.abs(result)<=1&&Math.abs(hp)<=1000&&ticks>0&&ticks<=spec.limit)
      usage.jobs++
      usage.ticks+=ticks
    }
    for(const id of keys){
      const i=Number(q.selection[id][j]),rule=groups[id]
      assert.ok(i<rows.length)
      if(rule.fixed)assert.equal(i,index[rule.fixed[0]][rule.fixed[1]])
      if(rule.late)assert.ok(index[0].includes(i))
      if(rule.keep)assert.ok(index.some((r,k)=>r[k]===i))
      const [result,ticks,hp]=rows[i]
      games[id].push({...all[j],result,ticks,hp,tank:42})
    }
  }
  assert.deepEqual(usage,q.usage)
  return {spec,games,step,picked,usage}
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  assert.ok(['export','verify','report'].includes(op))
  for(const k of keys){
    if(op==='export'){
      const q=assemble(k)
      if(existsSync(file(name(k))))assert.equal(digest(q),digest(read(name(k))))
      else save(name(k),q)
    }
    const {spec,games,picked,usage}=restore(k)
    console.log(k,picked,usage)
    for(const [id,rows] of Object.entries(games)){
      const [w,l]=[1,-1].map(r=>rows.filter(x=>x.result===r).length)
      const score=50+50*(w-l)/rows.length
      let bounds=''
      if(op==='report'){
        const d=table(rows,games.Rapid5,spec.seed,false).delta
        bounds=[d.mean,d.lo,d.hi].map(v=>(v*100).toFixed(3)).join(' ')
      }
      console.log(k,id,w,rows.length-w-l,l,score.toFixed(3),bounds)
    }
  }
}
