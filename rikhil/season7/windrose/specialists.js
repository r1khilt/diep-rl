// One simulation ledger for the independent searches, including their
// exploratory screens. Reused rows never add another game.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {summarize} from '../league.js'
import {report} from '../prismarc/verify.js'
import {schedule,train,load} from '../prismarc/game.js'
import {schedule as starSchedule} from '../starling/evaluate.js'
import {rivals} from '../starling/games.js'
import {estimate} from '../polar/score.js'
import {conversion} from '../orrery/report.js'

const get=k=>read('season7/'+k+'.json')
const raw=k=>read('runs/s7/'+k+'.json')
const sum=parts=>parts.reduce((s,r)=>({jobs:s.jobs+(r.jobs??r.games),ticks:s.ticks+r.ticks}),{jobs:0,ticks:0})

export function exportStudy(){
  const arc=raw('prismarc-verify')
  const screen=Object.fromEntries(Object.entries(raw('prismarc-1630100000')).map(([k,v])=>[k,summarize(v)]))
  const stats=report(arc.records)
  assert.deepEqual(stats,get('prismarc/verification').stats)
  const paired=arc.records.Keep.map((a,i)=>{
    const b=arc.records.Arc[i]
    assert.deepEqual([a.seed,a.seat,a.enemy,a.condition,a.at],[b.seed,b.seat,b.enemy,b.condition,b.at])
    return [a.result,a.ticks,+a.timeout,b.result,b.ticks,+b.timeout,b.at,b.id]
  })
  const controls=arc.controls.map(g=>[g.seed,g.seat,g.enemy,g.condition,g.ticks,g.id])
  const initial=summarize(raw('starling-base'))
  save('season7/windrose/specialists.json',{screen,paired,controls,initial})
}
export function auditArc({screen,paired,controls}){
  const {stats,seed,n,usage}=get('prismarc/verification')
  const study=get('prismarc/training')
  const held={Facets:load('facets'),Squall:load('squall'),Beacon:load('beacon'),Intercept:read('season7/intercept/local.json')}
  const conditions=['center','arena','open','physics','short','jitter','sampled','burst']
  const jobs=[...schedule(seed,n,{...train,...held},conditions)]
  assert.equal(jobs.length,paired.length)
  const data=[0,3].map(k=>jobs.map((q,i)=>{
    const row=paired[i],result=row[k],ticks=row[k+1],timeout=row[k+2]
    assert.ok([-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=1500)
    assert.ok([0,1].includes(timeout)&&(!timeout||(!result&&ticks===1500)))
    const at=row[6],id=row[7]
    assert.ok(at===null||Number.isSafeInteger(at)&&at>=24&&at<ticks)
    assert.ok(id===null||id==='Keep'||id==='Orbit')
    return {...q,result,ticks,timeout:!!timeout,at,id:k?id:at===null?null:'Keep'}
  }))
  assert.deepEqual(report({Keep:data[0],Arc:data[1]}),stats)
  assert.equal(controls.length,344)
  assert.ok(controls.every(r=>!r[5]&&Number.isSafeInteger(r[4])&&r[4]>0&&r[4]<=1500))
  const costs={screen:sum(Object.values(screen)),search:sum(Object.values(study).flatMap(q=>[...q.prelim,...q.final])),
    verify:sum([stats.all.base,stats.all.arc,{jobs:controls.length,ticks:controls.reduce((n,r)=>n+r[4],0)}])}
  assert.deepEqual(costs.verify,usage)
  return costs
}
export function auditStar({initial}){
  const pilot=get('starling/pilot'),explore=get('starling/explore')
  const ablations=get('starling/ablate')
  assert.deepEqual(pilot.training,explore.training)
  assert.deepEqual(pilot.screen,explore.screen)
  assert.deepEqual(pilot.model,{...explore.model,strict:true})
  const costs={initial,explore:explore.usage}
  for(const key of ['audit','guard']){
    const q=get('starling/'+key)
    assert.equal(q.games,q.rows.length)
    assert.equal(q.ticks,q.rows.reduce((s,v)=>s+v[5],0))
    assert.deepEqual(q.flags,q.rows.filter(v=>v[4]))
    costs[key]={jobs:q.games,ticks:q.ticks}
  }
  for(const p of [explore,pilot]){
    const tasks=starSchedule(p.b,p.n)
    assert.equal(p.matched.length,tasks.length)
    const [base,full]=[0,1].map(k=>tasks.map((q,i)=>{
      const v=p.matched[i],result=v[k],ticks=v[k+2]
      assert.ok(Number.isInteger(ticks)&&ticks>=1&&ticks<=1500&&[-1,0,1].includes(result))
      assert.ok(Number.isInteger(v[4])&&v[4]>=0&&v[4]<=v[3])
      if(!v[4])assert.deepEqual([v[0],v[2]],[v[1],v[3]])
      return {...q,result,ticks,condition:q.mode,tank:rivals[q.enemy].build.tank}
    }))
    for(const [k,rows] of [['base',base],['up',full]]){
      const {w,l,d,ticks}=p.all[k]
      assert.deepEqual([w,l,d], [1,-1,0].map(x=>rows.filter(g=>g.result===x).length))
      assert.equal(ticks,rows.reduce((n,r)=>n+r.ticks,0))
    }
    assert.deepEqual(p.all.delta,estimate(full,base,true,1659990000))
    assert.deepEqual(p.all.transitions,conversion(full,base).grid)
    const total=sum([p.all.base,p.all.up,p.training,...p.screen])
    assert.deepEqual(total,{jobs:p.usage.games,ticks:p.usage.ticks})
    if(p!==pilot)continue
    costs.confirm=sum([p.all.base,p.all.up])
    for(const [k,control] of Object.entries(ablations)){
      assert.equal(control.outcomes.length,tasks.length)
      const checked=full.map((g,i)=>{
        if(!p.matched[i][4])assert.equal(control.outcomes[i],g.result)
        return {...g,result:control.outcomes[i]}
      })
      assert.deepEqual(control.fullMinusControl,estimate(full,checked,true,1659900011))
      assert.equal(control.simulated.games,p.matched.filter(r=>r[4]>0).length)
      costs[k]=control.simulated
    }
  }
  return costs
}
export function costs(){
  const result={}
  for(const [tag,fn] of [['prismarc',auditArc],['starling',auditStar]])
    for(const [key,value] of Object.entries(fn(get('windrose/specialists'))))
      result[tag+'-'+key]=sum([value])
  return result
}
if(import.meta.main){
  if(process.argv[2]==='export')exportStudy()
  const q=costs()
  if(process.argv[2]==='export')save('season7/windrose/work.json',q)
  else assert.deepEqual(q,get('windrose/work'))
  console.log(q,sum(Object.values(q)))
}
