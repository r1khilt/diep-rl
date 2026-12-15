import assert from 'node:assert/strict'
import {digest,groups,verify,keys} from './protocol.js'
export const channelKeys=['fresh','startup','repeated','coalesced','dropped','skipped','used','ageSum','maxAge','maxSilent']

function checkChannel(link,values,ticks){
  assert.equal(values.length,channelKeys.length)
  assert.ok(values.every(x=>Number.isSafeInteger(x)&&x>=0))
  const [fresh,start,repeat,skip,drop,off,used,age,max,silent]=values
  assert.equal(fresh+start+repeat,ticks)
  assert.equal(used+drop+off,fresh)
  assert.ok(fresh+skip<=ticks&&max<=ticks&&silent<=ticks&&age>=max&&age<=max*used)
  if(link==='burst'){
    assert.ok(max<=4&&off===0&&start<=4)
  }else{
    const n=link==='sampled'?Math.ceil(ticks/2):ticks
    assert.deepEqual(values,[ticks,0,0,0,0,ticks-n,n,0,0,Number(ticks>1&&n<ticks)])
  }
}
export function record(g,link,index,seat,game){
  assert.deepEqual([game.seed,game.seat,game.condition],[g.seed,seat,g.condition])
  return [link,index,seat,game.result,game.ticks,+game.timeout,...game.hp,
    ...(game.channels??[]).map(q=>channelKeys.map(k=>q[k]))]
}
export function validateGroup(g,row,limit){
  assert.equal(row.length,5)
  assert.deepEqual(row.slice(0,4),[g.id,g.seed,g.enemy,g.condition])
  const games=row[4]
  assert.equal(games.length,4*g.links.length)
  let total=0
  for(const [i,v] of games.entries()){
    const [link,p,seat,result,ticks,timer,a,b,...channels]=v
    assert.deepEqual([link,p,seat],[g.links[i>>2],(i>>1)%2,i%2])
    assert.ok(Number.isSafeInteger(ticks)&&ticks>=1&&ticks<=limit)
    assert.ok([a,b].every(x=>Number.isFinite(x)&&x<=400))
    assert.equal(result,Number(a>0)-Number(b>0),'Outcome and terminal health disagree')
    assert.equal(timer,Number(a>0&&b>0))
    assert.ok(!timer||ticks===limit,'Early timeout')
    assert.equal(channels.length,link==='main'?0:2)
    for(const ch of channels)checkChannel(link,ch,ticks)
    total+=ticks
  }
  return total
}
export function seal(content){
  return {...content,checksum:digest(content)}
}
export function validateShard(lock,piece){
  const {checksum,...content}=piece
  keys(content,['hash','part','rows','usage','runtime'])
  assert.equal(checksum,digest(content),'Shard checksum mismatch')
  const {hash,part,rows,usage,runtime}=content
  assert.equal(hash,lock.hash,'Unrelated lock')
  assert.ok(runtime.node&&runtime.platform&&runtime.arch)
  const planned=groups(lock.spec,part)
  assert.equal(rows.length,planned.length)
  let ticks=0,jobs=0
  for(const [i,g] of planned.entries()){
    ticks+=validateGroup(g,rows[i],lock.spec.limit)
    jobs+=4*g.links.length
  }
  assert.deepEqual([usage.jobs,usage.ticks],[jobs,ticks])
  assert.ok(Number.isFinite(usage.ms)&&usage.ms>=0&&Number.isInteger(usage.workers)&&usage.workers>0)
  return planned
}
export function collect(lock,pieces){
  const totals=verify(lock),assembled=new Array(totals.starts)
  assert.equal(pieces.length,lock.spec.parts,'Incomplete shard set')
  let jobs=0,ticks=0,shardWallMs=0
  for(const piece of pieces){
    const planned=validateShard(lock,piece)
    assert.deepEqual(piece.runtime,pieces[0].runtime,'Mixed runtimes')
    for(const [i,g] of planned.entries()){
      assert.equal(assembled[g.id],undefined,'Repeated start')
      assembled[g.id]={...g,games:piece.rows[i][4]}
    }
    jobs+=piece.usage.jobs;ticks+=piece.usage.ticks;shardWallMs+=piece.usage.ms
  }
  assert.equal(jobs,totals.games)
  assert.equal(assembled.filter(Boolean).length,totals.starts)
  return {assembled,usage:{starts:totals.starts,jobs,ticks,shardWallMs}}
}
