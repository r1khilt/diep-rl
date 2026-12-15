// A complete epoch is training material. Confirmation selects the parent
// for the next epoch, so it must not be used to certify the final policy.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {build} from '../builds.js'
import {digest} from '../matched.js'
import {interval} from '../stats.js'
import {groups,planCheck,total,validate} from './train.js'
import {config,roles,tag} from './config.js'
import {deploy} from '../lumen/playable.js'
import {lagoon,slower} from '../strand/playable.js'
import {changeTracking} from '../plover/playable.js'
import {player,allocation} from '../ballast/recipe.js'
import {playable as helios} from '../helios/playable.js'
import {playable as zenith} from '../zenith/playable.js'
import {playable as juno} from '../juno/playable.js'
import {playable as azimuth} from '../meridian/azimuth/playable.js'

const unit=v=>Number.isFinite(v)&&v>=0&&v<=1
const unique=actors=>[...new Map(actors.map(a=>[digest(a),a])).values()]
function actorOK(a){
  assert.deepEqual(a.build,build(a.build.tank,a.build.stats))
  assert.ok(!a.booster&&!a.explore&&!a.memory?.explore)
}
function record(check,plan,slot,cap){
  const scores=check.records[slot],r=slot?check.trained:check.base
  assert.equal(scores.length,plan.length*2)
  const rows=scores.map((result,i)=>{
    assert.ok([-1,0,1].includes(result))
    return {...plan[i>>1],seat:i%2,result}
  })
  const [w,l,d]=[1,-1,0].map(x=>scores.filter(v=>v===x).length)
  const n=rows.length
  assert.deepEqual([r.games,r.w,r.l,r.d,r.points],[n,w,l,d,(w+.5*d)/n])
  assert.ok(Number.isInteger(r.timeouts)&&r.timeouts>=0&&r.timeouts<=d)
  assert.ok(Number.isInteger(r.ticks)&&r.ticks>=n+(cap-1)*r.timeouts&&r.ticks<=cap*n)
  assert.equal(r.sec,r.ticks/n/25)
  return rows
}
export function verify(c,part,raw,group=groups(c.bank),source=digest(c)){
  const slots=validate(c,part)
  assert.deepEqual([raw.part,raw.epoch,raw.phase,raw.source],[part,c.epoch,'complete',source])
  assert.deepEqual(raw.lines.map(l=>l.index),slots)
  const rounds=raw.lines[0].history.length
  assert.ok(rounds>0&&rounds<=c.rounds)
  const {jobs,ticks,ms,workers}=raw.usage
  assert.equal(jobs,total({...c,rounds}))
  assert.ok(Number.isInteger(ticks)&&ticks>=jobs&&ticks<=c.cap*jobs)
  assert.ok(Number.isFinite(ms)&&ms>=0&&Number.isInteger(workers)&&workers>0)
  let confirmationTicks=0
  const lines=raw.lines.map(({id,index,actor,history,ratings,check})=>{
    const line=c.bank.lines[index]
    assert.equal(id,line.id)
    assert.equal(line.actor.build.tank,actor.build.tank)
    actorOK(actor)
    assert.equal(history.length,rounds)
    const exposures={}
    let hash=digest(line.actor)
    for(const h of history){
      assert.ok(unit(h.score)&&unit(h.parent)&&typeof h.accepted==='boolean')
      assert.match(h.hash,/^[0-9a-f]{64}$/)
      if(!h.accepted){
        assert.equal(h.hash,hash)
        assert.equal(h.parent,h.score)
      }
      hash=h.hash
      assert.equal(h.pressure.length,c.recheck)
      for(const k of h.pressure){
        assert.ok(Object.hasOwn(group.rivals,k)&&unit(ratings[k]))
        exposures[k]=(exposures[k]??0)+1
      }
    }
    assert.equal(hash,digest(actor))
    assert.deepEqual(Object.keys(exposures).sort(),Object.keys(ratings).sort())
    const seed=c.seed+index*20000
    const plan=planCheck(line,group,seed+16000,c.confirm)
    assert.equal(check.records.length,2)
    const [before,after]=[0,1].map(i=>record(check,plan,i,c.cap))
    assert.deepEqual(check.delta,interval(after,before,4000,seed))
    confirmationTicks+=check.trained.ticks+check.base.ticks
    if(hash===digest(line.actor))assert.deepEqual(check.records[0],check.records[1])
    return {id,index,role:line.role,actor,hash,rounds,exposures,
      changes:history.filter(h=>h.accepted).length,check,before,after}
  })
  assert.ok(ticks>=confirmationTicks+jobs-12*c.confirm)
  return lines
}

function panel(lines){
  const rows=key=>lines.flatMap(line=>line[key].map(g=>({...g,condition:line.id+'/'+g.condition})))
  const before=rows('before'),after=rows('after')
  const tally=rows=>{
    const [w,l,d]=[1,-1,0].map(x=>rows.filter(r=>r.result===x).length)
    return {w,l,d,points:(w+.5*d)/rows.length}
  }
  return {n:lines.length,base:tally(before),trained:tally(after),delta:interval(after,before)}
}

