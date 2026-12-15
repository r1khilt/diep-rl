import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {build,legal,preset,types} from '../builds.js'

export const modes=['standard','arena','lag','open','physics']
export const seed=68500000,starts=16,limit=1500
export const hash=x=>createHash('sha256').update(x).digest('hex')
const here=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(here('../../runs/s7/'+name+'.json'))
const fast=[5,7,7,7,7,0,0,0],spread=[0,7,7,7,7,3,2,0]
const push={gap:175,orbit:.1,chase:1,drive:3,margin:18,avoid:2,lead:1.4}

// Reconstruct the Nettle field recipe without loading unrelated training files.
export function roster(){
  const bench={}
  for(const id of legal){
    const choices=[preset(id).stats,fast,spread,[4,7,7,7,5,2,1,0],[0,7,7,7,4,4,4,0]]
    const seen=new Set()
    for(const [j,stats] of choices.entries()){
      if(stats.some((v,i)=>v>types[id].stats[i].max)||seen.has(stats.join()))continue
      seen.add(stats.join())
      const name=types[id].name.replaceAll(' ','')+'_'+j
      bench[name]={build:build(id,stats),pilot:j===4?push:{}}
    }
  }
  assert.equal(legal.length,48)
  assert.equal(Object.keys(bench).length,228)
  return bench
}
export function validateInputs(a,b){
  const bench=roster()
  const players={}
  for(const [input,id] of [[a,'Kestrel'],[b,'Rook']]){
    assert.equal(input.detail,true)
    assert.deepEqual(input.modes,modes)
    assert.deepEqual(Object.keys(input.players),[id])
    players[id]=input.players[id]
    assert.deepEqual(input.players[id].build,build(42,spread))
    assert.deepEqual(Object.keys(input.bench),Object.keys(bench))
    assert.deepEqual(input.bench,bench)
  }
  const {nettle,phase,transfer,...rook}=players.Kestrel
  assert.ok(nettle&&phase?.jitterOnly&&transfer?.after===420)
  assert.deepEqual(rook,players.Rook)
  return players
}

// Codes retain timeout draws separately from simultaneous deaths.
export function checkCell(q,id,enemy,modeIndex){
  const mode=modes[modeIndex]
  assert.deepEqual([q.id,q.enemy,q.m,q.rows.length],[id,enemy,mode,starts*2])
  let w=0,l=0,d=0,ticks=0,timeouts=0
  const codes=[]
  for(const [i,g] of q.rows.entries()){
    assert.deepEqual([g.seed,g.seat,g.condition],[seed+10000*modeIndex+(i>>1),i%2,mode])
    assert.ok(g.hp.length===2&&g.hp.every(Number.isFinite)&&g.hurt.length===2&&g.hurt.every(Number.isFinite))
    assert.ok(Number.isInteger(g.ticks)&&g.ticks>0&&g.ticks<=limit)
    const [a,b]=g.hp
    assert.equal(g.result,Number(a>0)-Number(b>0))
    assert.equal(g.timeout,a>0&&b>0)
    if(g.timeout)assert.equal(g.ticks,limit)
    ticks+=g.ticks
    w+= +(g.result===1);l+= +(g.result===-1);d+= +(g.result===0);timeouts+= +g.timeout
    codes.push(g.timeout?3:g.result+1)
  }
  const n=starts*2
  assert.deepEqual([q.games,q.w,q.l,q.d,q.timeouts,q.ticks,q.points,q.sec],[n,w,l,d,timeouts,ticks,(w+d/2)/n,ticks/n/25])
  return codes
}

export function audit(){
  const files={},sha256={}
  for(const name of ['field-in','fieldref-in','field','fieldref']){
    const raw=read(name)
    files[name]=JSON.parse(raw)
    sha256[name]=hash(raw)
  }
  const players=validateInputs(files['field-in'],files['fieldref-in'])
  const enemies=Object.keys(roster()),packed=Buffer.alloc(modes.length*enemies.length*2*starts)
  const usage={}
  for(const [id,source,weight] of [['Kestrel','field',1],['Rook','fieldref',4]]){
    const data=files[source]
    assert.deepEqual([data.seed,data.n,data.limit,data.rows.length],[seed,starts,limit,modes.length*enemies.length])
    let at=0,ticks=0
    for(const [i,q] of data.rows.entries()){
      const codes=checkCell(q,id,enemies[i%enemies.length],Math.floor(i/enemies.length))
      for(const code of codes)packed[at++]+=weight*code
      ticks+=q.ticks
    }
    assert.equal(at,packed.length)
    assert.equal(data.usage.jobs,at)
    assert.equal(data.usage.ticks,ticks)
    usage[id]=data.usage
  }
  return {version:1,sha256,players,usage,rosterHash:hash(JSON.stringify(roster())),digest:hash(packed),
    data:gzipSync(packed,{level:9}).toString('base64')}
}

export function input(source,id){
  const key={Kestrel:'field-in',Rook:'fieldref-in'}[id]
  assert.ok(key)
  const spec={players:{[id]:source.players[id]},bench:roster(),modes,detail:true}
  assert.equal(hash(JSON.stringify(spec)),source.sha256[key])
  return spec
}
export function unpack(source){
  validateInputs(input(source,'Kestrel'),input(source,'Rook'))
  assert.equal(source.version,1)
  const bench=roster()
  assert.equal(hash(JSON.stringify(bench)),source.rosterHash)
  const pairs=gunzipSync(Buffer.from(source.data,'base64'))
  assert.equal(hash(pairs),source.digest)
  assert.ok(pairs.every(v=>v<16))
  assert.equal(pairs.length,modes.length*Object.keys(bench).length*starts*2)
  return {pairs,bench}
}
if(import.meta.main){
  const path=here('paired.json')
  const source=audit()
  if(process.argv[2]==='--save')writeFileSync(path,JSON.stringify(source)+'\n')
  else{
    const reference=JSON.parse(readFileSync(path))
    assert.deepEqual({...source,data:undefined},{...reference,data:undefined})
    assert.deepEqual(unpack(source).pairs,unpack(reference).pairs)
  }
  console.log('Verified',unpack(source).pairs.length,'paired records and four source files')
}
