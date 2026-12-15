import assert from 'node:assert/strict'
import {digest} from '../matched.js'
import {schedule,load} from './setup.js'
import {design} from './trials.js'

export function comparison(key){
  assert.ok(['repeat','transfer','lighter'].includes(key))
  const [seed,n,conditions,bench,pilot,configs]=design(key)
  const data=load(key),{arms,rows}=data
  assert.equal(digest(data),load('ledger').stages[key].digest)
  assert.deepEqual(arms,configs)
  assert.deepEqual(rows.map(q=>q[0]),schedule(seed,n,conditions,bench))
  const base=key==='lighter'?'One':'Two'
  const players={[base]:pilot,Cove:{pilot,...arms[1]},Forecast:{pilot,...arms[2]}}
  const step=conditions.length*Object.keys(bench).length
  const spec={seed,n,bench,conditions,players,limit:1500},games={}
  for(const [i,id] of Object.keys(players).entries()){
    games[id]=Array.from({length:step},(_,j)=>Array.from({length:n*2},(_,v)=>{
      const [job,scores]=rows[2*(j+(v>>1)*step)+(v&1)],{mode:condition,...other}=job
      const [result,ticks]=scores[i]
      assert.ok([-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=spec.limit)
      return {...other,condition,result,ticks}
    })).flat()
  }
  return {base,spec,games,step}
}
