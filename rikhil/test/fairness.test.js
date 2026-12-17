import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {legal} from '../season7/builds.js'
import {compileAway,referee} from '../season7/away.js'
import {interval} from '../season7/stats.js'
import {instrument} from '../season7/fairness/native.js'
import {schedule,roster,report,runner} from '../season7/fairness/round.js'
import {compare} from '../season7/fairness/compare.js'
import {cameras,delay,withoutScore} from '../season7/fairness/camera.js'
const sibling=existsSync(new URL('../../danny/booster/sim/src/Headless/Env.ts',import.meta.url))
const optional={skip:!sibling&&'Needs the optional sibling simulator'}
const field=roster(16)
let source
const compiled=()=>source??=compileAway()

test('Primary zoom, screen positions, own health and score match every class',()=>{
  assert.equal(cameras(),3*legal.length)
  delay()
})

test('The 16 native contenders can act when precise camera score is unavailable',()=>{
  assert.equal(Object.keys(field).length,16)
  assert.ok(withoutScore(field)>=1000)
})

test('A common randomized draw covers every pair twice without class-coded seeds',()=>{
  const jobs=schedule(849000000,4,field)
  assert.deepEqual(jobs,schedule(849000000,4,field))
  assert.equal(jobs.length,4*16*15)
  const starts=new Set(jobs.map(x=>x.seed))
  assert.equal(starts.size,4)
  for(const seed of starts){
    const group=jobs.filter(r=>r.seed===seed)
    const keys=new Set(group.map(r=>[r.a,r.b,r.seat].join('/')))
    assert.equal(keys.size,16*15)
    for(const r of group)assert.ok(keys.has([r.a,r.b,1-r.seat].join('/')))
  }
  assert.throws(()=>schedule(850000000,1,field))
  assert.throws(()=>schedule(849000000,1,{...field,Noisy:{...field.Cross,brain:{explore:0}}}))
})

test('Saved native control reproduces the paired interval across 40 fresh starts',()=>{
  const {summary,paired}=read('season7/fairness/confirmation.json')
  const games=j=>paired.map(row=>({seed:row[0],result:row[j],condition:'script',seat:0,enemy:42}))
  assert.equal(new Set(paired.map(r=>r[0])).size,summary.repeats)
  assert.deepEqual(interval(games(2),games(1),4000,summary.seed),summary.paired)
  assert.equal(games(1).filter(g=>g.result>0).length,summary.scripted.w)
  assert.equal(games(2).filter(g=>g.result>0).length,summary.alternate.w)
})

test('Passive probes preserve the complete scripted replay, and substitution preserves the start',optional,()=>{
  const inspect=instrument(compiled()),play=referee(compiled())
  const q={seed:842000000,policy:field.Cross,enemy:42,limit:2250,stride:20}
  const before=play(q),original=inspect(q),swap=inspect(q,field.Cross)
  assert.deepEqual(original.result,before)
  assert.deepEqual(original.setup,swap.setup)
  assert.ok(original.activity.move>0&&original.activity.created>0&&swap.activity.created>0)
  const row=read('season7/fairness/confirmation.json').paired[0]
  assert.deepEqual([q.seed,before.result,swap.result.result],row)
  assert.throws(()=>inspect(q,field.Snow),/equipped build/)
})

test('The self-damage probe distinguishes native spawn flags from the settled control',optional,()=>{
  const inspect=instrument(compiled())
  const job={seed:841024000,policy:field.Cross,enemy:12,limit:120}
  const a=inspect(job),b=inspect({...job,settle:true})
  assert.deepEqual(a.setup,b.setup)
  assert.ok(a.activity.selfDamage>0)
  assert.equal(b.activity.selfDamage,0)
})

test('Native camera tournament pairs every opening even with Auto Trapper in the first seat',optional,()=>{
  const {Kestrel,Snare,Oracle}=field,players={Kestrel,Snare,Oracle},seed=849100000,n=2,limit=60
  const jobs=schedule(seed,n,players)
  const panel=settle=>{
    const play=runner(players,limit,settle,compiled())
    const rows=jobs.map(play),reports=report(rows,jobs,seed)
    for(const {games,by,slots,score} of Object.values(reports)){
      assert.equal(games,8)
      assert.equal(Object.keys(by).length,2)
      assert.ok(slots.every(s=>s.games===4))
      assert.equal(score.starts,n)
    }
    return JSON.parse(JSON.stringify({players,rows,reports,seed,n,limit,settle}))
  }
  const a=panel(false),b=panel(true)
  assert.equal(compare(a,b).Kestrel.delta.starts,n)
  b.rows[1].starts[1][0]++
  assert.throws(()=>report(b.rows,jobs,seed),/Unpaired start/)
})
