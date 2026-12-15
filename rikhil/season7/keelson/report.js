import {rng} from '../../sim/engine.js'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {load,save} from './run.js'
import {plans} from './confirm.js'
const round=x=>Math.round(x*1e6)/1e6+0
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const total=a=>a.reduce((x,y)=>x+y,0)
const counts=games=>[1,0,-1].map(k=>games.filter(g=>g[0]===k).length)
function summarize(rows,i=1){
  const groups=new Map(),grid=Array.from({length:3},()=>[0,0,0])
  const delta=g=>[(g[i][0]-g[0][0])/2,Number(g[i][0]<0)-Number(g[0][0]<0)]
  const n=rows.length
  for(let j=0;j<n;j+=2){
    const [a,g]=rows[j],[b,h]=rows[j+1]
    assert.equal(a.seat,0)
    assert.deepEqual({...a,seat:1},b)
    const key=a.enemy+'/'+a.mode
    if(!groups.has(key))groups.set(key,[])
    const A=delta(g),B=delta(h)
    groups.get(key).push([A[0]+B[0],A[1]+B[1]])
    for(const q of [g,h])grid[1-q[0][0]][1-q[i][0]]++
  }
  const rand=rng(2144999100)
  const draws=Array.from({length:4000},()=>{
    let gain=0,loss=0
    for(const set of groups.values())for(let j=0;j<set.length;j++){
      const [x,y]=set[Math.floor(rand()*set.length)]
      gain+=x;loss+=y
    }
    return [gain/n,loss/n]
  })
  const compare=k=>{
    const d=draws.map(a=>a[k]).sort((a,b)=>a-b)
    return {change:round(total(rows.map(r=>delta(r[1])[k]))/n),
      interval:groups.size===n/2?null:[round(d[100]),round(d[3899])]}
  }
  const arms=[0,i].map(j=>{
    const games=rows.map(r=>r[1][j]),wdl=counts(games)
    return {wdl,score:round((wdl[0]+wdl[1]/2)/n),changed:games.filter(g=>g[4].changed>0).length,
      choices:[0,1,2,3,4].map(k=>games.filter(g=>g[4].choice===k).length)}
  })
  return {n,arms,grid,score:compare(0),loss:compare(1)}
}
export function report(){
  const stages={},metrics={},confirmation=[]
  const probe=load('probe')
  stages.probe={games:probe.length,ticks:total(probe.map(r=>r[1][1])),wdl:counts(probe.map(r=>r[1])),digest:hash(probe)}
  for(const key of ['screen','train',...Object.keys(plans)]){
    const data=load(key),rows=data.rows
    const games=rows.flatMap(([,g,rerun])=>rerun===false?[g[0]]:g)
    stages[key]={games:games.length,ticks:total(games.map(g=>g[1])),
      slots:rows.length*rows[0][1].length,digest:hash(data)}
    if(data.models){
      metrics[key]=data.models.slice(1).map((m,i)=>({arm:m.fixed,...summarize(rows,i+1)}))
    }else{
      confirmation.push(...rows)
      const by=k=>Object.fromEntries([...new Set(rows.map(r=>r[0][k]))].map(v=>
        [v,summarize(rows.filter(r=>r[0][k]===v))]))
      metrics[key]={overall:summarize(rows),enemy:by('enemy'),mode:by('mode'),seat:[0,1].map(seat=>
        [0,1].map(j=>counts(rows.filter(r=>r[0].seat===seat).map(r=>r[1][j]))))}
    }
  }
  metrics.combined=summarize(confirmation)
  const ledger={stages,games:total(Object.values(stages).map(s=>s.games)),
    ticks:total(Object.values(stages).map(s=>s.ticks)),model:hash(load('local'))}
  return {ledger,metrics}
}
if(import.meta.main){
  const {ledger,metrics}=report()
  save('ledger',ledger);save('report',metrics)
  console.log(ledger,metrics.combined)
}
