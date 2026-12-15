// Portable league checkpoints use training history and confirmed observation
// pairs only. No scheduler state, machine identity or provider data is needed.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {config,initial,tag} from './config.js'
import {merge,migrate,reinforcements} from './merge.js'
import {groups,validate} from './train.js'

const path=epoch=>'season7/cohort/epoch-'+epoch+'.json'
export const base=()=>config(initial(read('season7/population/cycle1.json')))
const additions=c=>c.epoch===2?reinforcements():{}

export function encode(c,shards){
  const result=merge(c,shards),next=migrate(c,result,additions(c))
  const ids=groups(c.bank).ids
  const parts=shards.map(({usage:{jobs,ticks,workers,ms},lines})=>({
    jobs,ticks,workers,ms,items:lines.map(({actor,ratings,check,history})=>({
      actor,ratings,check,
      steps:history.map(r=>[r.parent,r.score,r.accepted?r.hash:null,r.pressure.map(k=>ids.indexOf(k))])
    }))
  }))
  return {version:1,epoch:c.epoch,source:digest(c),next:digest(next),
    use:result.use,stats:result.stats,advance:result.lines.filter(l=>l.advance).map(l=>l.id),
    checksum:digest(parts),parts}
}

export function restore(c,p){
  assert.deepEqual([p.version,p.epoch,p.source],[1,c.epoch,digest(c)])
  assert.equal(p.checksum,digest(p.parts))
  const ids=groups(c.bank).ids
  const shards=p.parts.map(({jobs,ticks,workers,ms,items},part)=>{
    const slots=validate(c,part)
    assert.equal(items.length,slots.length)
    const lines=items.map(({actor,ratings,check,steps},j)=>{
      const index=slots[j],line=c.bank.lines[index]
      let hash=digest(line.actor)
      const history=steps.map(([parent,score,proposed,pressure])=>{
        const accepted=proposed!==null
        if(accepted)hash=proposed
        return {parent,score,hash,accepted,pressure:pressure.map(i=>{
          assert.ok(Number.isSafeInteger(i)&&i>=0&&i<ids.length)
          return ids[i]
        })}
      })
      return {index,id:line.id,actor,ratings,check,history}
    })
    return {epoch:p.epoch,source:p.source,part,phase:'complete',usage:{workers,jobs,ticks,ms},lines}
  })
  const result=merge(c,shards),next=migrate(c,result,additions(c))
  assert.deepEqual(p.use,result.use)
  assert.deepEqual(p.stats,result.stats)
  assert.deepEqual(p.advance,result.lines.filter(l=>l.advance).map(l=>l.id))
  assert.equal(p.next,digest(next))
  return {result,next}
}

export function source(epoch){
  assert.ok(Number.isInteger(epoch)&&epoch>=2&&epoch<=31)
  let c=base()
  for(let i=2;i<epoch;i++)c=restore(c,read(path(i))).next
  return c
}

if(import.meta.main){
  const [op,num='2']=process.argv.slice(2)
  assert.ok(['export','verify','prepare'].includes(op))
  const epoch=+num,c=source(epoch),dest=path(epoch)
  const p=op==='export'?encode(c,Array.from({length:16},(_,i)=>read('runs/s7/'+tag(epoch,i)+'.json'))):read(dest)
  const {result,next}=restore(c,p)
  const store=(target,content)=>{
    if(existsSync(file(target)))assert.equal(digest(read(target)),digest(content))
    else save(target,content)
  }
  if(op==='export'){
    assert.equal(digest(result),digest(read('runs/s7/cohort-'+epoch+'-full-report.json')))
    store(dest,p)
  }
  if(op==='prepare'||op==='export')store('runs/s7/cohort-'+next.epoch+'-full-in.json',next)
  console.log(epoch,result.use,p.advance.length,'advanced')
  for(const [k,{base:a,trained:b,delta:d}] of Object.entries({All:result.stats.overall,...result.stats.roles}))
    console.log(k,...[a.points,b.points,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)))
  console.log('Next epoch',next.epoch,p.next,'Archive',next.bank.archive.length,'Frozen',Object.keys(next.bank.anchors).length)
}
