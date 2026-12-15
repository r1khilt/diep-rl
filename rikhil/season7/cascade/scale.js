import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {recipe,digest} from './config.js'

export const capacity=32768
export function scaled(run,starts=capacity){
  assert.ok(Number.isSafeInteger(run)&&run>=0&&run<64)
  assert.ok(Number.isSafeInteger(starts)&&starts>=64&&starts<=capacity&&starts%64===0)
  const c=recipe('full')
  const seed=1371100000+capacity*run
  const scale={run,scheduled:starts,seed,noise:seed+4000000,bootstrapSeed:1377900000+64*run,
    rosterHash:digest({train:c.train,held:c.held,modes:c.modes})}
  return {...c,seed,starts,scale}
}
export function plan(name,c,perShard=1024,n=16,confirmSeed=1378700000){
  assert.match(name,/^cascade-[a-z0-9-]+$/)
  assert.ok(Number.isSafeInteger(perShard)&&perShard>=64&&perShard<=capacity&&perShard%64===0)
  assert.ok(Number.isSafeInteger(n)&&n>=1&&Number.isSafeInteger(confirmSeed)&&
    confirmSeed>=1378600000&&confirmSeed+n*32<=1379800000)
  const p='runs/s7/'+name,input=p+'-in.json'
  const shards=[]
  for(let start=0;start<c.starts;start+=perShard){
    const count=Math.min(perShard,c.starts-start)
    const tag=name+'-s'+String(shards.length).padStart(3,'0')
    shards.push({name:tag,entry:'cascade/shard',args:input+' '+start+' '+count,
      start,count,games:count*6,output:'runs/s7/'+tag+'.json'})
  }
  const fit=p+'-fit.json',check=name+'-check',results=p+'-check.json'
  const commands={
    fit:'runs/s7/torch-env/bin/python -B season7/cascade/fit.py '+fit+' '+input+' '+
      p+'-s[0-9][0-9][0-9].json --epochs 14 --batch 512 --members 8',
    packet:'node season7/cascade/evaluate.js '+check+' '+input+' '+fit+' '+confirmSeed+' '+n+' 1500',
    report:'node season7/cascade/report.js '+name+'-summary '+input+' '+fit+' '+results
  }
  return {name,hash:digest(c),scale:c.scale,trainGames:c.starts*6,shards,commands,
    evaluation:{name:check,entry:'cascade/evaluate',args:p+'-check-in.json',output:results,games:n*384}}
}
if(import.meta.main){
  const [name,id,starts,perShard,n,seed]=process.argv.slice(2)
  const c=scaled(+id,starts?+starts:capacity)
  const packet=plan(name,c,perShard?+perShard:1024,n?+n:16,seed?+seed:1378700000)
  save('runs/s7/'+name+'-in.json',c)
  save('runs/s7/'+name+'-plan.json',packet)
  console.log(name,packet.shards.length,'shards',packet.trainGames,'training',packet.evaluation.games,'confirmation')
  console.log(packet.shards[0],packet.commands,packet.evaluation)
}
