// Reconstruct the combined selection from the original 15 searches.
// Selection and measurement add games. Reusing the searches adds none.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {modes} from '../polar/bench.js'
import {verify as verifyIslands} from '../wild/auk-search.js'
import {baseline,targets,schedule,file} from './games.js'
import {reconstruct} from './audit.js'
import {published,selectPool,qualify,firstModes,secondModes} from './choose.js'
import {rank,bench,variant} from './search.js'
import {draw,rivals,others,difficult,summarize} from './verify.js'

const path=k=>'season7/auk/merge-'+k+'.json'
const keys=['short','qualify','local','screen','fixed','hard','other','cost']
export const packets=(get=k=>read(path(k)))=>Object.fromEntries(keys.map(k=>[k,get(k)]))
export function inspect(data=packets()){
  assert.equal(digest(baseline),'f39ea3abc125b33591181d8ef07e284245b851351549baca0a405ae25a5d0cbf')
  const collection=published()
  reconstruct(collection[0])
  verifyIslands('main',read('season7/auk/islands.json'))
  const seen=new Set(),training=new Set()
  const add=group=>Object.values(group).forEach(w=>training.add(digest(w)))
  function register(slots){
    for(const {seed,seat} of slots)if(!seat){
      assert.ok(seed>=1940000000&&seed<1950000000&&!seen.has(seed))
      seen.add(seed)
    }
  }
  for(const round of collection)for(const [i,{data:p}] of round.rounds.entries()){
    register(schedule(p.config))
    add(bench(round.seed+50000+2*i))
  }
  const trainingStarts=seen.size
  let jobs=0,ticks=0
  const panels={}
  function check(key,seed,players,opponents,conditions,n,limit=1500){
    const {config,players:actors,rows,usage}=data[key]
    assert.deepEqual(config,{seed,conditions,n,limit,enemies:Object.keys(opponents)})
    assert.deepEqual(actors,players)
    assert.deepEqual(Object.keys(rows),Object.keys(players))
    const slots=schedule(config)
    register(slots)
    let count=0,time=0
    for(const [id,list] of Object.entries(rows)){
      assert.equal(list.length,slots.length)
      for(const [i,r] of list.entries()){
        const [result,t,a,b,changes]=r
        assert.ok(r.length===5&&r.every(Number.isFinite))
        assert.equal(result,+(a>0)-+(b>0))
        assert.ok(Number.isSafeInteger(t)&&t>0&&t<=limit)
        if(a>0&&b>0)assert.equal(t,limit)
        assert.ok(Number.isSafeInteger(changes)&&changes>=0&&changes<=t)
        if(id==='Haven2')assert.equal(changes,0)
        if(id==='Auk'&&!changes)assert.deepEqual(r,rows.Haven2[i])
        count++
        time+=t
      }
    }
    assert.deepEqual([usage.jobs,usage.ticks],[count,time])
    assert.ok(Number.isSafeInteger(usage.ms)&&usage.ms>0)
    jobs+=count
    ticks+=time
    panels[key]={opponents,slots}
  }
  const first=bench(1948010000),second={...bench(1948020000),
    Flare:variant('Hunter',1948020002,1.55),Wing:variant('Predator',1948020003,1.55)}
  add(first)
  add(second)
  check('short',1948000000,selectPool(collection,read('season7/auk/local.json')),first,firstModes,3)
  check('qualify',1948030000,qualify(data.short),second,secondModes,3)
  const best=rank(data.qualify).find(r=>r.id!=='Haven2')
  assert.deepEqual(data.local,data.qualify.players[best.id])
  const pool=rivals(1948450000)
  check('screen',1948400000,{Haven2:null},pool,difficult,3,1400)
  const hard=draw(data.screen,pool),ids=Object.values(hard).map(digest)
  assert.equal(new Set(ids).size,8)
  assert.ok(ids.every(k=>!training.has(k)))
  const pilots={Haven2:null,Auk:data.local},all=Object.keys(modes)
  check('fixed',1948410000,pilots,targets,all,16)
  check('hard',1948420000,pilots,hard,all,4)
  check('other',1948430000,pilots,others,['center','sampled','burst','physics'],1)
  for(const k of ['fixed','hard','other'])
    assert.deepEqual(JSON.parse(JSON.stringify(summarize(data[k]))),data[k].report)
  const {cost}=data
  assert.deepEqual(Object.keys(cost.groups),['all',...all])
  let frames=0
  for(const [key,group] of Object.entries(cost.groups)){
    assert.ok(Number.isSafeInteger(group.frames)&&group.frames>0)
    if(key!=='all')frames+=group.frames
    for(const id of Object.keys(pilots)){
      const v=group[id]
      assert.ok(v.length===7&&v.every(x=>Number.isFinite(x)&&x>0))
      assert.equal(group.median[id],v.toSorted((a,b)=>a-b)[3])
    }
  }
  assert.equal(frames,cost.frames)
  assert.equal(frames,cost.groups.all.frames)
  assert.deepEqual(cost.median,cost.groups.all.median)
  return {panels,winner:best.id,usage:{jobs,ticks,starts:seen.size-trainingStarts}}
}
if(import.meta.main){
  const op=process.argv[2]??'verify'
  assert.ok(['verify','save'].includes(op))
  const data=op==='save'?packets(k=>read(file('merge-'+k))):packets()
  const {winner,usage}=inspect(data)
  if(op==='save')for(const key of keys)save(path(key),data[key])
  console.log(winner,usage,data.cost.median)
  for(const key of ['fixed','hard','other']){
    const {counts,control,diff}=data[key].report.all
    console.log(key,counts,control,diff.mean,...(data[key].config.n>1?[diff.lo,diff.hi]:[]))
  }
}
