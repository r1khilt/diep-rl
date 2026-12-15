import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createAgent} from '../../season4/agents.js'
import {summarize} from '../league.js'
import {transitions} from '../duelist/diagnose.js'
import {game,digest} from './arena.js'
import {warm,stride,names} from './index.js'
import {teachers,student,schedule,held,train} from './recipe.js'

const learned=['Chorus','Unbiased','LastFrame']
const ids=[...names,...learned]
const entries=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]))
export function compact(rows,fit){
  const [h,...body]=rows,{usage}=body.pop(),{models,...training}=fit
  assert.ok(h.evaluation&&h.limit===training.limit&&h.seed>=training.seed+training.starts)
  assert.equal(h.fit,digest(fit))
  assert.deepEqual(h.names,names)
  assert.deepEqual(Object.keys(models),learned)
  const plan=schedule(h.seed,h.starts,true,h.independent)
  assert.equal(plan.length,body.length)
  const outcomes=entries(ids,()=>[])
  for(const [i,{records,...row}] of body.entries()){
    assert.deepEqual(row,plan[i])
    assert.deepEqual(Object.keys(records),ids)
    for(const [id,g] of Object.entries(records)){
      const {result,ticks,timeout,selected,changed,frames,steps}=g
      outcomes[id].push([result,ticks,+timeout,...(learned.includes(id)?[selected??null,changed,frames,steps]:[])])
    }
  }
  return {training,panel:h,usage,outcomes}
}
export function analyze({training,panel,usage,outcomes}){
  const {seed,starts,limit,independent}=panel
  const plan=schedule(seed,starts,true,independent)
  const fixed=names.slice().sort((a,b)=>training.teachers[b].points-training.teachers[a].points)[0]
  assert.equal(training.fixed,fixed)
  assert.equal(usage.jobs,plan.length*ids.length)
  let total=0
  const records=entries(ids,id=>{
    assert.equal(outcomes[id].length,plan.length)
    return outcomes[id].map((g,i)=>{
      const [result,ticks,timeout,selected,changed,frames,steps]=g
      assert.ok([-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=limit)
      assert.ok(timeout===0||timeout===1&&result===0&&ticks===limit)
      total+=ticks
      if(learned.includes(id)){
        assert.ok(selected===null?ticks<=warm:Number.isInteger(selected)&&names[selected]&&ticks>warm)
        assert.ok(Number.isInteger(frames)&&frames<=ticks&&Number.isInteger(changed)&&changed>=0&&changed<=frames)
        assert.ok(selected||!changed)
        assert.equal(steps,Math.min(1+warm/stride,Math.ceil(frames/stride)))
        assert.deepEqual(g.slice(0,3),outcomes[names[selected??0]][i])
      }
      return {...plan[i],result,ticks,timeout,selected,changed,frames,steps}
    })
  })
  assert.equal(total,usage.ticks)
  const report=entries(ids,id=>{
    const rows=records[id],on=roster=>summarize(rows.filter(g=>Object.hasOwn(roster,g.enemy)))
    const card={...summarize(rows),train:on(train),held:on(held),
      byEnemy:entries([...Object.keys(train),...Object.keys(held)],key=>on({[key]:1}))}
    if(learned.includes(id)){
      const count=key=>rows.reduce((s,g)=>s+g[key],0)
      card.command={selected:entries([...names,'none'],name=>rows.filter(g=>(names[g.selected]??'none')===name).length),
        frames:count('frames'),changed:count('changed'),steps:count('steps'),rate:count('changed')/count('frames')}
    }
    return card
  })
  const top=names.slice().sort((a,b)=>report[b].points-report[a].points)[0]
  const versus=entries(ids.filter(k=>k!=='Chorus'),id=>transitions(records.Chorus,records[id],seed))
  const byRoster=entries(['training','held'],k=>{
    const select=rows=>rows.filter(g=>Object.hasOwn(k==='training'?train:held,g.enemy))
    return entries([...new Set(['Summit',fixed,'Unbiased','LastFrame'])],id=>
      transitions(select(records.Chorus),select(records[id]),seed).points)
  })
  return {top,report,versus,byRoster}
}

function traces(){
  // Six separate starts against the training roster, outside the scoring panel. No outcomes from
  // replay enter the scores or update the network.
  const rows=schedule(939900000,6).filter(g=>g.seat===0)
  return rows.map(row=>{
    const frames=[]
    let side
    game(row,teachers[0],600,(f,size)=>{frames.push(f);side=size})
    return {side,frames}
  })
}
export function benchmark(episodes,p,passes=5){
  const times=[],decision=[]
  for(let rep=-2;rep<passes;rep++)for(const {side,frames} of episodes){
    const act=createAgent(p,side)
    for(const [i,f] of frames.entries()){
      const t=performance.now()
      act(f)
      const us=(performance.now()-t)*1000
      if(rep>=0){
        times.push(us)
        if(i===warm)decision.push(us)
      }
    }
  }
  const stats=x=>{
    x.sort((a,b)=>a-b)
    const q=v=>x[Math.floor(v*x.length)]
    return {calls:x.length,mean:x.reduce((s,t)=>s+t,0)/x.length,p50:q(.5),p95:q(.95),p99:q(.99)}
  }
  return {...stats(times),gate:stats(decision)}
}
if(import.meta.main){
  const [source,results,output,model]=process.argv.slice(2)
  const fit=JSON.parse(readFileSync(source)),raw=readFileSync(results,'utf8').trim().split('\n').map(x=>JSON.parse(x))
  const data=compact(raw,fit),summary=analyze(data),episodes=traces()
  const latency=entries(ids,id=>benchmark(episodes,names.includes(id)?teachers[names.indexOf(id)]:student(fit.models[id])))
  const dump=(path,x)=>writeFileSync(path,JSON.stringify(x),{flag:'wx'})
  const {Chorus,...ablations}=fit.models
  dump(output,{...data,...summary,latency,ablations})
  dump(model,student(Chorus))
  console.table(entries(ids,id=>{
    const {w,l,d,points,held,command}=summary.report[id]
    return {w,l,d,points,held:held.points,changed:command?.rate,meanUS:latency[id].mean,p95US:latency[id].p95}
  }))
  console.log('Training winner',fit.fixed,'Evaluation winner among teachers',summary.top)
  console.log('Chorus vs fixed',summary.versus[fit.fixed].points,'Choices',summary.report.Chorus.command)
}
