// Check the complete cross-product and timing counters before reporting.
import assert from 'node:assert/strict'
import {paired} from './stress-paired.js'
import {read} from '../../season6/common.js'
import {summarize} from '../league.js'

const [file='runs/s7/transfer7-stress.json']=process.argv.slice(2)
const {spec,summary,rows,usage}=read(file)
const ids=Object.keys(spec.players),modes=Object.keys(spec.profiles),enemies=Object.keys(spec.bench)
const per=spec.count*2*spec.conditions.length*enemies.length
assert.equal(rows.length,per*ids.length*modes.length)
assert.equal(summary.length,ids.length*modes.length)
assert.equal(usage.jobs,rows.length)
assert.equal(usage.ticks,rows.reduce((a,b)=>a+b.ticks,0))
console.log(usage.jobs,'games',usage.ticks,'ticks',usage.workers,'workers',
  Math.round(1000*usage.ticks/usage.ms),'ticks/s')
const pct=v=>v===null?'—':(100*v).toFixed(1)
for(const id of ids){
  console.log(id,'W/L/D, points %, paired delta ± seed SE in pp, observations used %, fresh lost %, mean age, longest silence, opponent points %:',...enemies)
  const groups=new Map(modes.map(mode=>[mode,rows.filter(g=>g.id===id&&g.mode===mode)]))
  for(const mode of modes){
    const group=groups.get(mode)
    const seen=new Set(),p=spec.profiles[mode]
    assert.equal(group.length,per)
    for(const g of group){
      assert.ok(spec.conditions.includes(g.condition)&&enemies.includes(g.enemy)&&[0,1].includes(g.seat))
      assert.ok(Number.isInteger(g.seed)&&g.seed>=spec.seed&&g.seed<spec.seed+spec.count)
      const key=JSON.stringify([g.condition,g.enemy,g.seat,g.seed])
      assert.ok(!seen.has(key))
      seen.add(key)
      for(const c of g.channels){
        assert.equal(c.fresh+c.startup+c.repeated,g.ticks)
        assert.equal(c.used+c.skipped+c.dropped,c.fresh)
        assert.ok(c.coalesced+c.fresh<=g.ticks)
        if(!p.drop)assert.equal(c.dropped,0)
        if(p.stride===1)assert.equal(c.skipped,0)
        if(!p.jitterTicks){
          assert.equal(c.startup,Math.min(p.viewTicks,g.ticks))
          assert.equal(c.coalesced+c.repeated,0)
          assert.equal(c.ageSum,p.viewTicks*c.used)
        }
      }
    }
    const row=summary.find(x=>x.id===id&&x.mode===mode)
    const c=row.channels[0],d=row.vsFirstMode
    assert.deepEqual(d,paired(groups.get(modes[0]),group))
    const stats=summarize(group)
    for(const k of ['w','l','d','ticks','points'])assert.equal(row[k],stats[k])
    console.log(mode,[row.w,row.l,row.d].join('/'),pct(row.points),pct(d.pointsDelta),'±',pct(d.seAcrossSeeds),
      pct(c.used/row.ticks),pct(c.observedDrop),c.meanViewAge?.toFixed(2)??'—',c.maxSilent,
      ...enemies.map(e=>pct(summarize(group.filter(g=>g.enemy===e)).points)))
  }
  if(id!==ids[0])for(const [mode,group] of groups){
    const ref=rows.filter(g=>g.mode===mode&&g.id===ids[0])
    const d=paired(ref,group)
    assert.deepEqual(d,summary.find(x=>x.id===id&&x.mode===mode).vsFirstPlayer)
    const changed=group.filter((g,i)=>g.ticks!==ref[i].ticks||g.result!==ref[i].result||
      g.hp.some((hp,j)=>hp!==ref[i].hp[j])).length
    console.log(mode,id,'vs',ids[0],pct(d.pointsDelta),'±',pct(d.seAcrossSeeds),'pp',
      d.better,'better',d.worse,'worse',changed,'different result, duration or HP')
  }
  // Isolate loss by comparing with the same delay, jitter and sampling cadence.
  for(const [mode,p] of Object.entries(spec.profiles)){
    if(!p.drop)continue
    const match=modes.find(key=>{
      const q=spec.profiles[key]
      return !q.drop&&['inputTicks','viewTicks','jitterTicks','stride'].every(k=>p[k]===q[k])
    })
    if(!match)continue
    const d=paired(groups.get(match),groups.get(mode))
    console.log(mode,'vs',match,pct(d.pointsDelta),'±',pct(d.seAcrossSeeds),'pp',d.better,'better',d.worse,'worse')
  }
}
