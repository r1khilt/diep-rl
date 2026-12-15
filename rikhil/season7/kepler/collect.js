// A frozen, camera-only controller generates all trajectories. The teacher
// records the true body positions separately, solely for training targets.
import assert from 'node:assert/strict'
import {existsSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {gzipSync,gunzipSync} from 'node:zlib'
import {file,read,save} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {z} from '../builds.js'
import {digest} from '../matched.js'
import {plan,encode,modes} from '../polar/bench.js'
import {delayed} from '../tern/feeds.js'
import {receiver,profile} from '../transfer/stress.js'
import {deploy} from '../lumen/playable.js'
import {rivals} from '../gust/recipe.js'
import {actor} from '../spindrift/index.js'
import {trainingLines} from '../sundial/pressure.js'

const Lumen=deploy('Lumen',read)
const topics=['Auto5','Hunter','Predator','Streamliner','GunnerTrapper','Skimmer','AutoTrapper','Rocketeer',
  'Hybrid','Annihilator','Overlord','Triplet','Twin','PentaShot','MachineGun','Sprayer','AutoGunner','Booster','Gunner','FlankGuard']
const mirrors=Object.values(trainingLines()).filter(a=>a.build.tank===42)
assert.equal(mirrors.length,14)
const extra=(start,n)=>Object.fromEntries(mirrors.slice(start,start+n).map((w,i)=>['Peer'+(i+start),w]))
const feeds=['lag1','lag3','lag5','lag7','lag9','nearOdd','mid','thin','displaced','longView']
const set=(seed,n,bench,conditions)=>({seed,n,bench,conditions,players:{Lumen},limit:1500})
export const panels={
  learn:set(1799200000,3,{...rivals(topics,1799310000,2),...extra(0,4),Slow:actor({speed:0}),
    Heavy:actor({speed:2,move:1}),Medium:actor({speed:4}),Quick:actor({speed:6,move:1})},feeds),
  tune:set(1799210000,1,{...rivals(topics,1799320000,1),...extra(4,4)},feeds),
  regular:set(1799220000,2,{...rivals(topics,1799330000,2),...extra(0,4)},
    ['center','open','clean','jitter','burst','uneven','sampled','half','near','far'])
}
const training=new Set(['learn','regular'].flatMap(k=>Object.values(panels[k].bench).map(digest)))
for(const w of Object.values(panels.tune.bench))assert.ok(!training.has(digest(w)))
export const root=k=>fileURLToPath(file('runs/s7/kepler-'+k))
export const path=(k,i)=>root(k)+'/'+String(i).padStart(5,'0')+'.json.gz'
export const readChunk=(k,i)=>JSON.parse(gunzipSync(readFileSync(path(k,i))))
const layout={open:'spread',arena:'arena',danny:'spread',standard:'center'}
let make
export function record(c,{seed,seat,condition:key,enemy}){
  const order=a=>seat?a.toReversed():a
  const {condition,transport={}}=delayed[key]??modes[key]
  const {viewTicks,inputTicks,jitterTicks}=profile(transport)
  const p={...options(seed,condition),viewTicks,inputTicks,jitterTicks}
  const foe=c.bench[enemy],models=order([Lumen,foe])
  const sim=(make??=duelWorker())(p,layout[condition],models.map(w=>w.build))
  const pilot=createAgent(Lumen,p.side),obs=[],labels=[]
  const tape=f=>{
    const a=pilot(f)
    const objects=f.entities.filter(o=>!o.self&&(o.color===15||o.color===2))
      .map(q=>[q.x,q.y,q.radius,q.sides,+(q.color===15)])
    obs.push([f.tick,f.gridX,f.gridY,f.healthFraction,objects,a.dx,a.dy,a.aimX,a.aimY,+!!a.fire])
    return a
  }
  const peers=order([tape,createAgent(foe,p.side)]).map((a,i)=>receiver(a,seed,i,transport))
  let frames=sim.observe(),state=sim.audit(),ticks=0
  while(ticks<c.limit&&state.every(r=>r.health>0)){
    const [a,b]=order(state)
    labels.push([a.x,a.y,b.x,b.y].map(x=>Math.round(x*z)))
    frames=sim.step(peers.map((r,i)=>r.sample(frames[i],ticks)))
    state=sim.audit()
    ticks++
  }
  const hp=order(state.map(q=>q.health))
  const out=encode({ticks,hp,result:+(hp[0]>0)- +(hp[1]>0),timeout:hp[0]>0&&hp[1]>0})
  return {side:p.side,obs,labels,out}
}
export function validate(c,task,item){
  const {out,labels,obs,side}=item
  const [r,t,d,x,y]=out
  assert.ok(t<=c.limit&&t>0&&labels.length===t)
  assert.equal(side,options(task.seed,(delayed[task.condition]??modes[task.condition]).condition).side)
  assert.equal(r,+(x>0)- +(y>0))
  assert.equal(d,+(x>0&&y>0))
  let last=-1,seen=0
  for(const [tick,u,v,h,objects,dx,dy,a,b,fire] of obs){
    assert.ok(tick>last&&tick<t&&Number.isInteger(tick))
    last=tick
    assert.ok([u,v,h,dx,dy,a,b,fire].every(Number.isFinite))
    const [ox,oy,tx,ty]=labels[tick]
    assert.ok(Math.abs(ox-u)<=1&&Math.abs(oy-v)<=1)
    const body=objects.find(q=>q[4]&&q[3]===1&&q[2]===34)
    if(body){
      assert.ok(Math.abs(tx-u-body[0])<=1&&Math.abs(ty-v-body[1])<=1)
      seen++
    }
  }
  return [r,t,d,obs.length,seen]
}
export function run(k,count=Infinity){
  assert.ok(Object.hasOwn(panels,k))
  const c=panels[k],jobs=plan(c),hash=digest(c),checks=[],summary=[]
  mkdirSync(root(k),{recursive:true})
  const start=performance.now()
  let ticks=0,frames=0,visible=0
  for(let i=0;i<jobs.length&&i<count;i+=16){
    if(existsSync(file('runs/s7/STOP')))throw Error('Training stopped')
    const group=jobs.slice(i,i+16),dest=path(k,i)
    let q
    if(existsSync(dest))q=readChunk(k,i)
    else{
      const rows=group.map(t=>record(c,t))
      q={hash,group,rows}
      for(let j=0;j<group.length;j++)validate(c,group[j],rows[j])
      writeFileSync(dest+'.part',gzipSync(JSON.stringify(q),{level:1}))
      renameSync(dest+'.part',dest)
    }
    assert.equal(q.hash,hash)
    assert.deepEqual(q.group,group)
    assert.equal(q.rows.length,group.length)
    for(let j=0;j<group.length;j++){
      const row=validate(c,group[j],q.rows[j])
      summary.push(row)
      ticks+=row[1];frames+=row[3];visible+=row[4]
    }
    checks.push(digest(q))
    if(i===0||summary.length%128===0||summary.length===jobs.length)
      console.log(k,summary.length,jobs.length,ticks,frames,visible,Math.round(performance.now()-start))
  }
  if(summary.length===jobs.length){
    const entry={hash,checks,summary,jobs:summary.length,ticks,frames,visible}
    const dest='season7/kepler/'+k+'-traces.json'
    if(existsSync(file(dest)))assert.deepEqual(entry,read(dest))
    else save(dest,entry)
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  assert.ok(['run','smoke','show'].includes(op)&&keys.length>0)
  for(const k of keys){
    if(op==='show')console.log(k,digest(panels[k]),plan(panels[k]).length)
    else run(k,op==='smoke'?16:Infinity)
  }
}
