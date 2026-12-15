import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
import {grade} from '../formation/evolve.js'
import {benchmark,lineage,sameLineage} from './lineage.js'
import {selection,choiceSeed,expand,panels,schedule} from './ledger.js'
import {plan,factories,rivals,modes,confirmationRivals} from './challenge.js'

const cluster=rows=>rows.map(g=>({...g,enemy:g.condition+'/'+g.enemy,condition:'mixed'}))
const measure=(rows,seed)=>({...summarize(rows),ci:interval(rows,null,4000,seed)})
const delta=(a,b,seed)=>interval(a,b,4000,seed)
function duplicates(rows,names){
  const pairs={}
  for(const [i,a] of names.entries())for(const b of names.slice(i+1)){
    const left=rows.filter(g=>g.enemy===a),right=rows.filter(g=>g.enemy===b)
    assert.equal(left.length,right.length)
    let same=0
    for(const [j,r] of left.entries()){
      const s=right[j]
      assert.ok(r.seed===s.seed&&r.seat===s.seat&&r.condition===s.condition&&r.player===s.player)
      if(r.result===s.result&&r.ticks===s.ticks&&r.timeout===s.timeout)same++
    }
    if(same)pairs[a+'/'+b]=[same,left.length]
  }
  return pairs
}
function overlapByMode(games,names){
  return Object.fromEntries(Object.keys(modes).map(mode=>[mode,duplicates(games.filter(g=>g.condition===mode),names)]))
}
function evaluation(params,ledger,saved){
  const {seed,conditions}=params
  assert.equal(ledger.length,2)
  const games=ledger.map(triples=>expand(schedule(params),triples))
  const groups={All:()=>true,Held:g=>g.enemy!=='Kestrel',OtherFive:g=>!['Kestrel','Pulse'].includes(g.enemy)}
  for(const enemy of benchmark)groups[enemy]=g=>g.enemy===enemy
  for(const mode of conditions){
    groups[mode]=g=>g.condition===mode
    groups[mode+'-held']=g=>g.condition===mode&&g.enemy!=='Kestrel'
  }
  const original={},summary={}
  for(const [name,filter] of Object.entries(groups)){
    const [a,b]=games.map(rows=>cluster(rows.filter(filter)))
    const paired=delta(b,a,seed)
    original[name]={Citadel:summarize(a),Formation:summarize(b),delta:paired}
    summary[name]={Citadel:measure(a,seed),Formation:measure(b,seed),delta:paired}
  }
  if(saved)assert.deepEqual(original,saved.results)
  summary.duplicates=duplicates(games.flat(),benchmark)
  if(conditions.includes('native')){
    for(const [i,name] of ['Citadel','Formation'].entries()){
      const [plain,settled]=conditions.map(mode=>games[i].filter(g=>g.condition===mode).map(g=>({...g,condition:'paired'})))
      summary[name+'SettledMinusNative']=delta(settled,plain,seed)
    }
  }else summary.fixedModeDelta=delta(games[1],games[0],seed)
  return summary
}
export function historyReport(ledger,source){
  const {players,...training}=lineage(ledger.history)
  const names=Object.keys(players)
  sameLineage(players.Champion,read('season7/garrison/local.json'))
  assert.equal(ledger.selection.length,names.length)
  const games=ledger.selection.map(t=>expand(selection(),t))
  const ranks=games.map((rows,i)=>({id:names[i],...grade(rows)})).sort((a,b)=>b.fitness-a.fitness)
  if(source)assert.deepEqual(ranks,source.pick.ranks)
  assert.equal(ranks[0].id,'Champion')
  const choice=ranks.map(r=>{
    const rows=games[names.indexOf(r.id)]
    return {...r,ci:interval(rows,null,4000,choiceSeed),
      winnerMinus:delta(games[names.indexOf('Champion')],rows,choiceSeed)}
  })
  return {training,choice,primary:evaluation(panels.primary,ledger.primary,source?.primary),
    secondary:evaluation(panels.secondary,ledger.secondary,source?.secondary)}
}
export function freshReport(triples){
  const all=expand(plan(),triples),seed=1335000000
  const direct={},field={}
  const duels=all.filter(g=>factories.includes(g.enemy)),games=all.filter(g=>rivals.includes(g.enemy))
  const groups={All:()=>true,Recent:g=>rivals.slice(0,3).includes(g.enemy),NoAurora:g=>g.enemy!=='Aurora'}
  for(const enemy of rivals)groups[enemy]=g=>g.enemy===enemy
  for(const mode of Object.keys(modes))groups[mode]=g=>g.condition===mode
  for(const [label,filter] of Object.entries(groups)){
    const rows=factories.map(k=>games.filter(g=>g.player===k&&filter(g)))
    field[label]=Object.fromEntries(factories.map((k,i)=>[k,{...measure(rows[i],seed),
      vsQuay:delta(rows[i],rows[1],seed),vsPincer:delta(rows[i],rows[2],seed)}]))
  }
  for(const [i,player] of factories.entries())for(const enemy of factories.slice(i+1)){
    const rows=duels.filter(g=>g.player===player&&g.enemy===enemy)
    const scores=direct[player+'/'+enemy]={All:measure(rows,seed)}
    for(const mode of Object.keys(modes))scores[mode]=measure(rows.filter(g=>g.condition===mode),seed)
  }
  const scaledOverlap=duplicates(duels.filter(g=>g.player==='Scaled'),['Quay','Pincer'])
  return {jobs:all.length,ticks:summarize(all).ticks,direct,field,scaledOverlap,byMode:overlapByMode(games,rivals),duplicates:duplicates(games,rivals)}
}
export function confirmationReport(triples){
  const all=expand(plan(true),triples),seed=1336000000
  const groups={All:()=>true,Recent:g=>['Aurora','Bastion'].includes(g.enemy),
    NoKestrel:g=>g.enemy!=='Kestrel',NoAurora:g=>g.enemy!=='Aurora'}
  for(const enemy of confirmationRivals)groups[enemy]=g=>g.enemy===enemy
  for(const mode of Object.keys(modes))groups[mode]=g=>g.condition===mode
  const field={}
  for(const [name,filter] of Object.entries(groups)){
    const [a,b]=['Quay','Pincer'].map(k=>all.filter(g=>g.player===k&&filter(g)))
    field[name]={Quay:measure(a,seed),Pincer:measure(b,seed),delta:delta(b,a,seed)}
  }
  return {jobs:all.length,ticks:summarize(all).ticks,field,byMode:overlapByMode(all,confirmationRivals),duplicates:duplicates(all,confirmationRivals)}
}
