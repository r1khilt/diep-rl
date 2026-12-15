// Save the full-strength class champions as reusable opponents. Selection
// on Kestrel losses is kept separate from the fresh two-seat comparison.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import {build} from '../builds.js'
import {rivals,familyOf} from './field.js'
import {config} from './shards.js'

export function verify(q){
  const {sources,roster,first,hold,results,scale}=q
  assert.equal(digest(roster),'93261cfb0143124e03e30f17d782826459eff2f3bb0481fd98ed2469fa6ebc91')
  assert.deepEqual([sources.length,Object.keys(roster).length,first,hold,scale],[7,43,831000000,836000000,'full'])
  for(const [id,r] of sources.entries()){
    const c=config(id,'full')
    assert.deepEqual([r.id,r.family,r.rounds,r.done,r.usage.jobs],[id,c.family,45,true,41760])
  }
  for(const [key,w] of Object.entries(roster)){
    assert.deepEqual(build(+key,w.build.stats),w.build)
    assert.ok(w.wild&&familyOf(+key))
  }
  const broad=rows=>rows.filter(g=>g.seed<hold+1500)
  const base=broad(results.Kestrel.records)
  for(const result of Object.values(results)){
    const {records,by}=result
    const count=Object.keys(rivals).length
    assert.equal(records.length,64*(count+2))
    for(const [j,g] of records.entries()){
      const i=j>>1,k=i%32
      const extra=i>=32*count
      assert.deepEqual([g.seed,g.seat,g.enemy,g.condition],[extra?hold+1500+i-32*count:hold+i,
        j%2,extra?'Kestrel':Object.keys(rivals)[Math.floor(i/32)],
        ['standard','arena','open','lag','physics'][(extra?i-32*count:k)%5]])
    }
    const check=(rows,summary)=>{
      const {ci,...rest}=summary
      assert.deepEqual(rest,summarize(rows))
      assert.deepEqual(ci,interval(rows,null,4000,hold))
    }
    for(const enemy of Object.keys(rivals))check(records.filter(r=>r.enemy===enemy),by[enemy])
    check(broad(records),result.broad)
    assert.deepEqual(result.delta,interval(broad(records),base,4000,hold))
  }
  assert.equal(q.usage.jobs,43*60+8*10*20+3*768)
  return true
}
if(import.meta.main){
  const q=read('runs/s7/wild7-summary.json')
  assert.equal(q.phase,'complete')
  const roster=Object.fromEntries(q.screen.map(({policy})=>[policy.build.tank,policy]))
  assert.deepEqual(q.best,roster[54])
  const out={sources:q.sources,roster,first:q.first,hold:q.hold,usage:q.usage,scale:q.scale,results:q.results}
  verify(out)
  save('season7/wild/first-wave.json',out)
}
