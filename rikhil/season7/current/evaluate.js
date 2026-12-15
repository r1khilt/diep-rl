import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job,summarize} from '../league.js'
import {interval} from '../stats.js'
import {initial} from './es.js'
import {compile} from './index.js'

const groups={anchors:['Helm','Tidal'],other:['Cover','Duelist'],held:['Breach','Shadow','Flow','Contrast']}
export const enemies=Object.values(groups).flat()
const modes=['standard','arena','open','physics']
export function starts(seed,n){
  assert.ok(Number.isInteger(n)&&n>0&&n<=128)
  assert.ok(Number.isInteger(seed)&&seed>=1019000000&&seed+n*modes.length*enemies.length<=1020000000)
  return Array.from({length:n*modes.length*enemies.length},(_,j)=>({
    enemy:enemies[j%enemies.length],condition:modes[Math.floor(j/enemies.length)%modes.length],seed:seed+j}))
}
export function packet(c,run,seed,n){
  starts(seed,n)
  assert.equal(run.phase,'done')
  assert.equal(run.seed,c.seed)
  assert.equal(run.variant,c.variant)
  const {current,...pilot}=run.model
  assert.deepEqual(pilot,c.pilot)
  const {weights,...policy}=current
  assert.deepEqual(policy,c.policy)
  compile(weights)
  const chosen=run.selection.chosen
  assert.deepEqual(weights,chosen==='ema'?run.ema:run.history.find(h=>'epoch'+h.epoch===chosen)?.w)
  const rivals=Object.fromEntries(enemies.map(k=>[k,c.rivals[k]??c.held[k]]))
  for(const k of groups.held)assert.ok(c.held[k]&&!c.rivals[k])
  assert.ok(Object.values(rivals).every(Boolean))
  const actor=x=>({...pilot,current:{...current,...x,collect:true}})
  const models={Tidal:pilot,noop:actor({weights:initial(c.seed)}),Current:actor({})}
  if(policy.memory)models.stateless=actor({memory:false})
  return {seed,n,limit:1500,rivals,models,variant:run.variant,trainSeed:run.seed,chosen}
}
const key=g=>[g.seed,g.seat,g.condition,g.enemy]
const outcome=g=>[g.result,g.ticks,g.timeout,g.hp,g.hurt]
export function analyze({records,seed,n}){
  const schedule=starts(seed,n),base=records.Tidal,stats={}
  assert.ok(base&&records.noop&&records.Current)
  assert.equal(base.length,2*schedule.length)
  for(const [i,g] of base.entries()){
    const s=schedule[i>>1]
    assert.deepEqual(key(g),[s.seed,i%2,s.condition,s.enemy])
  }
  for(const [id,rows] of Object.entries(records)){
    assert.equal(rows.length,base.length)
    const totals={frames:0,active:0,changed:0,move:0,aim:0}
    const magnitude=[0,0,0,0]
    const transitions=Array.from({length:3},()=>[0,0,0])
    for(const [i,g] of rows.entries()){
      assert.deepEqual(key(g),key(base[i]))
      assert.ok([-1,0,1].includes(g.result))
      transitions[1-base[i].result][1-g.result]++
      if(id==='Tidal')continue
      const s=g.sample
      assert.ok(s.frames===g.ticks&&s.active<=s.frames&&s.changed<=s.active)
      if(id==='noop')assert.equal(s.changed,0)
      if(!s.changed)assert.deepEqual(outcome(g),outcome(base[i]),'Inactive controller diverged')
      for(const k of Object.keys(totals))totals[k]+=s[k]
      for(let j=0;j<4;j++){
        assert.ok(Number.isFinite(s.abs[j])&&s.abs[j]>=0&&s.abs[j]<=s.active)
        magnitude[j]+=s.abs[j]
      }
    }
    const scope=names=>g=>names.includes(g.enemy)
    const compare=(mask=()=>true)=>{
      const subset=rows.filter(mask)
      return {...summarize(subset),delta:interval(subset,base.filter(mask),4000,seed)}
    }
    stats[id]={...compare(),transitions,
      groups:Object.fromEntries(Object.entries(groups).map(([k,names])=>[k,compare(scope(names))])),
      opponents:Object.fromEntries(enemies.map(k=>[k,summarize(rows.filter(scope([k])))])),
      conditions:Object.fromEntries(modes.map(k=>[k,summarize(rows.filter(g=>g.condition===k))]))}
    if(id!=='Tidal')stats[id].interventions={...totals,meanAbsolute:magnitude.map(x=>x/(totals.active||1))}
  }
  if(records.stateless)stats.Current.vsStateless=interval(records.Current,records.stateless,4000,seed)
  return stats
}
export async function evaluate(name,spec){
  assert.match(name,/^current-[a-z0-9-]+$/)
  const {models,rivals,seed,n,limit,variant,trainSeed,chosen}=spec
  assert.equal(limit,1500)
  const ids=Object.keys(models),records=Object.fromEntries(ids.map(k=>[k,[]]))
  const checkpoint=(phase,usage,extra={})=>save('runs/s7/'+name+'.json',
    {phase,seed,n,variant,trainSeed,chosen,limit,usage,records,...extra})
  const schedule=starts(seed,n)
  await withPool(async(play,usage)=>{
    for(let j=0;j<schedule.length;j+=12){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const chunk=schedule.slice(j,j+12)
      const jobs=chunk.flatMap(s=>[0,1].flatMap(seat=>ids.map(id=>
        job(models[id],rivals[s.enemy],s.seed,seat,s.condition,limit))))
      const games=await play(jobs)
      for(const [i,g] of games.entries()){
        const enemy=chunk[Math.floor(i/(2*ids.length))].enemy
        records[ids[i%ids.length]].push({...g,enemy})
      }
      checkpoint('evaluating',usage)
      console.log(name,usage.jobs,usage.ticks,Math.round(usage.ms/1000))
    }
    const stats=analyze({records,seed,n})
    checkpoint('done',usage,{stats})
    for(const [id,q] of Object.entries(stats))console.log(id,q.w,q.l,q.d,q.delta)
  },Number(process.env.S4_MAX_WORKERS||3))
}
if(import.meta.main){
  const [name,input,run,seed,n]=process.argv.slice(2)
  if(run){
    assert.match(name,/^current-[a-z0-9-]+$/)
    const spec=packet(read(input),read(run),+seed,+n)
    save('runs/s7/'+name+'-in.json',spec)
    console.log(name,starts(+seed,+n).length*Object.keys(spec.models).length*2,'games')
  }else await evaluate(name,read(input))
}
