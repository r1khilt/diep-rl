import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {panel,stats} from './pool.js'
import {bench} from './roster.js'
import {core} from './maple.js'
import {compare,plan,limit} from './confirm.js'
import {choices,switcher,rate} from './late.js'
import {summarize} from './follow.js'
import {fitness} from './search.js'
export const get=k=>read('season7/corral/'+k+'.json')
export function reconstruct(records,jobs){
  assert.equal(records.length,jobs.length)
  return records.map((record,i)=>{
    assert.ok(record.length===10&&record.every(Number.isFinite))
    const [result,ticks,timeout,dealt,taken,margin,peak,near,pressure,attacks]=record
    assert.ok([-1,0,1].includes(result)&&[0,1].includes(timeout)&&ticks>=1&&ticks<=jobs[i].limit)
    assert.ok(!timeout||ticks===jobs[i].limit&&result===0)
    assert.ok(peak>=near&&near>=0&&pressure>=0&&pressure<=ticks&&attacks>=0&&dealt>=0&&taken>=0)
    return {...jobs[i],result,ticks,timeout:!!timeout,dealt,taken,margin,peak,near,pressure,attacks}
  })
}
export function training(data){
  const {seed,plan,rounds,shortlist,usage,selected}=data
  assert.equal(rounds.length,plan.stages)
  let ticks=0,games=0
  for(let i=0;i<=plan.stages;i++){
    const final=i===plan.stages,rows=final?shortlist:rounds[i]
    assert.equal(rows.length,final?plan.hold+1:plan.size)
    const jobs=panel(seed+1000*i,plan.n*(final?2:1),['third','lag'],['Northstar'],final?Math.min(1500,plan.limit+250):plan.limit)
    let prev=Infinity
    for(const r of rows){
      const q=stats(reconstruct(r.records,jobs))
      assert.deepEqual(r,{q:r.q,...q,value:fitness(q),records:r.records})
      assert.ok(prev>=r.value)
      prev=r.value
      ticks+=q.ticks;games+=q.games
    }
  }
  assert.equal(games,usage.jobs)
  assert.equal(ticks,usage.ticks)
  assert.deepEqual(selected,shortlist.find(r=>r.q).q)
}
export function confirm(data){
  let ticks=0,games=0
  assert.equal(data.limit,limit)
  assert.deepEqual(data.plan,plan)
  for(const [mode,[seed,n]] of Object.entries(plan)){
    const {results}=data.results[mode],full={}
    for(const id of ['Maple','Corral']){
      full[id]=Object.keys(bench).flatMap(enemy=>{
        const rows=reconstruct(results[enemy][id].records,panel(seed,n,[mode],[enemy],limit))
        ticks+=stats(rows).ticks
        games+=rows.length
        return rows
      })
    }
    assert.deepEqual(compare(full),data.results[mode])
  }
  assert.equal(data.usage.ticks,ticks)
  assert.equal(data.usage.jobs,games)
}
export function follow(screen,data){
  const rows={}
  const pick=Object.keys(choices).slice(2).sort((a,b)=>rate(screen.results[b])-rate(screen.results[a]))[0]
  assert.equal(pick,screen.selected)
  assert.equal(pick,data.selected)
  assert.deepEqual(switcher(choices[pick]),get('half'))
  const jobs=panel(data.seed,data.n,['third'],['Northstar'],data.limit)
  let ticks=0
  for(const id of ['Maple','Corral','Switch']){
    rows[id]=reconstruct(data.totals[id].records,jobs)
    ticks+=stats(rows[id]).ticks
  }
  assert.equal(ticks,data.usage.ticks)
  assert.equal(3*jobs.length,data.usage.jobs)
  const {totals,vsMaple,vsCorral}=data
  assert.deepEqual(summarize(rows),{totals,vsMaple,vsCorral})
}
if(import.meta.main){
  const search=get('search'),test=get('confirm')
  training(search)
  assert.deepEqual(test.selected,search.selected)
  assert.deepEqual(core({impact:test.selected}),get('local'))
  confirm(test)
  follow(get('late'),get('follow'))
  console.log('Selection, frozen controller, paired outcomes and repeated records verified.')
}
