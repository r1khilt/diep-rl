import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {opponents} from '../league.js'
import {benchmark,home,training,lineage,packTraining} from './lineage.js'

export const choiceSeed=882000000
export const panels={
  primary:{seed:884000000,count:20,conditions:home,limit:1500},
  secondary:{seed:886000000,count:16,conditions:['native','settled'],limit:2250}
}
export function selection(){
  const jobs=[]
  for(let k=0;k<96;k++)for(const enemy of ['Kestrel',training[1+k%6]])
    for(const seat of [0,1])jobs.push({enemy,seat,condition:home[k%3],seed:choiceSeed+k,limit:1500})
  return jobs
}
export function schedule({seed,count,conditions,limit}){
  const jobs=[]
  for(const [i,condition] of conditions.entries())for(let j=0;j<count;j++)
    for(const enemy of benchmark)for(const seat of [0,1])
      jobs.push({enemy,seat,seed:seed+(condition==='settled'?0:i*count)+j,condition,limit})
  return jobs
}

export function expand(jobs,triples){
  assert.equal(jobs.length,triples.length)
  return jobs.map((job,i)=>{
    const triple=triples[i]
    assert.equal(triple.length,3)
    const [result,ticks,end]=triple
    assert.ok([-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=job.limit)
    assert.ok(end===0||end===1&&result===0&&ticks===job.limit)
    if(['native','settled'].includes(job.condition))assert.equal(ticks%2,0)
    return {...job,result,ticks,timeout:!!end}
  })
}

export function packGames(data,jobs,secondary=false){
  const starts=new Map()
  assert.equal(data.games.length,Object.keys(data.players).length)
  let ticks=0
  const packed=data.games.map(rows=>{
    assert.equal(rows.length,jobs.length)
    const triples=rows.map((g,i)=>{
      for(const k of Object.keys(jobs[i]))assert.equal(g[k],jobs[i][k])
      assert.equal(typeof g.timeout,'boolean')
      if(secondary){
        assert.ok(Number.isInteger(g.side)&&g.side>0&&g.starts.length===2)
        for(const pair of g.starts)assert.ok(pair.length===2&&pair.every(Number.isFinite))
        const physical=[g.side,g.starts]
        if(!starts.has(g.seed))starts.set(g.seed,physical)
        assert.deepEqual(physical,starts.get(g.seed))
      }else{
        assert.ok(g.hp.length===2&&g.hp.every(Number.isFinite))
        const [a,b]=g.hp.map(x=>x>0)
        assert.equal(g.result,Number(a)-Number(b));assert.equal(g.timeout,a&&b)
        assert.ok(Number.isInteger(g.used)&&Number.isInteger(g.drops)&&g.drops>=0&&g.used>=0&&g.used+g.drops<=g.ticks)
        if(g.condition!=='burst')assert.equal(g.drops,0)
      }
      ticks+=g.ticks
      return [g.result,g.ticks,+g.timeout]
    })
    expand(jobs,triples)
    return triples
  })
  if(secondary)assert.equal(starts.size,panels.secondary.count)
  assert.equal(data.usage.ticks,ticks);assert.equal(data.usage.jobs,jobs.length*packed.length)
  return packed
}
export function compact({fit,pick,best,primary,secondary}){
  const model=k=>read('models/'+k+'.json')
  const {Forge,Sparrow}=read('season7/recipes/elite.json').bench
  const Citadel=read('season7/citadel/local.json'),Kestrel=model('kestrel')
  assert.deepEqual(fit.roster,{Kestrel,Bolt:model('bolt'),Snow:model('snow'),Forge,
    Gale:read('season7/wild/gale.json'),Citadel,Ram:opponents.Ram})
  const history=packTraining(fit),{players}=lineage(history,fit)
  assert.deepEqual(players,pick.players)
  assert.deepEqual(Object.keys(players),Object.keys(pick.players))
  assert.deepEqual(pick.players.Champion,fit.elite[0])
  assert.deepEqual(best,pick.players.Champion);assert.deepEqual(best,read('season7/garrison/local.json'))
  assert.equal(pick.seed,choiceSeed);assert.equal(pick.count,32);assert.deepEqual(pick.conditions,home)
  const jobs=selection()
  assert.deepEqual(pick.jobs,jobs)
  const ledger={history,selection:packGames(pick,jobs)}
  for(const [name,data] of Object.entries({primary,secondary})){
    const params=panels[name]
    for(const k of Object.keys(params))assert.deepEqual(data[k],params[k])
    assert.deepEqual(data.players,{Citadel,Formation:best})
    assert.deepEqual(Object.keys(data.players),['Citadel','Formation'])
    assert.deepEqual(data.roster,{Kestrel,Breach:model('breach'),Sparrow,Maple:model('maple'),Atlas:model('atlas'),
      Snare:read('season7/exploiters/snare.json'),Pulse:model('pulse')})
    ledger[name]=packGames(data,schedule(params),name==='secondary')
  }
  return ledger
}
