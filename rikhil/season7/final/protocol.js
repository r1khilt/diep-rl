// One cluster = one physical starting draw. Both players, seats and any
// alternate transport profiles stay on one worker and in one bootstrap unit.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {build,legal} from '../builds.js'

export const modes=['standard','arena','open','lag','physics']
export const links={clean:{},sampled:{inputTicks:2,stride:2},
  burst:{inputTicks:2,viewTicks:2,jitterTicks:2,drop:.2,burst:4}}
export const defaults={breadth:8,competitive:48,timing:32}
export const sha=value=>createHash('sha256').update(value).digest('hex')
export const digest=x=>sha(JSON.stringify(x))
export const buildKey=b=>[b.tank,...b.stats].join('/')
export const unique=list=>assert.equal(new Set(list).size,list.length,'Duplicate identifier')
export const keys=(obj,expected)=>assert.deepEqual(Object.keys(obj).sort(),[...expected].sort())
export const validHash=x=>assert.match(x,/^[a-f0-9]{64}$/)

export function policy(p){
  assert.deepEqual(p.build,build(p.build.tank,p.build.stats))
  assert.ok(!Object.hasOwn(p,'booster')&&Object.keys(p).length>=2)
  assert.ok(['sight','quay','formation','citadel','vtrace','student','oracle','flock','striker',
    'typhoon','wild','pilot','tempo','captain','gunner','vanguard','commander','sentry','scout']
    .some(k=>p[k]),'Missing supported fixed camera controller')
  function scan(q){
    if(typeof q==='number')assert.ok(Number.isFinite(q))
    if(!q||typeof q!=='object')return
    for(const k of Object.keys(q)){
      assert.ok(k!=='explore'&&!(k==='collect'&&q[k]),'Exploratory or logging controller')
      scan(q[k])
    }
  }
  scan(p)
}
function checkRoster(r){
  assert.ok(r.length>0)
  unique(r.map(x=>x.id))
  unique(r.map(x=>digest(x.policy)))
  for(const entry of r){
    keys(entry,['id','policy'])
    assert.match(entry.id,/^[A-Za-z][a-zA-Z0-9_.-]{0,60}$/)
    assert.ok(!Object.hasOwn(Object.prototype,entry.id))
    policy(entry.policy)
  }
}

export function cells(spec){
  const ordinary=(panel,roster)=>roster.flatMap(({id,policy},index)=>modes.map(condition=>({
    panel,enemy:id,tank:policy.build.tank,index,condition,n:spec.repeat[panel],links:['main']})))
  const breadth=ordinary('breadth',spec.breadth)
  const competitive=ordinary('competitive',spec.roster)
  const timing=spec.roster.map(({id,policy},index)=>({panel:'timing',enemy:id,index,
    tank:policy.build.tank,condition:'danny',n:spec.repeat.timing,links:Object.keys(links)}))
  if(spec.kind==='smoke')return [breadth[0],breadth.at(-1),competitive[1],competitive.at(-2),timing[0]]
  return [...breadth,...competitive,...timing]
}
export function counts(spec){
  const totals={starts:0,games:0,panels:{},shards:Array.from({length:spec.parts},()=>({starts:0,games:0}))}
  for(const c of cells(spec)){
    const p=totals.panels[c.panel]??={starts:0,games:0}
    const matches=4*c.links.length
    for(let i=0;i<spec.parts;i++){
      const n=Math.floor(c.n/spec.parts)+Number(i<c.n%spec.parts)
      const shard=totals.shards[(totals.starts+i)%spec.parts]
      shard.starts+=n
      shard.games+=matches*n
    }
    totals.starts+=c.n;p.starts+=c.n
    totals.games+=matches*c.n;p.games+=matches*c.n
  }
  return totals
}

export function verifyDesign(spec,preview=false){
  keys(spec,['version','kind','players','roster','breadth','excluded','repeat','parts','limit','runtime',
    'first','modes','links'])
  assert.equal(spec.version,1)
  assert.deepEqual(spec.modes,modes)
  assert.deepEqual(spec.links,links)
  const smoke=spec.kind==='smoke'
  assert.ok(smoke||spec.kind==='final')
  assert.equal(spec.limit,smoke?144:1500)
  assert.equal(spec.players.length,2)
  for(const r of [spec.players,spec.roster,spec.breadth])checkRoster(r)
  unique([...spec.players,...spec.roster,...spec.breadth].map(x=>x.id))
  unique([...spec.players,...spec.roster].map(x=>digest(x.policy)))
  const rivals=[...spec.players,...spec.roster]
  for(const [i,p] of rivals.entries())for(const q of rivals.slice(i+1))
    assert.ok(!isDeepStrictEqual(p.policy,q.policy),'Repeated policy')
  assert.equal(spec.breadth.length,2*legal.length)
  const prior=new Set(spec.excluded)
  assert.ok(prior.size&&prior.size===spec.excluded.length)
  for(const [i,{policy:p}] of spec.breadth.entries()){
    assert.equal(p.build.tank,legal[i>>1])
    const key=buildKey(p.build)
    assert.ok(!prior.has(key),'Repeated or previously published build')
    prior.add(key)
  }
  keys(spec.repeat,Object.keys(defaults))
  for(const n of Object.values(spec.repeat))assert.ok(Number.isSafeInteger(n)&&n>0&&n<100000&&(smoke?n===1:n>=2))
  assert.ok(Number.isSafeInteger(spec.parts)&&spec.parts>0&&spec.parts<=1024)
  validHash(spec.runtime.digest)
  const result=counts(spec)
  assert.ok(result.starts>=spec.parts)
  if(!(preview&&spec.first===null)){
    const [lo,hi]=smoke?[983000000,984000000]:[100000000,200000000]
    assert.ok(Number.isSafeInteger(spec.first)&&spec.first>=lo&&spec.first+result.starts<=hi,'Invalid seed block')
  }
  return result
}
export function verify({spec,hash}){
  validHash(hash)
  assert.equal(hash,digest(spec),'Lock mismatch')
  return verifyDesign(spec)
}

// Planning an actual run is separate from counting it. No random draws,
// opening identifiers or match seeds are materialized by the preview.
export function groups(spec,part){
  assert.ok(Number.isInteger(part)&&part>=0&&part<spec.parts)
  assert.ok(Number.isInteger(spec.first))
  let offset=0
  const out=[]
  for(const c of cells(spec)){
    for(let j=(part-offset%spec.parts+spec.parts)%spec.parts;j<c.n;j+=spec.parts){
      const id=offset+j
      out.push({...c,id,seed:spec.first+id})
    }
    offset+=c.n
  }
  return out
}
