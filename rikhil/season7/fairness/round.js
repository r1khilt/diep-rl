// Optional balanced native panel. Reuse the Phase camera-vs-camera adapter and
// keep the sibling's own spawn algorithm, queue and step loop.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {compileAway} from '../away.js'
import {native} from '../phase/native.js'
import {build} from '../builds.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import {rng} from '../../sim/engine.js'

export function roster(size){
  const {Bastion,Forge,Sparrow}=read('season7/recipes/elite.json').bench
  const Cross=read('season7/vtrace/cross.json'),Snare=read('season7/exploiters/snare.json')
  const Kestrel=read('models/kestrel.json'),Snow=read('models/snow.json'),Oracle=read('models/oracle.json')
  const Gale=read('season7/wild/gale.json')
  if(size===8)return {Kestrel,Cross,Snow,Oracle,Forge,Bastion,Snare,Gale}
  assert.equal(size,16)
  const Rook={...Cross,crush:read('season7/crush/local.json').crush}
  const Pulse=read('models/pulse.json')
  assert.equal(Pulse.memory.scheme,'pulse')
  return {Kestrel,Rook,Cross,Echo:read('models/echo.json'),Pulse,Snow,Atlas:read('models/atlas.json'),
    Maple:read('models/maple.json'),Oracle,Forge,Citadel:read('season7/citadel/local.json'),Snare,Gale,
    Sparrow,Dance:read('models/dance.json'),Bolt:read('models/bolt.json')}
}

// Different class constructors can draw different numbers of random values.
// Give each slot an isolated initialization stream. The next slot and the
// arena stream then do not depend on the first slot's equipment.
export function isolated(source,settle=false){
  const marker='this.newSlot(game, s, inst.slots)'
  assert.equal(source.split(marker).length,2,'Unsupported sibling version')
  return source.replace(marker,`(()=>{
    const previous=Math.random
    Math.random=(${rng.toString()})(Math.floor(previous()*4294967296))
    try{
      const slot=${marker}
      if(${Boolean(settle)})slot.player.camera.entityState&=~4
      return slot
    }finally{Math.random=previous}
  })()`)
}

export function schedule(seed,n,players){
  if(!Number.isInteger(seed)||seed<844000000||seed+100000>850000000||
     !Number.isInteger(n)||n<1||n>10000)throw Error('Invalid seed block or sample size')
  const random=rng(seed),seeds=new Set(),names=Object.keys(players),jobs=[]
  if(names.length<2)throw Error('Need at least two players')
  for(const p of Object.values(players)){
    build(p.build.tank,p.build.stats)
    for(const part of Object.values(p))if(part?.explore!==undefined)throw Error('Exploratory policy')
  }
  while(seeds.size<n)seeds.add(seed+Math.floor(random()*100000))
  for(const start of seeds)for(const [i,a] of names.entries())for(const b of names.slice(i+1))
    for(const seat of [0,1])jobs.push({a,b,seat,seed:start})
  return jobs
}

export function runner(players,limit,settle,source=compileAway()){
  assert.ok(Number.isInteger(limit)&&limit>0&&limit%2===0)
  const play=native(isolated(source,settle))
  return ({a,b,seed,seat})=>{
    const calls=[0,0],policies=[players[a],players[b]]
    const game=play({policies,seed,seat,limit,inspect(i,f,command){
      if(f.tick!==2*calls[i]++)throw Error('Broken decision cadence')
      if(f.tick===0){
        const expected=policies[i^seat].build
        assert.equal(f.tank,expected.tank)
        assert.deepEqual(f.stats,expected.stats)
        assert.equal(f.healthFraction,1)
      }
      if(command.alternate||command.stat!==undefined||command.tank!==undefined)throw Error('Unsupported command')
      if(![command.aimX,command.aimY].every(v=>Number.isFinite(v)&&Math.abs(v)<=1)||
         ![command.dx,command.dy].every(v=>[-1,0,1].includes(v)))throw Error('Invalid command')
    }})
    assert.equal(calls[0],calls[1])
    assert.equal(calls[0]*2,game.ticks)
    return {a,b,...game}
  }
}

export function report(rows,jobs,seed){
  const groups={},starts=new Map()
  assert.equal(rows.length,jobs.length)
  for(const [i,r] of rows.entries()){
    const {a,b,seat,seed:start,side,starts:positions,result}=r
    assert.deepEqual({a,b,seat,seed:start},jobs[i])
    assert.ok([-1,0,1].includes(result))
    if(!starts.has(start))starts.set(start,{side,positions})
    assert.deepEqual({side,positions},starts.get(start),'Unpaired start')
    ;(groups[a]??=[]).push({...r,enemy:b})
    ;(groups[b]??=[]).push({...r,enemy:a,seat:1-seat,result:-result||0})
  }
  const reports={}
  for(const [id,games] of Object.entries(groups)){
    const by={}
    for(const enemy of Object.keys(groups))if(enemy!==id)by[enemy]=summarize(games.filter(g=>g.enemy===enemy))
    const slots=[0,1].map(s=>summarize(games.filter(g=>g.seat===s)))
    const against=enemy=>r=>r.enemy!==enemy
    const vsKestrel=id!=='Kestrel'&&groups.Kestrel&&Object.keys(groups).length>2?
      interval(games.filter(against('Kestrel')),groups.Kestrel.filter(against(id)),4000,seed):undefined
    reports[id]={...summarize(games),by,slots,score:interval(games,null,4000,seed),
      ...(vsKestrel?{vsKestrel}:{})}
  }
  return reports
}
