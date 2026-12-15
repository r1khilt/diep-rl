import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import {plan,spec} from './pool.js'
import {accept} from './index.js'
import {names} from './vision.js'
export const load=k=>read('season7/bulwark/'+k+'.json')
export function unpack(data,settings){
  assert.deepEqual(data.settings,settings)
  const jobs=plan(settings),views=new Map()
  assert.equal(data.records.length,jobs.length)
  return data.records.map(([x,a,b],i)=>{
    const job=jobs[i],key=[job.condition,job.seat,job.seed].join('/')
    assert.equal(x.length,names.length)
    assert.ok(x.every(Number.isInteger))
    if(views.has(key))assert.deepEqual(x,views.get(key))
    else views.set(key,x)
    function game(record){
      const [result,ticks,end,hp,other]=record
      assert.equal(record.length,5)
      assert.ok(record.every(Number.isInteger)&&ticks>0&&ticks<=job.limit)
      assert.equal(result,Number(hp>0)-Number(other>0))
      assert.equal(end,Number(hp>0&&other>0))
      if(end)assert.equal(ticks,job.limit)
      return {...job,result,ticks,timeout:!!end}
    }
    return {x,a:game(a),b:game(b),seed:job.seed,y:(b[0]-a[0])/2}
  })
}
export const families={
  Clear:{features:[0],depth:1,min:32,zero:true},
  Sight:{features:[0,1,2,3,4,10],depth:1,min:48},
  Bearing:{features:[5,6,7,8,9],depth:1,min:48},
  Stump:{depth:1,min:48},
  Tree:{depth:2,min:48},
  Local:{depth:3,min:24}}
export function fit(rows,{features=names.map((_,i)=>i),depth,min,zero=false}){
  // Least-squares splits on paired point differences. Retain the incumbent
  // when a terminal node is exactly tied.
  function grow(list,level){
    const sum=list.reduce((s,r)=>s+r.y,0),leaf={keep:sum>=0}
    if(level===depth||list.length<min*2)return leaf
    let best=sum*sum/list.length,choice
    for(const feature of features){
      const ordered=list.toSorted((a,b)=>a.x[feature]-b.x[feature])
      let left=0
      for(let i=1;i<=ordered.length-min;i++){
        left+=ordered[i-1].y
        const cut=ordered[i-1].x[feature]
        if(i<min||cut===ordered[i].x[feature]||zero&&cut!==0)continue
        const gain=left**2/i+(sum-left)**2/(list.length-i)
        if(gain>best+1e-10){best=gain;choice={feature,cut,i,ordered}}
      }
    }
    if(!choice)return leaf
    const {feature,cut,i,ordered}=choice
    const low=grow(ordered.slice(0,i),level+1),high=grow(ordered.slice(i),level+1)
    if(low.keep!==undefined&&low.keep===high.keep)return low
    return {feature,cut,low,high}
  }
  return grow(rows,0)
}
export function report(rows,use,seed){
  const output={}
  for(const key of ['All','danny','open','danny-Quay','danny-Pincer','open-Quay','open-Pincer']){
    const [mode,enemy]=key.split('-')
    const games=rows.filter(r=>mode==='All'||r.a.condition===mode&&(!enemy||r.a.enemy===enemy))
    const pack=list=>list.map(g=>({...g,enemy:g.condition+'/'+g.enemy,condition:'shared'}))
    const a=pack(games.map(r=>r.a)),b=pack(games.map(r=>r.b)),c=pack(games.map(r=>use(r)?r.b:r.a))
    const diff=(x,y)=>interval(x,y,4000,seed)
    output[key]={Aurora:summarize(a),Bastion:summarize(b),Gate:summarize(c),kept:games.filter(use).length,
      base:diff(b,a),vsBastion:diff(c,b),vsAurora:diff(c,a)}
  }
  return output
}
export function select(data){
  const rows=unpack(data,spec),scores={}
  for(const [key,settings] of Object.entries(families)){
    const folds=Array.from({length:6},(_,j)=>fit(rows.filter(r=>r.seed%6!==j),settings))
    const use=r=>accept(folds[r.seed%6],r.x)
    const tree=fit(rows,settings)
    const held=rows.filter(use),score=summarize(rows.map(r=>use(r)?r.b:r.a))
    scores[key]={tree,kept:held.length,...score}
  }
  const rank=Object.keys(scores).filter(k=>scores[k].tree.feature!==undefined)
    .sort((a,b)=>scores[b].points-scores[a].points)
  if(!rank.length)throw Error('No nonconstant gate')
  const chosen=rank[0],tree=scores[chosen].tree
  const folds=Array.from({length:6},(_,j)=>fit(rows.filter(r=>r.seed%6!==j),families[chosen]))
  const held=report(rows,r=>accept(folds[r.seed%6],r.x),spec.seed)
  return {scores,chosen,tree,held}
}
if(import.meta.main)console.log(JSON.stringify(select(load('train'))))
