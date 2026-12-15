// A compact public record sufficient to reconstruct both confidence intervals
// and the loss-averse decision rule. Durations remain in the full local run.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {assess,pairedRisk} from './risk.js'
import {transitions} from './diagnose.js'

export function decision(reports){
  const {Shadow:a,Duelist:b,Kestrel:c}=reports
  return {
    netGain:a.w-2*a.l-(c.w-2*c.l),
    scoreGain:a.points-c.points,
    lossesAvoided:b.l-a.l,
    passed:a.w-2*a.l>c.w-2*c.l&&a.points>=c.points&&a.l<b.l
  }
}

export function shrink(run){
  const {seed,n,limit,modes,opponents,records,reports}=run
  const games={}
  for(const [id,rows] of Object.entries(records)){
    assert.equal(rows.length,n*modes.length*opponents.length*2)
    games[id]=rows.map((r,i)=>{
      const j=Math.floor(i/(2*opponents.length))
      assert.deepEqual([r.seed,r.seat,r.enemy,r.condition],
        [seed+j,i%2,opponents[Math.floor(i/2)%opponents.length],modes[j%modes.length]])
      return [r.result,r.code]
    })
  }
  return {seed,n,limit,modes,opponents,games,decision:decision(reports),risk:assess(run),
    vsPilot:transitions(records.Shadow,records.Kestrel,seed),
    vsDuelist:transitions(records.Shadow,records.Duelist,seed)}
}

export function restore(card){
  const {games,opponents,modes,seed}=card
  const records={}
  for(const [id,series] of Object.entries(games)){
    records[id]=series.map(([result,code],i)=>{
      const j=Math.floor(i/(opponents.length*2))
      return {seed:seed+j,seat:i%2,enemy:opponents[Math.floor(i/2)%opponents.length],
        condition:modes[j%modes.length],result,code}
    })
  }
  return records
}

// Combine only the two unchanged policies across disjoint schedules.
// Shadow and the fixed control were evaluated in different experiments.
export function pool(first,second){
  const a=restore(first),b=restore(second)
  assert.deepEqual(first.opponents,second.opponents)
  assert.deepEqual(first.modes,second.modes)
  assert.equal(first.limit,second.limit)
  const baseline=[...a.Kestrel,...b.Kestrel],learned=[...a.learned,...b.Duelist]
  const group=filter=>{
    const original=baseline.filter(filter),trial=learned.filter(filter)
    return {score:transitions(trial,original,first.seed).points,risk:pairedRisk(trial,original,first.seed)}
  }
  return {all:group(()=>true),single:group(r=>r.enemy==='Kestrel'),withoutCross:group(r=>r.enemy!=='Cross'),
    seen:group(r=>first.opponents.slice(0,4).includes(r.enemy)),
    held:group(r=>first.opponents.slice(4).includes(r.enemy))}
}

if(import.meta.main){
  const [input='runs/s7/duelist-shadow.json',name='duelist-verification']=process.argv.slice(2)
  assert.ok(/^duelist[\w.-]+$/.test(name))
  const card=shrink(read(input))
  console.log(card.decision,card.risk.Shadow)
  save('runs/s7/'+name+'.json',card)
}
