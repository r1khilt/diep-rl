// Recompile the same independent evaluator in memory, with read-only
// observation and input probes. Require exact replay parity without probes.
import assert from 'node:assert/strict'
import {compileAway,referee,classes,fastClasses} from '../away.js'
import {read,save} from '../../season6/common.js'
import {build} from '../builds.js'
import {loadNet,boosterBuild} from '../../versus/booster.js'
import {citadel,escort} from '../citadel/index.js'
const seed=376000000,source=compileAway(),normal=referee(source)
const policy=read('models/sieve.json'),net=loadNet('runs/s7/final-boost')
const slots=Object.values(net.meta.layout).reduce((n,x)=>n+(typeof x==='number'?x:x[0]*x[1]),0)
const observed=[],queued=[],applied=[]
const marker='const at = game.tick + 1 + slot.delay;',apply='p.applyInputs(a.mx, a.my, ax, ay, a.fire);'
assert.ok(source.includes(marker)&&source.includes(apply))
const tagged=source.replace(marker,marker+'globalThis.auditSlot(game.tick,s,at,this.obs);')
  .replace(apply,'globalThis.auditApply(game.tick,inst.slots.indexOf(slot),a.at);'+apply)
globalThis.auditSlot=(tick,s,at,x)=>{
  if(!s&&tick%4===0)observed.push(Array.from(x.slice(0,slots)))
  queued.push([tick,s,at])
}
globalThis.auditApply=(tick,s,at)=>applied.push([tick,s,at])
const inspect=referee(tagged)
try{
  const job={seed,policy,mode:'final',limit:64,delay:2,stride:2}
  const result=inspect(job)
  assert.deepEqual(normal(job),result)
  const [booster,external]=result.trace[0].tanks
  assert.deepEqual(booster.stats,boosterBuild(net).stats)
  assert.deepEqual(external.stats,policy.build.stats)
  for(const s of [0,1]){
    const q=queued.filter(x=>x[1]===s),a=applied.filter(x=>x[1]===s)
    assert.ok(q.every(([t,,at],i)=>t===i*2&&at===t+3))
    assert.ok(a.every(([t,,at],i)=>t===i+3&&at===t-i%2))
    console.log('slot',s,'queue',q.slice(0,3),'applied',a.slice(0,5))
  }
}finally{delete globalThis.auditApply;delete globalThis.auditSlot}
save('runs/s7/audit-observations.json',observed)
let tests=0
for(const enemy of classes)for(const fast of fastClasses.includes(enemy)?[false,true]:[false]){
  const job={policy,seed:seed+enemy,enemy,fast,limit:4,stride:2}
  const out=normal(job),[a,b]=out.trace[0].tanks
  assert.equal(a.level,45)
  assert.equal(b.level,45)
  assert.deepEqual(build(a.tank,a.stats),policy.build)
  assert.equal(b.tank,enemy)
  build(b.tank,b.stats)
  tests++
}
console.log('legal away opponent builds',tests,'actual PPO observations',observed.length)
let alternate=0,frames=0
for(let j=0;j<3;j++){
  const trial=citadel(undefined,{swarm:escort})
  const before=alternate
  const game=normal({policy:trial,seed:seed+100+j,enemy:12,limit:230,inspect:(f,a)=>{
    frames++
    if(a.alternate)alternate++
    assert.ok(Math.abs(a.aimX)<=1&&Math.abs(a.aimY)<=1)
  }})
  assert.equal(game.alternateDropped??0,alternate-before)
}
console.log({alternate,frames})
