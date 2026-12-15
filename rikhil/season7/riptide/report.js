import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {hash} from '../population/population.js'
import {expand,groups,tally} from '../gauntlet/report.js'
import {interval} from '../stats.js'
import {references,manifest,panel,plan} from './evaluate.js'
export const path='season7/riptide/'

export function unpack(name,player,archive){
  const {digest,...body}=archive
  assert.equal(digest,hash(body),'Changed Riptide outcomes')
  assert.deepEqual(body.lock,manifest(name,player))
  if(name==='Riptide')assert.deepEqual(body.lock,read(path+'lock.json'))
  const jobs=plan(name)
  assert.deepEqual(Object.keys(body.results),Object.keys(jobs))
  const data={gauntlet:expand(panel,body.results.gauntlet)}
  for(const key of ['outside','direct']){
    if(!jobs[key])continue
    const values=body.results[key]
    assert.equal(values.length,jobs[key].length)
    data[key]=jobs[key].map(({enemy,map,mode,seed,seat,limit},i)=>{
      const [result,ticks]=values[i]
      assert.ok(values[i].length===2&&[-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=limit)
      return {enemy,seed,seat,condition:[enemy,map,mode].join('/'),result,ticks}
    })
  }
  return data
}

// Keep draws in the denominator for both the score and the loss rate.
// Recode losses as 1 and everything else as 0 after interval's score transform.
export function target(jetty,riptide){
  const a=tally(jetty),b=tally(riptide),maxLosses=Math.floor(a.l/10)
  const losses=rows=>rows.map(r=>({...r,result:r.result===-1?1:-1}))
  return {games:jetty.length,jettyLosses:a.l,riptideLosses:b.l,maxLosses,
    lossReduction:a.l?1-b.l/a.l:null,passed:a.l>0&&b.l<=maxLosses&&b.score>a.score,
    rateDifference:interval(losses(riptide),losses(jetty))}
}
export function report(records){
  const actors={...references,Riptide:read('models/riptide.json')}
  const data={},direct={},matchups={},outsiders={}
  let games=0,ticks=0
  for(const [name,player] of Object.entries(actors)){
    const rows=data[name]=unpack(name,player,records[name])
    for(const game of Object.values(rows).flat()){games++;ticks+=game.ticks}
  }
  function panelRow(rows){
    const {Riptide,...baselines}=rows
    return {scores:Object.fromEntries(Object.entries(rows).map(([k,g])=>[k,tally(g)])),
      delta:Object.fromEntries(Object.entries(baselines).map(([k,g])=>[k,interval(Riptide,g)]))}
  }
  const select=(field,test)=>Object.fromEntries(Object.entries(data).map(([k,g])=>[k,g[field].filter(test)]))
  const boards=Object.fromEntries(Object.entries(groups).map(([key,f])=>[key,panelRow(select('gauntlet',f))]))
  boards.outside=panelRow(select('outside',()=>true))
  for(const {name} of panel.manifest.challenges){
    matchups[name]=panelRow(select('gauntlet',r=>groups.all(r)&&r.enemy===name)).scores
  }
  for(const name of new Set(data.Riptide.outside.map(r=>r.enemy))){
    outsiders[name]=panelRow(select('outside',r=>r.enemy===name)).scores
  }
  for(const name of Object.keys(references)){
    const rows=data.Riptide.direct.filter(r=>r.enemy===name)
    direct[name]={...tally(rows),interval:interval(rows)}
  }
  const primary=select('gauntlet',groups.all)
  return {games,ticks,boards,direct,matchups,outsiders,target:target(primary.Jetty,primary.Riptide)}
}
if(import.meta.main){
  const publish=process.argv[2]==='publish'
  const names=[...Object.keys(references),'Riptide']
  const source=k=>read('runs/s7/riptide-'+k+'.json')
  const archive=publish?Object.fromEntries(names.map(k=>[k,source(k)])):read(path+'outcomes.json')
  const result=report(archive)
  if(publish){
    save(path+'outcomes.json',archive)
    save('dashboard/riptide.json',result)
  }else{
    assert.deepEqual(result,read('dashboard/riptide.json'))
    if(process.argv[2]==='replay')for(const k of names)assert.deepEqual(archive[k],source(k))
  }
  console.log(JSON.stringify(result,null,2))
}
