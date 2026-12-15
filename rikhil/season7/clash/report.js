// Cross-engine portability is tested separately. This is a primary-engine
// development panel, with the two seats and every rival sharing a start.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {types} from '../builds.js'
import {summarize} from '../league.js'
import {seed,n,limit,rivals,core,bank,panel} from './recipe.js'
import {gated} from './tidal.js'
import {follow,later,comparisons,samples} from './follow.js'
import {checked,design,digest,difference,replay} from '../matched.js'
import {interval} from '../stats.js'
import {transitions} from '../duelist/diagnose.js'
import {film} from '../film.js'

export const roster={...core,...gated,...bank,...later}
const groups={...Object.fromEntries([...Object.keys(core),...Object.keys(gated)].map(k=>[k.toLowerCase(),{[k]:roster[k]}])),candidates:bank,...follow}
const proto=panel(roster)
export const schema=design({...proto,seed,n,limit})
export const classes=Object.fromEntries(schema.enemies.map(k=>[k,types[rivals[k].build.tank].name]))
const groupNames=[...new Set(Object.values(classes))]
export function macro(rows){
  const bins=Object.fromEntries(groupNames.map(k=>[k,[]]))
  for(const g of rows)bins[classes[g.enemy]].push(g)
  const scores=Object.fromEntries(groupNames.map(k=>[k,summarize(bins[k]).points]))
  return {scores,mean:Object.values(scores).reduce((a,b)=>a+b)/groupNames.length}
}
const WLD=rows=>{const {w,l,d}=summarize(rows);return [w,l,d]}
export function stats(id,g,base){
  const policy=roster[id],other=r=>classes[r.enemy]!=='Spread Shot'
  const records=[]
  for(const m of schema.modes)for(const enemy of schema.enemies){
    const batch=g.filter(x=>x.condition===m&&x.enemy===enemy)
    assert.equal(batch.length,n*2)
    records.push([enemy,m,...WLD(batch)])
  }
  return {tank:types[policy.build.tank].name,build:policy.build.stats.toReversed(),hash:digest(policy),
    ...summarize(g),score:interval(g),delta:difference(g,base),macro:macro(g),records,
    mirror:WLD(g.filter(x=>!other(x))),rest:WLD(g.filter(other)),
    outcomes:g.map(x=>x.result)}
}

export function collect(){
  const all={},cells=[],usage={}
  for(const [key,players] of Object.entries(groups)){
    const stem='runs/s7/clash-'+key
    const r=read(stem+'.json'),input=read(stem+'-in.json')
    Object.assign(all,checked(r,input,{...panel(players),seed,n,limit}))
    cells.push(...r.rows)
    usage[key]=r.usage
  }
  const reports={},changes={}
  for(const [id,rows] of Object.entries(all)){
    reports[id]=stats(id,rows,all.Kestrel)
    const expanded=replay(schema,reports[id].outcomes)
    assert.deepEqual(expanded,rows.map(({seed,condition,seat,enemy,result})=>({seed,condition,seat,enemy,result})))
  }
  for(const [a,b] of [['Summit','Kestrel'],['Helm','Summit'],['Ribbon','Helm'],['Tidal','Ribbon'],['Tidal','Helm'],...comparisons]){
    const same=(x,y)=>x.result===y.result&&x.ticks===y.ticks&&x.hp.every((h,j)=>Math.abs(y.hp[j]-h)<1e-5)
    const altered=all[a].filter((g,i)=>!same(g,all[b][i]))
    changes[a+'-'+b]={...transitions(all[a],all[b],seed),changed:altered.length,
      rivals:[...new Set(altered.map(x=>x.enemy))],modes:[...new Set(altered.map(x=>x.condition))]}
  }
  const clips=film({...roster,...rivals},cells,[...samples,
    ['Tidal','Formation','open',1],['Tidal','Cover','standard',-1],['Tidal','Helm','lag',1],
    ['Tidal','Gale','arena',1],['Helm','Duelist','standard',1],['Tidal','Maple','lag',0]
  ])
  return {...schema,reports,changes,classes,usage,clips}
}
if(import.meta.main){
  const q=collect()
  save('dashboard/s7-clash.json',q)
  for(const [id,t] of Object.entries(q.reports).sort((a,b)=>b[1].points-a[1].points))
    console.log(id,t.w,t.l,t.d,+(t.points*100).toFixed(3),+(t.macro.mean*100).toFixed(3),t.mirror)
  for(const [id,c] of Object.entries(q.changes))
    console.log(id,...[c.points.mean,c.points.lo,c.points.hi].map(x=>(x*100).toFixed(3)),c.changed,c.rivals,c.modes)
}
