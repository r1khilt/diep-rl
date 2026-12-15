// Factory screening uses the archived Quay controller with legal stat allocations.
import assert from 'node:assert/strict'
import {read,save} from '../../../season6/common.js'
import {pairs,summarize} from '../../league.js'
import {interval} from '../../stats.js'
import {build} from '../../builds.js'
import {withPool} from '../../../season4/pool.js'
const tidal=read('models/tidal.json')
const quay=read('season7/quay/balanced.json')
const q=(settings,s=quay.build.stats)=>({build:build(52,s),quay:{...quay.quay,...settings}})
export const choices={
  Quay:quay,
  Pivot:q({flank:222,depth:138,brake:5,pulse:0,split:54,pressure:1.4,lead:1.02}),
  Braid:q({flank:240,depth:305,brake:8,pulse:177,pressure:1.15}),
  Vault:q({flank:210,depth:246,pulse:192,base:{gap:950,avoid:12,drive:4,orbit:2,swap:31}},[7,7,7,7,5,0,0,0]),
  Float:q({flank:182,depth:220,pulse:125,walk:4,range:795,hold:2.2,trust:.7,escape:1.7}),
  Far:q({flank:280,depth:300,pulse:95,walk:8,range:895,hold:2.5,escape:1.2},[6,7,7,7,6,0,0,0]),
  Shield:q({flank:140,depth:163,pulse:120,avoid:.65,brake:4,lead:.96},[2,7,7,7,7,0,3,0]),
  Span:q({flank:315,depth:130,pulse:220,avoid:3.5,lead:.91,follow:.63}),
  Veer:q({depth:256,flank:182,pulse:90,brake:3,guard:.45,pressure:.6,lead:1.03,precision:18}),
  Sweep:q({depth:151,flank:240,pulse:185,timing:{delay:4,window:2,pulse:0},follow:.55,pressure:2.15,brake:11}),
  Wave:q({depth:170,flank:168,pulse:132,brake:9,follow:1.3,avoid:1.85,lead:.77},[4,7,7,7,7,1,0,0]),
  Tide:q({depth:250,flank:205,pulse:146,brake:6,avoid:1.72,timing:{delay:3,window:1,follow:1.1},base:{gap:760,avoid:5,drive:3,orbit:2.2,swap:24}}),
}
const screen=Object.keys(choices)
const extended={
  Delta:q({...choices.Braid.quay,flank:310,brake:11,guard:.4,pressure:.62,precision:18,lead:1.04}),
  Front:q({...choices.Braid.quay,flank:275,depth:380,pulse:140,brake:4,avoid:3,guard:.66,lead:1}),
  Sail:q({...choices.Braid.quay,base:{gap:1000,drive:5,avoid:10,orbit:2,swap:22,margin:27}}),
  Core:q({...choices.Braid.quay,avoid:.3,pressure:1.9,precision:15,guard:.12}),
  Recur:q({...choices.Braid.quay,flank:160,depth:330,pulse:250,brake:12,follow:.3,timing:{delay:3,window:1,pulse:45}}),
  Peel:q({...choices.Braid.quay,flank:256,depth:315,split:0,pulse:115,brake:10,avoid:3.1,extra:1,timing:{delay:3,window:1,lead:.7}}),
  Crest:q({...choices.Braid.quay,flank:195,depth:225,brake:7,pulse:65,window:1,precision:17,volley:12,pressure:.55}),
}
Object.assign(choices,extended)
const stages={
  screen:{seed:1901000000,n:1,pilots:screen},
  select:{seed:1901100000,n:4,pilots:['Quay','Braid','Veer','Sweep',...Object.keys(extended)]},
  check:{seed:1901200000,n:6,pilots:['Veer','Quay']},
}
const modes=['standard','arena','open','lag','physics']
const rivals=stage=>stage==='check'?{Tidal:tidal,Pulse:read('models/pulse.json')}:{Tidal:tidal}
function schedule(stage,name,other){
  const {seed,n}=stages[stage]
  return modes.flatMap((m,i)=>pairs(choices[name],other,seed+i*10000,n,m,1500))
}
function compact(rows){
  const {w,l,d,points}=summarize(rows)
  return {w,l,d,points,results:rows.map(g=>g.result)}
}
async function run(stage){
  assert.ok(Object.hasOwn(stages,stage),'Expected screen, select, check or report')
  const {seed,n,pilots}=stages[stage],result={}
  const usage=await withPool(async play=>{
    for(const name of pilots){
      const r=result[name]={}
      for(const [enemy,other] of Object.entries(rivals(stage))){
        const rows=await play(schedule(stage,name,other))
        const {w,l,d,points}=r[enemy]=compact(rows)
        console.log(name,enemy,w,l,d,points)
      }
    }
  },2)
  save('runs/s7/gauntlet-counter-'+stage+'.json',{seed,n,modes,usage,result})
}

// Rebuild the paired schedule from stored outcomes. This also checks that
// all three stages can be reproduced from the same pilot lists and seeds.
export function report(records){
  assert.deepEqual(choices.Veer,read('season7/gauntlet/counters/veer.json'))
  const check={}
  for(const [stage,{seed,n,pilots}] of Object.entries(stages)){
    const block=records[stage]
    assert.equal(block.seed,seed)
    assert.equal(block.n,n)
    assert.deepEqual(block.modes,modes)
    assert.deepEqual(Object.keys(block.result),pilots)
    let games=0
    const targets=rivals(stage)
    for(const [name,matchups] of Object.entries(block.result)){
      assert.deepEqual(Object.keys(matchups),Object.keys(targets))
      for(const [enemy,record] of Object.entries(matchups)){
        const rows=schedule(stage,name,targets[enemy]).map(({seed,seat,condition},i)=>{
          const result=record.results[i]
          assert.ok([-1,0,1].includes(result))
          return {seed,seat,condition,enemy,result}
        })
        assert.deepEqual(compact(rows),record)
        games+=rows.length
        if(stage==='check')(check[name]??=[]).push(...rows)
      }
    }
    assert.equal(games,block.games??block.usage.jobs)
  }
  return interval(check.Veer,check.Quay)
}

if(import.meta.main){
  const stage=process.argv[2]??'screen'
  if(stage==='report'){
    const archive=read('season7/gauntlet/counters/results.json')
    if(process.argv[3]==='replay'){
      for(const name of Object.keys(stages)){
        const {usage,...block}=read('runs/s7/gauntlet-counter-'+name+'.json')
        assert.deepEqual({...block,games:usage.jobs,ticks:usage.ticks},archive[name])
      }
    }
    console.log('Veer minus Quay, paired score difference',report(archive))
  }else await run(stage)
}
