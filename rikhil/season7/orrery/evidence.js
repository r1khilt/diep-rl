// All cells hold paired terminal outcomes. The raw simulator and action
// logs stay private. Results on the old schedule are labelled separately.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {types} from '../builds.js'
import {estimate} from '../polar/score.js'
import {tasks,analyze as checkAway} from '../polar/away.js'
import {away} from './away.js'
import {analyze as fieldReport} from '../equinox/report.js'
import {schedule} from '../leeward/evaluate.js'
import {enemies} from '../leeward/games.js'
import {conversion,report as ablate} from './report.js'
import {analyze} from './repair.js'
import {audit,fresh,report as checkDetector} from './observe.js'
const get=(name,folder='orrery')=>read('season7/'+folder+'/'+name+'.json')
export function pairedLeeward(data){
  const {b,n,matched,details,all}=data
  assert.equal(b,0)
  assert.equal(n,8)
  const jobs=schedule(b,n)
  assert.equal(jobs.length,matched.length)
  const games=[0,1,2].map(j=>matched.map((row,i)=>{
    assert.equal(row.length,7)
    const {enemy,seat,mode,seed}=jobs[i]
    const tank=enemies[enemy].build.tank
    const result=row[j],ticks=row[j+3],changes=row[6]
    assert.ok([-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=1500)
    assert.ok(Number.isSafeInteger(changes)&&changes>=0&&changes<=row[5])
    if(!changes)assert.deepEqual([row[1],row[4]],[row[2],row[5]])
    return {enemy,seat,condition:mode,seed,tank,result,ticks,changes}
  }))
  const stats={games:0,ticks:0}
  function subset(take,summary){
    const set=games.map(rows=>rows.filter(take))
    const counts=set.map((rows,i)=>{
      const {mean,w,l,d}=estimate(rows,null,true,1609990000,1)
      const {games,ticks,...rest}=summary.scores[i]
      assert.deepEqual([w,l,d],[rest.w,rest.l,rest.d])
      assert.equal(rows.length,games)
      assert.equal(rows.reduce((s,r)=>s+r.ticks,0),ticks)
      return {mean,w,l,d}
    })
    assert.equal(set[2].filter(v=>v.changes>0).length,summary.activated)
    const pairs=set.slice(0,2).map((rows,i)=>{
      const delta=estimate(set[2],rows,true,1609990000)
      assert.deepEqual(delta,i?summary.vsGRU:summary.vsEquinox)
      return {new:counts[2],base:counts[i],delta,...conversion(set[2],rows)}
    })
    return {Reference:pairs[1],Equinox:pairs[0]}
  }
  function add(q){stats.games+=q.games;stats.ticks+=q.ticks}
  for(const count of all.scores)add(count)
  const whole=subset(()=>true,all),classes={}
  for(const [k,d] of Object.entries(details)){
    add(d.training)
    add(d.selection)
    const take=q=>q.enemy.startsWith(k)
    classes[enemies[k].build.tank]=subset(take,d.combined)
    subset(q=>q.enemy===k,d.original)
    subset(q=>take(q)&&q.enemy!==k,d.variants)
    for(const [mode,r] of Object.entries(d.modes))subset(q=>take(q)&&q.condition===mode,r)
  }
  assert.deepEqual(stats,data.usage)
  return {whole,classes}
}
function compact(data,label,source){
  const pair=rows=>Object.fromEntries(Object.entries(rows).map(([name,v])=>{
    const {base,new:after,grid,delta}=v
    const cells=grid.flat().reduce((a,b)=>a+b,0)
    assert.equal(cells,2*delta.starts)
    for(const [i,k] of ['l','d','w'].entries()){
      assert.equal(grid[i].reduce((s,v)=>s+v,0),base[k])
      assert.equal(grid.reduce((s,r)=>s+r[i],0),after[k])
    }
    return [name,{base,after,grid,delta}]
  }))
  const rows=q=>Object.fromEntries(Object.entries(q).map(([k,v])=>[k,pair(v)]))
  return {label,source,whole:pair(data.whole),classes:rows(data.classes),conditions:rows(data.modes??{})}
}
export function cameras(packet){
  const reports=checkAway(packet,away),jobs=tasks(away)
  const observations=Object.fromEntries(Object.entries(packet.records).map(([k,rows])=>[k,
    rows.map(([result,ticks],i)=>({...jobs[i],result,ticks,tank:away.bench[jobs[i].enemy].build.tank}))]))
  const result={}
  for(const key of ['native','settled']){
    const r=reports[key],take=g=>g.condition===key
    const groups=(v,test)=>{
      const choose=series=>series.filter(g=>take(g)&&test(g))
      const a=choose(observations.Orrery),b=choose(observations.Reference)
      return {Reference:{base:v.reference,new:v.candidate,delta:v.delta,...conversion(a,b)}}
    }
    const classes=Object.fromEntries(Object.entries(r.byClass).map(([k,v])=>[k,groups(v,g=>g.tank===Number(k))]))
    const whole=groups(r.classes,()=>true)
    result[key]=compact({whole,classes},'Orrery','Second simulator · '+key+' camera · same 720 layouts')
  }
  return result
}
export const published=['transfer','stress','alternate','field','changed','mirror']
export function reconstruct(panels=published){
  const initial=ablate('ablation',get('ablation'))
  assert.equal(initial.mismatches.length,0)
  const detector=[checkDetector(get('observe'),audit),checkDetector(get('offset'),fresh)]
  const followup=Object.fromEntries(['field','repeat','harder'].map(k=>[k,fieldReport(k,get(k,'equinox')).all]))
  const special=pairedLeeward(get('pilot','leeward'))
  const retest=analyze('regression',get('regression'),get('full','sextant'))
  const studies={
    leeward:compact(special,'Leeward','12 rivals · Rocketeer and Hybrid'),
    regression:compact(retest,'Narrow','Original 48 classes · repeated starts')
  }
  const titles={transfer:'18 rivals · mixed streams and traps',stress:'20 rivals · six other conditions',
    field:'48 classes · fresh starts',alternate:'48 classes · alternate pilots',
    changed:'20 rivals · new variants',mirror:'Eight Spread Shot rivals'}
  for(const k of panels){
    assert.ok(Object.hasOwn(titles,k))
    studies[k]=compact(analyze(k,get(k)),k==='transfer'?'Filtered':'Orrery',titles[k])
  }
  Object.assign(studies,cameras(get('away')))
  const names=Object.fromEntries(Object.values(studies).flatMap(s=>
    Object.keys(s.classes).map(k=>[k,types[k].name])))
  return {studies,names,detector,followup}
}
if(import.meta.main){
  const keys=process.argv.slice(2)
  const q=reconstruct(keys.length?keys:published)
  for(const [k,r] of Object.entries(q.studies)){
    const {after,delta}=r.whole.Reference
    console.log(k,after,delta)
  }
  save('dashboard/s7-orrery.json',q)
}
