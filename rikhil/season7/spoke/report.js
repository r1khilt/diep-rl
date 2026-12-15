import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {digest} from '../matched.js'
import {rng} from '../../sim/engine.js'
import {design,load,choose,guarded,selective} from './run.js'
export const studies=['screen','check','control','weave','fit','lane','fresh','novel','opening','others','retest','outside','confirm','transfer','rare','speed','audit','radial','rapid','mirror']
const pct=n=>Math.round(1e5*n)/1e5
const sum=a=>a.reduce((s,x)=>s+x,0)
const score=(rows,k)=>pct(sum(rows.map(r=>(1+r[1][k][0])/2))/rows.length)
// Keep each seed's two seats together. Vary only the starting layouts
// within an opponent and delivery setting, preserving the balanced mix.
export function paired(rows,ref=0,k=1){
  const groups=new Map(),signs=[0,0,0]
  for(let i=0;i<rows.length;i+=2){
    const [a]=rows[i],[b]=rows[i+1]
    assert.equal(a.seat,0)
    assert.deepEqual({...a,seat:1},b)
    const id=a.enemy+'-'+a.mode
    if(!groups.has(id))groups.set(id,[])
    let change=0
    for(const [,g] of [rows[i],rows[i+1]]){
      const delta=(g[k][0]-g[ref][0])/2
      change+=delta
      signs[1-Math.sign(delta)]++
    }
    groups.get(id).push(change)
  }
  const random=rng(1965100000)
  const draws=groups.size===rows.length/2?null:Array.from({length:4000},()=>{
    let change=0
    for(const set of groups.values())for(let i=0;i<set.length;i++)change+=set[Math.floor(random()*set.length)]
    return change/rows.length
  }).sort((a,b)=>a-b)
  const wdl=j=>[1,0,-1].map(q=>rows.filter(r=>r[1][j][0]===q).length)
  const fastWins=j=>rows.filter(r=>r[1][j][0]===1&&r[1][j][1]<=350).length
  const losses=j=>rows.filter(r=>r[1][j][0]===-1&&r[1][j][1]<=350).length
  return {n:rows.length,ref,k,score:[score(rows,ref),score(rows,k)],wdl:[wdl(ref),wdl(k)],signs,
    early:[losses(ref),losses(k)],fastWins:[fastWins(ref),fastWins(k)],active:rows.filter(r=>r[1][k][2]>0).length,
    delta:pct(sum([...groups.values()].flat())/rows.length),interval:draws&&[pct(draws[100]),pct(draws[3899])]}
}
export function report(stage,packet){
  const {players,tasks,bench}=design(stage)
  const {arms,rows}=packet
  assert.deepEqual(arms,players.map(p=>p.spoke??null))
  assert.deepEqual(tasks,rows.map(r=>r[0]))
  for(const [,games] of rows){
    assert.equal(games.length,arms.length)
    for(const [r,t,a] of games){
      assert.ok([-1,0,1].includes(r))
      assert.ok(Number.isSafeInteger(t)&&t>0&&t<=1500)
      assert.ok(Number.isSafeInteger(a)&&a>=0&&a<=t)
    }
  }
  const stats={duels:rows.length*arms.length,ticks:sum(rows.flatMap(r=>r[1].map(g=>g[1]))),
    hash:digest(rows),roster:digest(bench),scores:arms.map((_,i)=>score(rows,i))}
  if(['fresh','novel','opening','others','retest','outside','confirm','transfer','rare','speed','audit','radial','rapid','mirror'].includes(stage)){
    stats.paired=paired(rows)
    if(stage==='mirror'){stats.rapid=paired(rows,2,3);return stats}
    if(stage==='fresh')stats.haven=paired(rows,2)
    if(['others','outside','rare','transfer','audit'].includes(stage)){
      stats.triggers=Object.fromEntries(Object.keys(bench).map(id=>[id,rows.filter(r=>r[0].enemy===id&&r[1][1][2]>0).length]).filter(([,v])=>v))
      return stats
    }
    for(const field of ['mode','enemy']){
      stats[field]={}
      for(const id of new Set(tasks.map(t=>t[field])))stats[field][id]=paired(rows.filter(r=>r[0][field]===id))
    }
    if(stage==='retest'||stage==='confirm'||stage==='speed'||stage==='radial'||stage==='rapid'){
      const novel=r=>/\d$/.test(r[0].enemy)
      stats.newMutations=paired(rows.filter(novel))
      stats.fixedOpenings=paired(rows.filter(r=>!novel(r)))
    }
    for(const prefix of (['radial','rapid'].includes(stage)?['Octo']:['Auto','Octo']))stats[prefix]=paired(rows.filter(r=>r[0].enemy.startsWith(prefix)))
  }
  return stats
}
if(import.meta.main){
  assert.deepEqual(choose(load('fit')),load('local'))
  assert.deepEqual(guarded(load('local')),load('guarded'))
  assert.deepEqual(selective(load('candidate')),load('selective'))
  const records={}
  for(const stage of studies){
    records[stage]=report(stage,load(stage))
    console.log(stage,records[stage].paired??records[stage].scores)
  }
  const total={duels:sum(studies.map(k=>records[k].duels)),ticks:sum(studies.map(k=>records[k].ticks))}
  const [pilot,,haven]=design('fresh').players
  console.log(total)
  writeFileSync(new URL('./report.json',import.meta.url),JSON.stringify({pilot:digest(pilot),rapid:digest(design('rapid').players[0]),haven:digest(haven),total,records}))
}