export function merge(c,shards){
  assert.equal(shards.length,16)
  const source=digest(c),group=groups(c.bank)
  const all=shards.flatMap((shard,part)=>verify(c,part,shard,group,source)).sort((a,b)=>a.index-b.index)
  assert.deepEqual(all.map(l=>l.index),Array.from({length:48},(_,i)=>i))
  const totalCount=k=>shards.reduce((s,q)=>s+q.usage[k],0)
  const use={jobs:totalCount('jobs'),ticks:totalCount('ticks'),maxGames:16*total(c)}
  const stats={overall:panel(all),roles:Object.fromEntries(roles.map(k=>[k,panel(all.filter(l=>l.role===k))]))}
  const lines=all.map(({before,after,...l})=>({...l,advance:l.check.delta.mean>0}))
  return {epoch:c.epoch,source,use,stats,lines}
}

// Retain both sides of each comparison. Keep the original archive and
// champion pool, adding frozen opponents without replacing any lineage.
export function migrate(c,result,additions={}){
  assert.equal(result.source,digest(c))
  assert.equal(result.epoch,c.epoch)
  assert.equal(result.lines.length,c.bank.lines.length)
  const archive=c.bank.archive.slice()
  const lines=c.bank.lines.map((line,i)=>{
    const q=result.lines[i]
    assert.deepEqual([q.id,q.index,q.hash,q.advance],[line.id,i,digest(q.actor),q.check.delta.mean>0])
    actorOK(q.actor)
    archive.push(q.advance?line.actor:q.actor)
    return q.advance?{...line,actor:q.actor}:line
  })
  const anchors={...c.bank.anchors}
  for(const [id,a] of Object.entries(additions)){
    assert.match(id,/^[A-Za-z][a-zA-Z0-9-]{0,54}$/)
    assert.ok(!Object.hasOwn(anchors,id))
    actorOK(a)
    anchors[id]=a
  }
  const kept=new Set([...lines.map(l=>l.actor),...Object.values(anchors),...c.bank.threats].map(digest))
  const fresh=unique(archive).filter(a=>!kept.has(digest(a)))
  const bank={lines,threats:c.bank.threats,archive:fresh.length?fresh:c.bank.archive,anchors,source:result.source}
  groups(bank)
  return config(bank,c.epoch+1,c.size)
}

export const reinforcements=()=>({
  Beacon:read('models/beacon.json'),Forecast:read('models/forecast.json'),
  Breakwater:read('season7/breakwater/local.json'),Safe:read('season7/breakwater/safe.json'),
  Still:read('season7/breakwater/safe-still.json'),Direct:read('season7/flank/direct.json'),
  Flip:read('season7/adapt/flip.json'),Intercept:read('season7/intercept/local.json'),
  Current:read('season7/current/local.json'),
  Windrose:read('models/windrose.json'),Haven2:read('models/haven2.json'),
  Plain0:player(allocation(0)),Kitehawk:read('season7/kitehawk/local.json'),
  School:read('season7/school/local.json')
})
// Keep migrations deterministic for all preceding epochs. These controllers
// are immutable opponents, separate from the 48 mutable lines of descent.
export function additions(c){
  if(c.epoch===2)return reinforcements()
  if(c.epoch===4)return {
    HeliosPress:helios('HeliosPress',read),HeliosMonte:helios('HeliosMonte',read),HeliosFive:helios('HeliosFive',read),
    Zenith:zenith('Zenith',read),Juno:juno('Juno',read),Corona:read('season7/corona/model.json'),
    AzimuthLinear:azimuth('AzimuthLinear',read),Azimuth:azimuth('Azimuth',read)
  }
  if(c.epoch!==3)return {}
  const Vortex=read('models/vortex.json')
  return {Vortex,Halo:changeTracking(Vortex,{cadence:false}),
    Strand:lagoon(Vortex,read('season7/lagoon/local.json'),true),
    Tortoise:slower(Vortex,0),Auriga:deploy('Auriga',read),Lumen:deploy('Lumen',read)}
}

if(import.meta.main){
  const [epoch='2',size='full']=process.argv.slice(2)
  assert.ok(/^([2-9]|[12][0-9]|30)$/.test(epoch)&&['full','pilot','smoke'].includes(size))
  const name='runs/s7/cohort-'+epoch+'-'+size
  const c=read(name+'-in.json')
  assert.deepEqual([c.epoch,c.size],[+epoch,size])
  const result=merge(c,Array.from({length:16},(_,i)=>read('runs/s7/'+tag(c.epoch,i)+'.json')))
  const next=migrate(c,result,additions(c))
  save(name+'-report.json',result)
  save('runs/s7/cohort-'+next.epoch+'-'+size+'-in.json',next)
  console.log(result.use,result.stats.overall,result.lines.filter(l=>l.advance).length,'advanced')
  console.log('Next input',digest(next))
}
