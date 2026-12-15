import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {hash,family,roles} from './population.js'
import {validate,verify,register,once} from './freeze.js'
import {resolve,decode,stats} from './boards.js'
import {draw} from './blind.js'

export function compile(snap,m,drawn,boards,blind){
  const s=verify(snap)
  validate(m)
  assert.equal(register(snap).lock,m.lock)
  assert.equal(boards.lock,m.lock)
  assert.equal(blind.lock,m.lock)
  assert.equal(hash(drawn),blind.draw)
  assert.equal(hash(draw(m,drawn.salt)),blind.draw)
  const names=Object.keys(m.players)
  const panels={}
  for(const [id,bank] of Object.entries({historical:m.historical,evolving:m.current,founders:m.founders,blind:drawn.rivals})){
    const schedule=m.schedule[id==='founders'?'evolving':id]
    const data=id==='blind'?blind.scores:boards.panels[id]
    assert.deepEqual(Object.keys(data).sort(),[...names].sort())
    const all=Object.fromEntries(names.map(name=>[name,decode(data[name],bank,schedule)]))
    const opponents=Object.keys(bank).map(k=>({id:k,tank:family(resolve(bank[k].a??bank[k])),
      changed:id==='evolving'&&hash(bank[k])!==hash(m.founders[k])}))
    const ranking=names.map(name=>{
      const a=all[name]
      return {name,...stats(a),delta:interval(a,all.Tidal),
        by:opponents.map(o=>stats(a.filter(r=>r.enemy===o.id))),
        outcomes:data[name]}
    }).sort((a,b)=>b.score-a.score)
    panels[id]={schedule,opponents,ranking}
  }
  // Compare identical fixed test players against founders and their descendants.
  // The challenger is intentionally excluded from this estimate.
  const paired=key=>['Tempo','Pulse','Tidal'].flatMap(name=>decode(boards.panels[key][name],m.current,m.schedule.evolving)
    .map(r=>({...r,enemy:name+'/'+r.enemy,result:-r.result})))
  const after=paired('evolving'),before=paired('founders')
  const pressure={before:stats(before),after:stats(after),delta:interval(after,before)}
  const lines=s.roster.map((r,i)=>({id:r.id,tank:family(r.actor),role:r.role,ppo:!!r.actor.brain,
    changed:hash(r.actor)!==hash(s.origin[i].actor),rounds:s.log.map(g=>g.logs[i].accepted)}))
  const challenger=s.roster.find(x=>hash(x.actor)===hash(m.players.Challenger))?.id??'Archived leader'
  return {epoch:m.epoch,lock:m.lock,blindDigest:blind.draw,roles,challenger,lines,
    training:s.usage,boards:boards.usage,blind:blind.usage,panels,pressure,
    rounds:s.log.map(({gen,logs,challenger,before,after,promoted,pool})=>({gen,challenger,before,after,promoted,pool,
      accepted:logs.filter(r=>r.accepted).length}))}
}

if(import.meta.main){
  const [tag='cycle1',target='runs/s7/pop-report.json']=process.argv.slice(2)
  assert.match(tag,/^[a-z0-9-]+$/i)
  const root='runs/s7/pop-'+tag
  const get=suffix=>read(root+suffix+'.json')
  const snapshot=get(''),m=get('-lock'),drawn=get('-draw')
  const result=compile(snapshot,m,drawn,get('-boards'),get('-blind'))
  save(target,result)
  for(const [id,board] of Object.entries(result.panels))
    console.log(id,board.ranking.map(r=>[r.name,r.w,r.l,r.d,r.score.toFixed(4),r.delta.lo.toFixed(4),r.delta.hi.toFixed(4)]))
  console.log(result.pressure)
  if(process.argv.includes('--archive')){
    const dst='season7/population/'+tag
    once(dst+'.json',snapshot)
    once(dst+'-draw.json',drawn)
  }
}
