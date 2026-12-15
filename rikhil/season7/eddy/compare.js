import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {panels} from './verify.js'
import {file,baseline,schedule} from './games.js'
import {variants} from './secondary.js'

export function compare(id){
  assert.ok(['fixed','transfer'].includes(id))
  const [bench,seed,conditions,n]=panels[id],limit=1500
  const data=read(file(id)),weights=variants().Mirror
  const players={Variable:baseline,Eddy:{...baseline,eddy:weights}}
  assert.deepEqual(data.config,{seed,conditions,n,limit,enemies:Object.keys(bench)})
  assert.deepEqual(data.players,{Variable:null,Eddy:weights})
  const tasks=schedule(data.config),games={}
  let ticks=0
  for(const k in players){
    assert.equal(tasks.length,data.rows[k].length)
    games[k]=data.rows[k].map((row,i)=>{
      const q=tasks[i],[result,t,a,b,change]=row
      assert.equal(row.length,5)
      assert.ok(row.every(Number.isFinite)&&Number.isInteger(t)&&t>0&&t<=limit)
      assert.equal(result,Number(a>0)-Number(b>0))
      assert.ok(Number.isInteger(change)&&change>=0&&change<=t)
      if(!change)assert.deepEqual(row.slice(0,4),data.rows.Variable[i].slice(0,4))
      ticks+=t
      return {...q,tank:bench[q.enemy].build.tank,result,ticks:t}
    })
  }
  assert.equal(data.usage.jobs,2*tasks.length)
  assert.equal(data.usage.ticks,ticks)
  return {spec:{seed,n,limit,bench,players,conditions},games}
}
