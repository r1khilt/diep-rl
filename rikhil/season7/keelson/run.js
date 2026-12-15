import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {primary} from './bench.js'
import {createKeelson} from './index.js'
import {game} from './game.js'
const path=k=>new URL('./'+k+'.json',import.meta.url)
export const save=(k,v)=>writeFileSync(path(k),JSON.stringify(v))
export const load=k=>JSON.parse(readFileSync(path(k)))
export function tasks(seed,n,modes,bench){
  const rows=[]
  for(let i=0;i<n;i++)for(const mode of modes)for(const enemy of Object.keys(bench)){
    for(const seat of [0,1])rows.push({mode,seed,enemy,seat})
    seed++
  }
  return rows
}
export function trial(task,bench,model){
  return game(bench[task.enemy],task,(base,side)=>createKeelson(model,side,base))
}
export function paired(task,bench,models){
  const results=models.map(m=>trial(task,bench,m))
  for(const g of results){
    assert.equal(g[4].at,results[0][4].at)
    assert.deepEqual(g[4].vector,results[0][4].vector)
  }
  return [task,results]
}
export const stages={
  train:[2144520000,8,["standard","open"],primary,[0,1,4].map(fixed=>({fixed}))],
  screen:[2144510000,1,['standard','open'],primary,[0,1,2,3].map(fixed=>({fixed}))]
}
if(import.meta.main)for(const stage of process.argv.slice(2)){
  const [seed,n,modes,bench,models]=stages[stage],rows=[]
  for(const task of tasks(seed,n,modes,bench)){
    rows.push(paired(task,bench,models))
    if(rows.length%8===0){
      save(stage,{models,rows})
      console.log(stage,rows.length,models.map((_,i)=>[1,0,-1].map(v=>rows.filter(r=>r[1][i][0]===v).length)))
    }
  }
  save(stage,{models,rows})
}
