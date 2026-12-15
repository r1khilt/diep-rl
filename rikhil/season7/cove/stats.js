import {rng} from '../../sim/engine.js'
import assert from 'node:assert/strict'
import {regular,half} from './setup.js'
const round=x=>Math.round(1e6*x)/1e6+0
export const delivery=k=>regular.includes(k)?'regular':half.includes(k)?'half':'irregular'
export function summary(rows,ids,comparisons,draws=4000){
  assert.ok(rows.length%2===0&&rows.length)
  const arms={}
  for(const [i,id] of ids.entries()){
    const games=rows.map(r=>r[1][i])
    const wdl=[1,0,-1].map(k=>games.filter(g=>g[0]===k).length)
    const score=round((wdl[0]+.5*wdl[1])/rows.length)
    arms[id]={wdl,score,meanTicks:round(games.reduce((n,g)=>n+g[1],0)/rows.length),
      outerUsage:games.filter(g=>g[2]>0).length,earlyLoss:games.filter(g=>g[0]<0&&g[1]<=350).length}
  }
  const sets=new Map()
  for(let i=0;i<rows.length;i+=2){
    const [task,g]=rows[i],[next,h]=rows[i+1]
    assert.equal(task.seat,0)
    assert.deepEqual({...task,seat:1},next)
    const key=task.mode+'/'+task.enemy
    if(!sets.has(key))sets.set(key,[])
    sets.get(key).push(g.map((q,j)=>[q[0]+h[j][0],Number(q[0]<0)+Number(h[j][0]<0)]))
  }
  const paired={}
  for(const [base,candidate] of comparisons){
    const i=ids.indexOf(base),j=ids.indexOf(candidate)
    assert.ok(i>=0&&j>=0)
    const grid=[[0,0,0],[0,0,0],[0,0,0]]
    let score=0,loss=0
    for(const [,g] of rows){
      const a=g[i][0],b=g[j][0]
      grid[1-a][1-b]++
      score+=(b-a)/2
      loss+=Number(b<0)-Number(a<0)
    }
    const result={score:round(score/rows.length),loss:round(loss/rows.length),grid}
    if(sets.size*2<rows.length&&draws){
      const random=rng(1796999100),scores=[],losses=[]
      for(let k=0;k<draws;k++){
        let s=0,l=0
        for(const set of sets.values())for(let m=0;m<set.length;m++){
          const v=set[Math.floor(random()*set.length)]
          s+=v[j][0]-v[i][0]
          l+=v[j][1]-v[i][1]
        }
        scores.push(s/(2*rows.length))
        losses.push(l/rows.length)
      }
      const ci=a=>{
        a.sort((a,b)=>a-b)
        return [round(a[Math.floor(draws*.025)]),round(a[Math.floor(draws*.975)])]
      }
      result.interval=ci(scores);result.lossInterval=ci(losses)
    }
    paired[candidate+'Vs'+base]=result
  }
  return {n:rows.length,arms,paired}
}
