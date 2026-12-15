// Compress the terminal comparisons without storing frame-by-frame traces.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {transitions} from '../duelist/diagnose.js'

export function compact(run){
  const {seed,done,skipped,usage,hold,holdEnd,records,rows}=run
  assert.equal(run.phase,'complete')
  assert.equal(rows.length+skipped,done*2)
  const names=Object.keys(records)
  assert.deepEqual(names,['Ribbon','Learned','Forced'])
  const games=[]
  for(const [i,g] of records.Ribbon.entries()){
    assert.equal(g.seed,hold+(i>>1))
    assert.equal(g.seat,i%2)
    const outcomes=names.map(k=>{
      const r=records[k][i]
      assert.deepEqual([r.seed,r.seat,r.enemy,r.condition],[g.seed,g.seat,g.enemy,g.condition])
      if(!r.active)assert.deepEqual([r.ticks,r.hp,r.result],[g.ticks,g.hp,g.result])
      return [r.result,Number(r.active)]
    })
    games.push([g.condition,g.enemy,...outcomes])
  }
  assert.ok(seed+done<=hold)
  assert.equal(games.length,2*(holdEnd-hold))
  assert.equal(usage.jobs,done*4+games.length*names.length)
  const labels={}
  for(const {kind,keep,veto} of rows){
    const counts=labels[kind]??=[0,0,0]
    counts[1-Math.sign(veto-keep)]++
  }
  return {seed,done,skipped,usage,hold,holdEnd,labels,names,games}
}
export function analyze(data){
  const {seed,hold,games,names}=data
  const records=Object.fromEntries(names.map((k,j)=>[k,games.map(([condition,enemy,...values],i)=>({
    condition,enemy,seat:i%2,seed:hold+(i>>1),result:values[j][0],active:values[j][1]}))]))
  const report=filter=>{
    const result={}
    for(const id of names){
      const rows=records[id].filter(filter)
      if(!rows.length)continue
      const [w,l,d]=[1,-1,0].map(k=>rows.filter(g=>g.result===k).length)
      const active=rows.filter(g=>g.active).length
      result[id]={w,l,d,active,score:(w+d/2)/rows.length}
      if(id!=='Ribbon')result[id].delta=transitions(rows,records.Ribbon.filter(filter),seed)
    }
    if(result.Learned)result.vsForced=transitions(records.Learned.filter(filter),records.Forced.filter(filter),seed)
    return result
  }
  const by=key=>Object.fromEntries([...new Set(records.Ribbon.map(g=>g[key]))].map(k=>[k,report(g=>g[key]===k)]))
  return {all:report(()=>true),byMode:by('condition'),byRival:by('enemy'),unseen:report(q=>['Breach','Echo'].includes(q.enemy))}
}
if(import.meta.main){
  const [id='veto-pilot']=process.argv.slice(2)
  if(!/^veto[\w.-]+$/.test(id))throw Error('Invalid checkpoint')
  const stem='runs/s7/'+id
  const run=read(stem+'.json'),q=compact(run),r=analyze(q)
  const log=(id,group)=>{
    const show=k=>[group[k].w,group[k].l,group[k].d,group[k].active].join('/')
    console.log(id,...q.names.map(show),group.Learned.delta.points)
  }
  console.log('paired labels by cadence, improved/tied/worse',q.labels)
  log('all',r.all)
  for(const [id,m] of Object.entries(r.byMode))log(id,m)
  if(r.unseen.Learned)log('unseen rivals',r.unseen)
  save(stem+'-compact.json',q)
  save(stem+'-model.json',run.best)
}
