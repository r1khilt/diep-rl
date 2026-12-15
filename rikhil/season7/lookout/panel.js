import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
import {pool,schedule} from '../formation/matches.js'
import {rivals} from '../clash/recipe.js'
const Flank=read('season7/flank/local.json'),Wild=read('season7/flank/wild.json')
export const base=read('models/squall.json')
const {Helm,Cover,Formation,Maple,Sail,Orbit,Snare}=rivals
export const rosters={first:{Flank,Wild},controls:{Helm,Cover,Formation,Maple,Sail,Orbit,Snare}}
const w=lookout=>({...base,lookout})
export const players={Squall:base,Lookout:w({}),Fire:w({move:0}),Drive:w({aim:0}),Clean:w({seek:0}),
  Snap:w({gap:95,lead:.42,extra:-1,orbit:0,strafe:.45,min:4}),Charge:w({orbit:0,strafe:0,push:3}),
  Arc:w({turn:28,orbit:1.8,strafe:1.9,lock:.6,lead:.25}),Late:w({lead:1.1,extra:2,orbit:.4,offset:1}),
  Guard:w({push:1,strafe:2,turn:19,orbit:1.5,lock:1.7,gap:325}),Hunt:w({gap:145,stride:1,lead:.52,bias:1,guard:22,drive:3,strafe:.8})}
export async function panel(name,seed,n,conditions,variants,roster,limit=1500){
  assert.match(name,/^lookout-[a-z0-9-]+$/)
  assert.ok(seed>=1150000000&&seed+conditions.length*n<1160000000)
  const jobs=schedule(seed,n,Object.keys(roster),conditions,limit)
  const ids=Object.keys(variants)
  assert.equal(ids[0],'Squall')
  await pool(roster,conditions,async(play,usage)=>{
    const records={},stats={}
    for(const id of ids){
      const [rows]=await play([variants[id]],jobs)
      const g=records[id]=rows.map(({seed,enemy,condition,seat,result,ticks,timeout})=>
        ({seed,enemy,condition,seat,result,ticks,timeout}))
      const q=stats[id]={...summarize(g),change:interval(g,records.Squall),score:interval(g)}
      console.log(id,q.w,q.l,q.d,q.points.toFixed(4),q.change.mean.toFixed(4),usage.jobs)
      save('runs/s7/'+name+'.json',{seed,n,conditions,limit,ids,enemies:Object.keys(roster),variants,records,stats,usage})
    }
  })
}
if(import.meta.main){
  const [name,seed,n,modes,list='all',roster='first']=process.argv.slice(2)
  await panel(name,+seed,+n,modes.split(','),list==='all'?players:Object.fromEntries(list.split(',').map(k=>[k,players[k]])),rosters[roster])
}
