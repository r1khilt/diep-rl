import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {hash} from '../population/population.js'
import {expand,groups,tally} from '../gauntlet/report.js'
import {interval} from '../stats.js'
import {references,registration,panel,plan} from './evaluate.js'
import {variants,rank} from './search.js'
export const path='season7/jetty/'

export function verifySearch(record){
  const {screen,check,chosen,mirror,games}=record
  const ranking=(table,count)=>rank(Object.fromEntries(Object.entries(table).map(([name,g])=>{
    assert.equal(g.length,count)
    return [name,g.map(([result,ticks,...hp])=>{
      assert.ok([-1,0,1].includes(result)&&ticks>0&&ticks<=1500&&hp.length===2&&hp.every(Number.isFinite))
      return {result,hp}
    })]
  })))
  assert.deepEqual(Object.keys(screen),['Squall','Beacon',...Object.keys(variants)])
  const initial=ranking(screen,24)
  assert.deepEqual(Object.keys(check),['Beacon',...initial.filter(r=>variants[r.name]).slice(0,3).map(r=>r.name)])
  const final=ranking(check,56)
  assert.equal(chosen,final.find(r=>variants[r.name]).name)
  assert.deepEqual(mirror,variants[chosen])
  assert.equal(games,464)
  return {initial,final}
}
export function unpack(name,player,archive){
  const {digest,...body}=archive
  assert.equal(digest,hash(body),'Changed Jetty outcomes')
  assert.deepEqual(body.lock,registration(name,player))
  const jobs=plan(name)
  assert.deepEqual(Object.keys(body.results),Object.keys(jobs))
  const data={gauntlet:expand(panel,body.results.gauntlet)}
  for(const key of ['extra','direct']){
    if(!jobs[key])continue
    const values=body.results[key]
    assert.equal(values.length,jobs[key].length)
    data[key]=jobs[key].map(({enemy,map,mode,seed,seat,limit},i)=>{
      const [result,ticks]=values[i]
      assert.ok([-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=limit)
      return {enemy,seed,seat,condition:[enemy,map,mode].join('/'),result,ticks}
    })
  }
  return data
}
export function report(records){
  const actors={...references,Jetty:read('models/jetty.json')}
  const data={},direct={},matchups={}
  let games=0,ticks=0
  for(const [name,player] of Object.entries(actors)){
    const rows=data[name]=unpack(name,player,records[name])
    for(const game of Object.values(rows).flat()){games++;ticks+=game.ticks}
  }
  function panelRow(rows){
    const {Jetty,...baselines}=rows
    return {scores:Object.fromEntries(Object.entries(rows).map(([k,g])=>[k,tally(g)])),
      delta:Object.fromEntries(Object.entries(baselines).map(([k,g])=>[k,interval(Jetty,g)]))}
  }
  const compare=(field,test)=>panelRow(Object.fromEntries(Object.entries(data).map(([k,g])=>[k,g[field].filter(test)])))
  const boards=Object.fromEntries(Object.entries(groups).map(([key,f])=>[key,compare('gauntlet',f)]))
  boards.extra=compare('extra',()=>true)
  for(const {name} of panel.manifest.challenges){
    const pick=r=>groups.all(r)&&r.enemy===name
    matchups[name]=Object.fromEntries(Object.entries(data).map(([k,g])=>[k,tally(g.gauntlet.filter(pick))]))
  }
  for(const name of Object.keys(references)){
    const games=data.Jetty.direct.filter(r=>r.enemy===name)
    direct[name]={...tally(games),interval:interval(games)}
  }
  return {games,ticks,boards,direct,matchups}
}
if(import.meta.main){
  const publish=process.argv[2]==='publish'
  const names=[...Object.keys(references),'Jetty']
  const archive=publish?Object.fromEntries(names.map(k=>[k,read('runs/s7/jetty-'+k+'.json')])):read(path+'outcomes.json')
  const result=report(archive)
  if(publish){
    save(path+'outcomes.json',archive)
    save('dashboard/jetty.json',result)
  }else{
    assert.deepEqual(result,read('dashboard/jetty.json'))
    if(process.argv[2]==='replay')for(const k of names)assert.deepEqual(archive[k],read('runs/s7/jetty-'+k+'.json'))
  }
  console.log(JSON.stringify(result,null,2))
}
