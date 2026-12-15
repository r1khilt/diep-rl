import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {withPool} from '../../season4/pool.js'
import {read,save} from '../../season6/common.js'
import {job,summarize} from '../league.js'
import {transitions} from '../duelist/diagnose.js'
import {actions} from '../parallax/index.js'
import {signature} from './shard.js'
import {spec} from './config.js'
const ids=['Ribbon','Fixed','Contrast'],rivals={...spec.train,...spec.held}

export function plan(seed,n){
  const rows=[]
  assert.ok(Number.isSafeInteger(seed)&&seed>=972000000&&Number.isSafeInteger(n)&&n>0&&
    seed+n*spec.modes.length*Object.keys(rivals).length<=974000000)
  let i=seed
  for(let rep=0;rep<n;rep++)for(const condition of spec.modes)for(const enemy of Object.keys(rivals)){
    for(const seat of [0,1])rows.push({seed:i,condition,seat,enemy})
    i++
  }
  return rows
}
export function policies({training,model},collect=false){
  assert.equal(training.hash,signature(spec))
  const wrap=p=>({...spec.pilot,contrast:{...p,...(collect?{collect}:{})}})
  return {Ribbon:spec.pilot,Fixed:wrap({constant:training.bestNonzero}),
    Contrast:wrap({model,margin:training.margin})}
}
export function bundled(){
  const {training}=read('season7/contrast/results.json'),actor=read('season7/contrast/local.json')
  const fit={training,model:actor.contrast.model}
  assert.deepEqual(policies(fit).Contrast,actor)
  return fit
}

export function analyze({records,seed,n,limit,usage,training}){
  const rows=plan(seed,n),reports={}
  assert.equal(usage.jobs,rows.length*ids.length)
  assert.equal(training.hash,signature(spec))
  assert.equal(training.bestNonzero,training.means.indexOf(Math.max(...training.means.slice(1)),1))
  let ticks=0
  for(const id of ids){
    const games=records[id]
    assert.equal(games.length,rows.length)
    let interventions=0,changed=0,frames=0,gamesChanged=0
    const counts=actions.map(()=>0)
    for(const [i,g] of games.entries()){
      const {seed,enemy,seat,condition,result,timeout,sample}=g
      assert.deepEqual({seed,enemy,seat,condition},rows[i])
      assert.ok([-1,0,1].includes(result)&&g.ticks>0&&g.ticks<=limit&&(!timeout||!result&&g.ticks===limit))
      ticks+=g.ticks
      if(id!=='Ribbon'){
        assert.ok(sample.frames<=g.ticks&&sample.changed>=0&&sample.changed<=sample.frames)
        counts.forEach((_,j)=>{
          const k=sample.counts[j]
          assert.ok(Number.isInteger(k)&&k>=0)
          if(id==='Fixed'&&j!==training.bestNonzero)assert.equal(k,0)
          counts[j]+=k
          if(j)interventions+=k
        })
        changed+=sample.changed
        frames+=sample.frames
        if(sample.changed)gamesChanged++
        else{
          const base=records.Ribbon[i]
          assert.deepEqual([g.ticks,g.result,g.timeout],[base.ticks,base.result,base.timeout])
        }
      }
    }
    const subset=roster=>summarize(games.filter(g=>Object.hasOwn(roster,g.enemy)))
    const decisions=counts.reduce((x,y)=>x+y)
    reports[id]={...summarize(games),train:subset(spec.train),held:subset(spec.held),
      rivals:Object.fromEntries(Object.keys(rivals).map(k=>[k,subset({[k]:1})])),
      ...(frames?{counts,decisions,interventions,gamesChanged,changed,frames,
        interventionRate:interventions/(decisions||1),changeRate:changed/frames,
        vsPilot:transitions(games,records.Ribbon,seed)}:{}),
      ...(id==='Contrast'?{vsFixed:transitions(games,records.Fixed,seed)}:{})}
  }
  assert.equal(ticks,usage.ticks)
  return reports
}
export async function evaluate(fit,seed,n,limit=1500){
  const players=policies(fit,true),rows=plan(seed,n)
  const records=Object.fromEntries(ids.map(k=>[k,[]]))
  const usage=await withPool(async(play,usage)=>{
    const size=usage.workers*3
    for(let i=0;i<rows.length;i+=size){
      if(existsSync('runs/s7/STOP'))throw Error('Stopped')
      const batch=rows.slice(i,i+size)
      const games=await play(batch.flatMap(g=>ids.map(k=>job(players[k],rivals[g.enemy],g.seed,g.seat,g.condition,limit))))
      for(const [j,{seed,seat,condition,result,ticks,timeout,sample}] of games.entries()){
        const enemy=batch[Math.floor(j/ids.length)].enemy
        records[ids[j%ids.length]].push({seed,seat,condition,enemy,result,ticks,timeout,...(sample?{sample}:{})})
      }
      console.log('Contrast',usage.jobs,usage.ticks,Math.round(usage.ms))
    }
  },Number(process.env.S4_MAX_WORKERS||2))
  const result={training:fit.training,seed,n,limit,records,usage}
  return {...result,reports:analyze(result)}
}
if(import.meta.main){
  const [name,path,first,n]=process.argv.slice(2)
  assert.match(name,/^contrast-[a-z0-9-]+$/)
  const fit=path==='-'?bundled():JSON.parse(readFileSync(path)),result=await evaluate(fit,+first,+n)
  for(const [id,q] of Object.entries(result.reports))
    console.log(id,q.w,q.l,q.d,q.points,q.held.points,q.counts,q.interventionRate,q.changeRate,q.vsPilot?.points,q.vsFixed?.points)
  for(const [id,x] of [[name,result],[name+'-model',policies(fit).Contrast]]){
    if(process.env.CONTRAST_TEMP==='1')writeFileSync('/private/tmp/'+id+'.json',JSON.stringify(x),{flag:'wx'})
    else save('runs/s7/'+id+'.json',x)
  }
}
