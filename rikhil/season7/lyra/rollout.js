// Roll out one complete game under the reference policy. Choose a decision
// and replay all other options from tick zero. Following the intervention
// the policy resumes on the observations of that branch, not the reference.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {rng} from '../../sim/engine.js'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
import {game} from '../lagoon/game.js'
import {Lumen} from '../lumen/recipe.js'
import {rivals} from '../gust/recipe.js'
import {info,options,controller,columns,size} from './decision.js'
import {menu} from './aim.js'
import {model,plan} from './scout.js'

const core=['PentaShot','Predator','Annihilator','Triplet','Streamliner','Hunter',
  'Overlord','Auto5','Rocketeer','AutoTrapper','GunnerTrapper','Hybrid']
const more=['Booster','Twin','MachineGun','Sprayer','AutoGunner','Destroyer','Skimmer','Gunner']
const feeds=['burst','jitter','loss','uneven','short']
const spec=(seed,n,bench,conditions=feeds)=>({seed,n,bench,conditions})
export const sets={
  warm:spec(1792310000,4,rivals(core,1792380000,2)),
  wide:spec(1792315000,6,rivals([...core,...more],1792381000,3)),
  repeat:spec(1792320000,4,rivals(core,1792382000,3)),
  unseen:spec(1792325000,4,rivals(more,1792383000,4)),
  check:spec(1792330000,4,rivals(core,1792384000,3))
}
const packed=rows=>Buffer.concat(rows.map(v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength))).toString('base64')
export function explore(task){
  const random=rng((task.seed*2+task.seat)>>>0),p=random()
  // Keep has support even when a new correction is normally preferred.
  const usual=p<.3?0:p<.65?2:3
  const coins=Array.from({length:32},()=>random()<.23?Math.floor(options.length*random()):usual)
  return (_,i)=>coins[i]
}
export function collect(task,rival,policy=explore(task)){
  const trace=[]
  function simulate(step=-1,action=-1){
    let reached=false
    const pick=(rows,i,t,previous)=>{
      const before=policy(rows,i,t,previous)
      if(step===-1)trace.push([t,previous,before,packed(rows)])
      else if(i<=step){
        assert.deepEqual([t,previous,before,packed(rows)],trace[i],'Divergence before intervention')
        if(i===step){reached=true;return action}
      }
      return before
    }
    const result=game(Lumen,rival,task,(base,side)=>controller(base,side,model,pick))
    assert.ok(step===-1||reached)
    return result
  }
  const reference=simulate()
  if(!trace.length)return {step:-1,results:[reference]}
  // Randomly inspect the opening, a near-term continuation, or any point
  // in the reference episode. The draw cannot inspect a terminal reward.
  const random=rng(task.seed+137*task.seat+31415)
  const p=random(),step=p<.35?0:p<.65?Math.min(1,trace.length-1):Math.floor(random()*trace.length)
  const [t,previous,chosen,encoded]=trace[step]
  const results=options.map((_,k)=>k===chosen?reference:simulate(step,k))
  return {step,t,previous,chosen,encoded,results}
}
export function verify(r){
  const {step,t,previous,chosen,encoded,results}=r
  assert.ok(Number.isSafeInteger(step)&&step>=-1&&step<24)
  if(step>=0){
    assert.ok(Number.isInteger(t)&&t>=40+step*info.interval&&t<1500)
    for(const j of [previous,chosen])assert.ok(Number.isInteger(j)&&j>=0&&j<options.length)
    const bytes=Buffer.from(encoded,'base64')
    assert.equal(bytes.toString('base64'),encoded)
    assert.ok(bytes.length%columns===0&&bytes.length>=columns&&bytes.length<=columns*size)
    const v=new Int8Array(bytes.buffer,bytes.byteOffset,bytes.length)
    assert.ok(v.every(x=>Math.abs(x)<=120))
    for(let i=0;i<v.length;i+=columns)for(let j=0;j<info.capacity;j++)
      assert.ok([0,60].includes(v[i+info.body+j*info.token]))
  }
  assert.equal(results.length,step<0?1:options.length)
  for(const row of results){
    const [out,ticks,changes]=row
    assert.ok(row.length===3&&row.every(Number.isSafeInteger)&&[-1,0,1].includes(out)&&
      ticks>0&&ticks<=1500&&changes>=0&&changes<=ticks)
    if(step>=0)assert.ok(ticks>t)
  }
}
export function totals(rows){
  let games=0,ticks=0,choices=0,variable=0
  for(const row of rows){
    verify(row)
    games+=row.results.length
    for(const r of row.results)ticks+=r[1]
    choices+=+(row.step>=0)
    variable+=+(new Set(row.results.map(r=>r[0])).size>1)
  }
  return {games,ticks,choices,variable}
}
export const shards=4
export function prepare(key,part){
  const spec=sets[key]
  assert.ok(spec&&Number.isInteger(part)&&part>=0&&part<shards)
  const list=plan(spec).filter((_,i)=>Math.floor(i/2)%shards===part)
  const hash=digest({key,part,spec,model,Lumen,info,menu,list})
  return {list,hash,spec}
}
export const path=(key,part)=>'runs/s7/lyra-'+key+'-'+part+'.json'
export function run(key,part){
  assert.ok(['warm','wide'].includes(key))
  const {list,hash,spec}=prepare(key,part)
  const dest=path(key,part),q=existsSync(file(dest))?read(dest):{hash,rows:[],ms:0}
  assert.equal(q.hash,hash)
  assert.ok(q.rows.length<=list.length)
  const start=performance.now()-q.ms
  for(const task of list.slice(q.rows.length)){
    if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
    const v=collect(task,spec.bench[task.enemy])
    verify(v)
    q.rows.push(v)
    if(q.rows.length%8===0||q.rows.length===list.length){
      q.ms=Math.round(performance.now()-start)
      save(dest,q)
      console.log(key,part,q.rows.length,list.length,q.ms,totals(q.rows))
    }
  }
}
if(import.meta.main){
  const [key,...parts]=process.argv.slice(2)
  for(const part of parts)run(key,+part)
}
