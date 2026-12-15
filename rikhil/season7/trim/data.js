// Separate, speed-stratified training games for a controller that can
// intervene on regular feeds as well as irregular ones.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {player,allocation} from '../ballast/recipe.js'
import {rivals} from '../gust/recipe.js'
import {schedule,run} from '../gust/shard.js'
import {job,manifest,pack} from '../gust/data.js'
import {Windrose} from '../windrose/recipe.js'

const tasks=['Tank','Twin','Triplet','TripleTwin','PentaShot','Auto5','MachineGun',
  'FlankGuard','TwinFlank','TripleShot','Gunner','Auto3']
const more=['Sprayer','QuadTank','Booster','Rocketeer','Annihilator','TriTrapper']
export const speeds=[0,3,6,4]
const cases={
  trimcheck:{seed:1781000000,n:1,limit:350,bench:rivals(['Tank','Triplet','Twin'],1788010000,1),
    conditions:['center','half','burst'],parts:1},
  trim:{seed:1781100000,n:4,limit:940,bench:rivals(tasks,1788020000,1,true),
    conditions:['center','open','half','burst'],parts:4},
  trimlarge:{seed:1782000000,n:24,limit:1250,bench:rivals([...tasks,...more],1788040000,3,true),
    conditions:['center','open','physics','half','sampled','burst','jitter','uneven'],parts:16}
}
export function config(stage,part=0){
  assert.ok(Object.hasOwn(cases,stage))
  const c=cases[stage]
  assert.ok(Number.isSafeInteger(part)&&part>=0&&part<c.parts)
  return {stage,part,adapter:'trim',pilot:player(allocation(speeds[part%4]),{},Windrose),
    group:4,stride:96,view:'silent',exploreAnchor:true,...c}
}
export function validate(stage){
  const main=config(stage)
  const map=new Map(),seen=new Set()
  for(let i=0;i<main.parts;i++){
    const c=config(stage,i),speed=c.pilot.build.stats[4]
    assert.equal(digest(c.bench),digest(main.bench))
    for(const row of schedule(c)){
      const id=row.enemy+'/'+row.condition
      const count=map.get(id)??new Uint32Array(speeds.length)
      const key=2*row.seed+row.seat
      assert.ok(!seen.has(key))
      seen.add(key)
      count[speeds.indexOf(speed)]++
      map.set(id,count)
    }
  }
  assert.equal(map.size,main.conditions.length*Object.keys(main.bench).length)
  if(main.parts>1)for(const counts of map.values())for(const count of counts)assert.equal(count,main.n/2)
  return {seats:seen.size,max:seen.size*main.group}
}
if(import.meta.main){
  const [op,stage,initial='0',n,id]=process.argv.slice(2)
  const {parts}=config(stage),start=+initial,count=n?+n:parts-start
  assert.ok(['show','pack','verify','run'].includes(op))
  assert.ok(Number.isSafeInteger(start)&&Number.isSafeInteger(count)&&start>=0&&start+count<=parts&&count>0)
  console.log(stage,validate(stage))
  if(op==='pack')pack(stage,+id,start,count,config)
  if(op==='run')for(let i=start;i<start+count;i++){
    const c=config(stage,i),{name,args}=job(stage,i)
    save(args,c)
    console.log(name,await run(c,'runs/s7/'+name+'.json').then(q=>q.usage))
  }
  if(op==='verify'||(op==='run'&&start===0&&count===parts)){
    const m=manifest(stage,config)
    save('runs/s7/gust-'+stage+'-manifest.json',m)
    console.log(m.counts)
  }
}
