// Public, self-contained outcome vectors for the two sensitivity checks.
// Recompute data integrity checks before collapsing 36,096 individual games.
import {read,save} from '../../season6/common.js'
import {compare} from './compare.js'
import {types} from '../builds.js'
import {summarize} from '../league.js'
import {paired} from '../transfer/stress-paired.js'
import assert from 'node:assert/strict'
export function cameras(a,b){
  const score=compare(a,b),ids=Object.keys(a.players)
  const pairs=[]
  for(const [i,id] of ids.entries())for(const enemy of ids.slice(i+1)){
    const records=[a,b].map(r=>r.rows.filter(g=>g.a===id&&g.b===enemy).map(g=>g.result))
    assert.ok(records.every(x=>x.length===2*a.n))
    pairs.push({id,enemy,records})
  }
  const same=[]
  for(const run of [a,b]){
    function against(id){
      const records=new Set()
      for(const g of run.rows){
        if(g.a!==id&&g.b!==id)continue
        const rival=g.a===id?g.b:g.a
        if(rival==='Kestrel'||rival==='Pulse')continue
        records.add([rival,g.seed,g.a===id?g.seat:1-g.seat,g.a===id?g.result:-g.result,g.ticks].join('/'))
      }
      return records
    }
    const base=against('Kestrel'),other=against('Pulse')
    assert.equal(base.size,2*a.n*(ids.length-2))
    same.push([...base].filter(x=>other.has(x)).length)
  }
  const tanks=Object.fromEntries(ids.map(id=>[id,types[a.players[id].build.tank].name]))
  return {seed:a.seed,n:a.n,limit:a.limit,ids,tanks,score,pairs,same,
    starts:[...new Set(a.rows.map(x=>x.seed))],games:a.usage.jobs+b.usage.jobs}
}
export function timing(input){
  const {spec,rows,summary,usage}=input
  const {seed,count,limit,profiles,conditions}=spec
  const rivals=Object.keys(spec.bench),ids=Object.keys(spec.players)
  const total=Object.keys(profiles).length*conditions.length*rivals.length*ids.length*count*2
  assert.equal(rows.length,total)
  assert.equal(usage.jobs,total)
  assert.equal(usage.ticks,rows.reduce((n,g)=>n+g.ticks,0))
  const stats={}
  for(const mode of Object.keys(profiles)){
    const blocks=ids.map(id=>{
      const block=rows.filter(g=>g.mode===mode&&g.id===id)
      assert.equal(block.length,total/ids.length/Object.keys(profiles).length)
      let index=0
      for(const condition of conditions)for(const enemy of rivals)for(let i=0;i<count;i++)for(const seat of [0,1]){
        const g=block[index++]
        assert.deepEqual([g.seed,g.condition,g.enemy,g.seat],[seed+i,condition,enemy,seat])
        assert.ok([-1,0,1].includes(g.result))
      }
      const recorded=summary.find(g=>g.id===id&&g.mode===mode)
      const tally=summarize(block)
      for(const field of ['games','w','l','d','points','ticks'])assert.equal(recorded[field],tally[field])
      return block
    })
    const panels={}
    for(const key of ['all',...rivals]){
      const lists=blocks.map(x=>key==='all'?x:x.filter(g=>g.enemy===key))
      panels[key]=lists.map((list,i)=>{
        const delta=paired(lists[0],list)
        if(key==='all')assert.deepEqual(delta,summary.find(r=>r.id===ids[i]&&r.mode===mode).vsFirstPlayer)
        return {...summarize(list),delta}
      })
    }
    stats[mode]={panels,records:blocks.map(g=>g.map(x=>x.result))}
  }
  return {ids,rivals,profiles,seed,count,limit,conditions,games:total,stats}
}
if(import.meta.main){
  const native=cameras(read('runs/s7/fairness-crest.json'),read('runs/s7/fairness-settled.json'))
  const latency=timing(read('runs/s7/transfer7-pulse-cloud.json'))
  save('dashboard/s7-checks.json',{native,latency})
  console.log('Verified',native.games,'camera games and',latency.games,'timing games. Shared Pulse results',native.same)
}
