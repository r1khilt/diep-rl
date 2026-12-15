// Register entrants, current opponents, and the comparison with their founders
// before constructing any blind opponent. A new cycle gets a new seed block.
import assert from 'node:assert/strict'
import {existsSync,writeFileSync} from 'node:fs'
import {file,read} from '../../season6/common.js'
import {hash,history,family,modes} from './population.js'

export function verify(snapshot){
  const {freeze,...body}=snapshot
  assert.equal(freeze,hash(body),'Invalid training digest')
  assert.equal(body.rounds,body.log.length)
  assert.equal(body.round.leader,hash(body.leader))
  assert.equal(body.seed,1800000000+(body.epoch-1)*1000000)
  return body
}
export function register(snapshot){
  const s=verify(snapshot)
  const players={Tempo:history.Tempo,Pulse:read('models/pulse.json'),Tidal:history.Tidal}
  const ranked=s.round.rank.map(({id})=>s.roster.find(line=>line.id===id))
  const known=new Set(Object.values(players).map(hash))
  const nominee=known.has(hash(s.leader))?ranked.find(line=>!known.has(hash(line.actor))).actor:s.leader
  players.Challenger=nominee
  known.add(hash(nominee))
  const current={},founders={},seen=new Set()
  for(const {actor,id} of ranked){
    const tank=family(actor)
    if(known.has(hash(actor))||seen.has(tank))continue
    const founder=s.origin.find(x=>x.id===id)
    if(known.has(hash(founder.actor)))continue
    seen.add(tank)
    current[id]=actor
    founders[id]=founder.actor
  }
  assert.ok(seen.size>=7)
  const {Tempo,...historical}=read('season7/recipes/elite.json').bench
  assert.equal(Object.keys(historical).length,19)
  const schedule={historical:{seed:63710000,n:8,modes},
    evolving:{seed:s.seed+600000,n:5,modes},blind:{seed:s.seed+800000,n:6,modes:['crowded','slow','gust']}}
  const body={epoch:s.epoch,training:snapshot.freeze,players,current,founders,historical,schedule}
  return {...body,lock:hash(body)}
}
export function validate(manifest){
  const {lock,...body}=manifest
  assert.equal(hash(body),lock,'Changed evaluation manifest')
  return manifest
}
export function once(path,data){
  writeFileSync(file(path),JSON.stringify(data),{flag:'wx'})
}
if(import.meta.main){
  const tag=process.argv[2]??'cycle1'
  assert.match(tag,/^[a-z0-9-]+$/i)
  const path='runs/s7/pop-'+tag
  assert.ok(!existsSync(file(path+'-lock.json')))
  const manifest=register(read(path+'.json'))
  once(path+'-lock.json',manifest)
  console.log(manifest.lock,Object.keys(manifest.current),family(manifest.players.Challenger))
}
