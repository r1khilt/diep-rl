import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {job,summarize} from '../league.js'
import {withPool} from '../../season4/pool.js'
import {save} from '../../season6/common.js'
import {recipe} from './config.js'
import {signature} from './shard.js'
import {actions} from './index.js'
import {transitions} from '../duelist/diagnose.js'

export const actors=['Ribbon','Greedy','Parallax']
export const roster={...recipe.train,...recipe.held}
export function plan(seed,n){
  const rows=[]
  assert.ok(Number.isSafeInteger(seed)&&Number.isSafeInteger(n)&&seed>=934000000&&n>0&&
    seed+n*Object.keys(roster).length*recipe.modes.length<=935000000)
  let id=seed
  for(let i=0;i<n;i++)for(const condition of recipe.modes)for(const enemy of Object.keys(roster)){
    for(const seat of [0,1])rows.push({seed:id,condition,enemy,seat})
    id++
  }
  return rows
}
export function policies(network){
  const wrap=depth=>({...recipe.pilot,parallax:{network,depth,cost:.008,collect:true}})
  return {Ribbon:recipe.pilot,Greedy:wrap(1),Parallax:wrap(2)}
}
export function analyze({seed,n,records,limit,usage}){
  const rows=plan(seed,n),reports={}
  let total=0
  for(const id of actors){
    const games=records[id]
    assert.equal(games.length,rows.length)
    const counts=actions.map(()=>0)
    let changed=0,frames=0
    for(const [i,{seed,condition,seat,enemy,result,ticks,timeout,sample}] of games.entries()){
      assert.deepEqual({seed,condition,seat,enemy},rows[i])
      assert.ok([-1,0,1].includes(result)&&ticks>0&&ticks<=limit&&(!timeout||ticks===limit&&result===0))
      total+=ticks
      if(id!=='Ribbon'){
        assert.ok(sample.frames<=ticks&&sample.changed>=0&&sample.changed<=sample.frames)
        assert.equal(sample.counts.length,actions.length)
        assert.equal(sample.counts.reduce((s,k)=>s+k,0),sample.decisions)
        frames+=sample.frames;changed+=sample.changed
        sample.counts.forEach((k,j)=>counts[j]+=k)
        if(!sample.changed){
          const base=records.Ribbon[i]
          assert.deepEqual([result,ticks,timeout],[base.result,base.ticks,base.timeout])
        }
      }
    }
    const on=group=>summarize(games.filter(g=>Object.hasOwn(group,g.enemy)))
    reports[id]={...summarize(games),train:on(recipe.train),held:on(recipe.held),
      rivals:Object.fromEntries(Object.keys(roster).map(enemy=>[enemy,on({[enemy]:1})])),
      ...(frames?{frames,changed,counts,rate:changed/frames}:{}),
      ...(id!=='Ribbon'?{vsPilot:transitions(games,records.Ribbon,seed)}:{}),
      ...(id==='Parallax'?{vsGreedy:transitions(games,records.Greedy,seed)}:{})}
  }
  assert.equal(total,usage.ticks)
  assert.equal(usage.jobs,3*rows.length)
  return reports
}
export async function evaluate(fit,seed,n,limit){
  assert.equal(fit.training.hash,signature(recipe))
  assert.ok(Number.isSafeInteger(limit)&&limit>96&&limit<=1500)
  const rows=plan(seed,n),players=policies(fit.network)
  const records=Object.fromEntries(actors.map(id=>[id,[]]))
  const usage=await withPool(async(play,usage)=>{
    const batch=usage.workers*3
    for(let i=0;i<rows.length;i+=batch){
      if(existsSync('runs/s7/STOP'))throw Error('Stopped')
      const items=rows.slice(i,i+batch)
      const jobs=items.flatMap(g=>actors.map(id=>job(players[id],roster[g.enemy],g.seed,g.seat,g.condition,limit)))
      const games=await play(jobs)
      for(const [j,{seed,seat,condition,result,ticks,timeout,sample}] of games.entries()){
        const enemy=items[Math.floor(j/actors.length)].enemy
        records[actors[j%actors.length]].push({seed,seat,condition,enemy,result,ticks,timeout,...(sample?{sample}:{})})
      }
      console.log('Parallax validation',usage.jobs,usage.ticks,Math.round(usage.ms))
    }
  },Number(process.env.S4_MAX_WORKERS||2))
  const report={seed,n,limit,usage,training:fit.training,records}
  return {...report,reports:analyze(report)}
}
if(import.meta.main){
  const [name,path,first,repeat,cap='1500']=process.argv.slice(2)
  assert.match(name,/^parallax-[a-z0-9-]+$/)
  const fit=JSON.parse(readFileSync(path))
  const output=await evaluate(fit,+first,+repeat,+cap)
  const {collect,...parallax}=policies(fit.network).Parallax.parallax
  const model={...recipe.pilot,parallax}
  if(process.env.PARALLAX_TEMP==='1'){
    for(const [file,x] of [[name,output],[name+'-model',model]])
      writeFileSync('/private/tmp/'+file+'.json',JSON.stringify(x),{flag:'wx'})
  }else{
    save('runs/s7/'+name+'.json',output)
    save('runs/s7/'+name+'-model.json',model)
  }
  for(const [id,q] of Object.entries(output.reports))
    console.log(id,q.w,q.l,q.d,q.points,q.held.points,q.rate,q.counts,q.vsPilot?.points,q.vsGreedy?.points)
}
