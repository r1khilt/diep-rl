import assert from 'node:assert/strict'
import {ids,audit,unpack} from './scale.js'
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {digest} from '../matched.js'

export function combine(shards,smoke=false){
  assert.deepEqual(shards.map(([q])=>q.shard),smoke?[0]:[1,2,3,4,5,6])
  const games=[],spec=shards[0][0]
  const times=ids.map(()=>0),updates=[0,0]
  const signature=q=>digest([q.bench,q.medium,q.modes,q.n,q.limit])
  const hash=signature(spec)
  const unique=new Set()
  let ticks=0
  for(const [q,data] of shards){
    assert.equal(signature(q),hash)
    const starts=audit(q,data)
    assert.ok(data.complete)
    for(const [i,start] of starts.entries()){
      assert.ok(!unique.has(start.seed))
      unique.add(start.seed)
      const row=data.rows[i]
      unpack(row,q.limit).forEach(({result,ticks:t},j)=>{
        ticks+=t
        games.push({...start,id:ids[j%5],seat:j<5?0:1,result,ticks:t})
      })
      for(let j=0;j<5;j++)times[j]+=row[10+j]
      for(let j=0;j<2;j++)updates[j]+=row[15+j]
    }
  }
  function panel(rows){
    const adaptive=rows.filter(r=>r.id==='Adaptive')
    return Object.fromEntries(ids.map(id=>{
      const by=rows.filter(r=>r.id===id)
      const [w,d,l]=[1,0,-1].map(v=>by.filter(r=>r.result===v).length)
      const diff=id==='Adaptive'?undefined:interval(adaptive,by,2000,1410900800)
      return [id,{w,d,l,points:(w+d/2)/by.length,diff}]
    }))
  }
  const timing=Object.fromEntries(ids.map((id,i)=>{
    const frames=games.reduce((s,g)=>s+(g.id===id?g.ticks:0),0)
    return [id,{frames,usPerFrame:times[i]/frames,updates:updates[i]}]
  }))
  return {hash,starts:unique.size,jobs:games.length,ticks,timing,all:panel(games),
    held:panel(games.filter(g=>spec.held.includes(g.enemy))),
    full:panel(games.filter(g=>g.condition!=='lag')),
    modes:Object.fromEntries(spec.modes.map(m=>[m,panel(games.filter(g=>g.condition===m))]))}
}
if(import.meta.main){
  const smoke=process.argv[2]==='smoke'
  const data=combine((smoke?[0]:[1,2,3,4,5,6]).map(n=>[
    read('runs/s7/posterior-'+n+'-in.json'),read('runs/s7/posterior-'+n+'.json')
  ]),smoke)
  save('runs/s7/posterior-'+(smoke?'smoke-':'')+'summary.json',data)
  console.log(data.jobs,data.ticks,data.all,data.timing)
}
