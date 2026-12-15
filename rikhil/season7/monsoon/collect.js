// A forecasting teacher may use future observations as labels. The record
// contains only what Cirrus could see through its delayed camera.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {receiver,profile} from '../transfer/stress.js'
import {projected} from './motion.js'
import {digest} from '../matched.js'
import {encode,plan} from '../polar/bench.js'
import {delayed} from '../tern/feeds.js'
import {cirrus} from '../plover/playable.js'
import {rivals} from '../gust/recipe.js'

export const Cirrus=cirrus(read('models/vortex.json'))
export const classes=['Twin','Triplet','MachineGun','PentaShot']
export const shifted=['TwinFlank','FlankGuard','TripleTwin','Sprayer']
const make=(seed,n,bench,conditions)=>({seed,n,bench,players:{Cirrus},conditions,limit:1250})
export const panels={
  train:make(1794000000,4,rivals(classes,1794800000,4),['lag1','lag3','lag5','lag7','lag9']),
  val:make(1794010000,2,rivals(classes,1794810000,2),['nearOdd','mid','thin','longView']),
  fresh:make(1794020000,2,rivals(shifted,1794820000,2),['nearOdd','mid','thin','longView'])
}
export const path=k=>'runs/s7/monsoon-cameras-'+k+'.json'
let create
export function record(c,{seed,seat,enemy,condition:key}){
  const order=a=>seat?a.toReversed():a
  const {condition,transport}=delayed[key]
  const {viewTicks,inputTicks,jitterTicks}=profile(transport)
  const p={...options(seed,condition),viewTicks,inputTicks,jitterTicks}
  const foe=c.bench[enemy],layout={open:'spread',arena:'arena',danny:'spread',standard:'center'}[condition]
  const sim=(create??=duelWorker())(p,layout,order([Cirrus.build,foe.build]))
  const act=createAgent(Cirrus,p.side),obs=[]
  const tape=f=>{obs.push(projected(f));return act(f)}
  const peers=order([tape,createAgent(foe,p.side)]).map((a,i)=>receiver(a,seed,i,transport))
  let frames=sim.observe(),ticks=0,state=sim.audit()
  while(ticks<c.limit&&state.every(r=>r.health>0)){
    frames=sim.step(peers.map((r,i)=>r.sample(frames[i],ticks)))
    ticks++
    state=sim.audit()
  }
  const hp=order(state.map(s=>s.health))
  const outcome=encode({ticks,hp,result:+(hp[0]>0)- +(hp[1]>0),timeout:hp[0]>0&&hp[1]>0})
  return {side:p.side,obs,outcome}
}
export function validate(k,source=read(path(k)),partial=false){
  const c=panels[k],jobs=plan(c),v=source.rows
  assert.equal(source.hash,digest(c))
  assert.ok(v.length<=jobs.length&&(partial||v.length===jobs.length))
  let frames=0,visible=0,ticks=0
  for(const [i,{side,obs,outcome}] of v.entries()){
    const [result,t,draw,a,b]=outcome
    assert.equal(side,options(jobs[i].seed,delayed[jobs[i].condition].condition).side)
    assert.ok(Number.isSafeInteger(t)&&t>0&&t<=c.limit)
    assert.equal(result,+(a>0)- +(b>0))
    assert.equal(draw,Number(a>0&&b>0))
    assert.ok(obs.length>0&&obs.length<=Math.ceil(t/2))
    ticks+=t
    for(const [j,row] of obs.entries()){
      assert.ok([3,5].includes(row.length)&&row.every(Number.isSafeInteger))
      assert.ok(row[0]>=0&&row[0]<t)
      if(j)assert.equal(row[0]-obs[j-1][0],2)
      visible+=+(row.length===5)
      frames++
    }
  }
  return {hash:source.hash,trace:digest(v),jobs:v.length,ticks,frames,visible}
}
export function collect(k){
  assert.ok(Object.hasOwn(panels,k))
  const dest=path(k),c=panels[k],jobs=plan(c)
  const q=existsSync(file(dest))?read(dest):{hash:digest(c),rows:[]}
  validate(k,q,true)
  const start=performance.now()
  for(const job of jobs.slice(q.rows.length)){
    q.rows.push(record(c,job))
    if(q.rows.length%32===0||q.rows.length===jobs.length){
      validate(k,q,true)
      save(dest,q)
      console.log(k,q.rows.length,'/',jobs.length,Math.round(performance.now()-start))
    }
  }
  console.log(validate(k,q))
}
if(import.meta.main){
  const [op,...ids]=process.argv.slice(2)
  if(op==='run')ids.forEach(collect)
  else if(op==='manifest')save('season7/monsoon/manifest.json',Object.fromEntries(Object.keys(panels).map(k=>[k,validate(k)])))
  else throw Error('Use run train val fresh or manifest')
}
