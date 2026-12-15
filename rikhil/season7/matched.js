// Validate complete cross.js batches before comparing two controllers.
// Our bootstrap unit is the starting layout. All opponents share a layout
// within a mode, and the two seats always stay together.
import assert from 'node:assert/strict'
import {summarize} from './league.js'
import {interval} from './stats.js'
import {createHash} from 'node:crypto'

export const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
export function design({bench,modes,seed,n,limit}){
  const enemies=Object.keys(bench)
  assert.ok(enemies.length&&modes.length&&new Set(modes).size===modes.length)
  assert.ok(Number.isSafeInteger(seed)&&seed>0&&Number.isSafeInteger(n)&&n>0&&n<=10000)
  assert.ok(Number.isSafeInteger(limit)&&limit>0)
  return {enemies,modes,seed,n,limit}
}
export function schedule({enemies,modes,seed,n}){
  return modes.flatMap((condition,j)=>enemies.flatMap(enemy=>Array.from({length:2*n},(_,i)=>({
    enemy,condition,seed:seed+j*10000+(i>>1),seat:i%2}))))
}
export function checked(raw,input,expected){
  const schema=design(expected)
  const {enemies,modes,n,seed,limit}=schema,ids=Object.keys(input.players)
  assert.ok(ids.length)
  assert.deepEqual(input,{bench:expected.bench,modes,players:expected.players,detail:true})
  assert.deepEqual([raw.seed,raw.n,raw.limit],[seed,n,limit])
  const by={},plan=schedule(schema)
  let index=0,ticks=0
  for(const id of ids){
    const games=by[id]=[]
    for(const m of modes)for(const enemy of enemies){
      const {rows,...cell}=raw.rows[index++]
      assert.equal(rows.length,2*n)
      for(const row of rows){
        const {condition,seed,seat,result,ticks:t,timeout}=row
        assert.deepEqual({condition,seed,seat,enemy},plan[games.length])
        assert.ok([-1,0,1].includes(result)&&Number.isInteger(t)&&t>0&&t<=limit)
        assert.ok(typeof timeout==='boolean'&&(!timeout||result===0&&t===limit))
        games.push({...row,enemy})
        ticks+=t
      }
      assert.deepEqual(cell,{id,enemy,m,...summarize(rows)})
    }
  }
  assert.equal(index,raw.rows.length)
  assert.equal(raw.usage.jobs,ids.length*plan.length)
  assert.equal(raw.usage.ticks,ticks)
  return by
}
export function replay(schema,outcomes){
  const plan=schedule(schema)
  assert.equal(plan.length,outcomes.length)
  return plan.map((g,i)=>{
    const result=outcomes[i]
    assert.ok([-1,0,1].includes(result))
    return {...g,result}
  })
}
export function difference(games,baseline,seed=73119){
  const loss=rows=>rows.map(g=>({...g,result:g.result===-1?1:-1}))
  return {points:interval(games,baseline,4000,seed),losses:interval(loss(games),loss(baseline),4000,seed)}
}
