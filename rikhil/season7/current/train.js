import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {job,hp,summarize} from '../league.js'
import {withPool} from '../../season4/pool.js'
import {aggregate,directions,draw,gradient,initial,norm,optimizer,perturb,schedule} from './es.js'

const actor=(c,w,collect=false)=>({...c.pilot,current:{...c.policy,weights:w,...(collect?{collect}: {})}})
const stop=()=>{if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')}
export function validate(c){
  assert.equal(c.version,1)
  assert.ok([c.seed,c.epochs,c.directions,c.limit,c.select,c.selectLimit,c.archive].every(x=>Number.isSafeInteger(x)&&x>0))
  assert.ok(c.seed>=1010000000&&c.seed+50000+c.select<=1019000000)
  assert.ok(c.epochs>=2&&c.directions<=128&&c.epochs*c.directions*2<=50000)
  assert.ok(c.epochs*c.directions*8+12*c.select<=45000)
  assert.deepEqual(c.anchors,['Helm','Tidal'])
  assert.deepEqual(c.modes,['standard','arena','open','physics'])
  assert.ok(c.diverse.length&&[...c.anchors,...c.diverse].every(k=>c.rivals[k]&&!c.held[k]))
  assert.ok([c.seconds,c.damage,c.spar,c.encoder,...['radial','lateral','lead','spread','warm'].map(k=>c.policy[k])]
    .every(x=>Number.isFinite(x)&&x>=0))
  assert.ok(c.spar<=1&&[c.sigma,c.rate].every(x=>Number.isFinite(x)&&x>0))
}
export function batch(c,state,epoch,slots,sigma){
  const noise=directions(c.seed^Math.imul(epoch+1,0x3a95c63b),c.directions)
  const actors=noise.map(v=>[1,-1].map(sign=>actor(c,perturb(state.w,state.scale,v,sign*sigma),true)))
  const jobs=slots.flatMap(s=>actors[s.direction].flatMap(w=>[0,1].map(seat=>job(w,s.rival,s.seed,seat,s.condition,c.limit))))
  return {noise,jobs}
}
export function candidates(c,history,ema){
  const out={noop:initial(c.seed)}
  for(let i=1;i<=4;i++){
    const {epoch,w}=history[Math.ceil(history.length*i/4)-1]
    out['epoch'+epoch]=w
  }
  out.ema=ema.slice()
  return out
}
export function selection(c){
  return Array.from({length:c.select},(_,j)=>{
    const n=j>>1,group=j%2?c.diverse:c.anchors
    return {enemy:group[(n+(j%2?0:Math.floor(n/c.modes.length)))%group.length],condition:c.modes[n%c.modes.length],seed:c.seed+50000+j}
  })
}
async function select(c,pool,models){
  const schedule=selection(c),contenders=Object.entries(models)
  const scores=[],records=[]
  // Preserve raw paired returns for every contender and start.
  for(let i=0;i<schedule.length;i+=12){
    stop()
    const chunk=schedule.slice(i,i+12)
    const jobs=chunk.flatMap(s=>[0,1].flatMap(seat=>contenders.map(([,w])=>
      job(actor(c,w),c.rivals[s.enemy],s.seed,seat,s.condition,c.selectLimit))))
    const games=await pool(jobs)
    for(const [j,g] of games.entries()){
      const k=j%contenders.length
      const {seed,seat,condition,result,ticks,timeout}=g
      const enemy=chunk[Math.floor(j/(2*contenders.length))].enemy
      records.push({id:contenders[k][0],enemy,condition,seed,seat,result,ticks,timeout})
    }
  }
  for(const [id] of contenders){
    const rows=records.filter(g=>g.id===id)
    scores.push({id,...summarize(rows),anchors:summarize(rows.filter(g=>c.anchors.includes(g.enemy)))})
  }
  scores.sort((a,b)=>b.points-a.points||a.l-b.l)
  const chosen=scores.find(q=>q.id!=='noop').id
  return {chosen,scores,records}
}
export async function train(name,c){
  assert.match(name,/^current-[a-z0-9-]+$/)
  validate(c)
  const output='runs/s7/'+name+'.json',start=performance.now(),elapsed=()=>(performance.now()-start)/1000
  const cap=Number(process.env.S7_SECONDS||0)
  assert.ok(Number.isFinite(cap)&&cap>=0)
  const seconds=c.seconds&&cap?Math.min(cap,c.seconds):c.seconds||cap
  const state=optimizer(c),history=[],archive=[],difficulty=Object.fromEntries(c.diverse.map(k=>[k,.5]))
  await withPool(async(play,usage)=>{
    const record=(phase,extra={})=>save(output,{name,phase,done:history.length,seed:c.seed,variant:c.variant,
      seconds,elapsed:elapsed(),usage,difficulty,history,model:actor(c,state.w),ema:state.ema,...extra})
    for(let i=0;i<c.epochs;i++){
      stop()
      const begin=elapsed()
      if(i&&seconds&&begin+1.3*history.at(-1).duration>seconds)break
      const params=schedule({...c,seconds},i,begin)
      const slots=draw(c,i,difficulty,archive)
      const {noise,jobs}=batch(c,state,i,slots,params.sigma)
      const stats=aggregate(c,slots,await play(jobs),params.shape,hp)
      const grad=gradient(noise,stats.deltas,params.sigma)
      state.update(grad,params.rate)
      for(const k of c.diverse){
        const q=stats.opponents[k]
        if(q)difficulty[k]=.8*difficulty[k]+.2*q.sum/q.n
      }
      const snapshot={epoch:i+1,w:state.w.slice()}
      if((i+1)%c.archive===0)archive.push(snapshot)
      history.push({...snapshot,...params,...stats,gradientRMS:norm(grad),duration:elapsed()-begin})
      record('training')
      console.log(name,i+1,usage.jobs,usage.ticks,elapsed().toFixed(1),stats.outcomePairs)
    }
    const trainingUsage={...usage}
    record('selection',{trainingUsage})
    const models=candidates(c,history,state.ema)
    const selection=await select(c,play,models)
    const selectionUsage={workers:usage.workers}
    for(const key of ['jobs','ticks','ms'])selectionUsage[key]=usage[key]-trainingUsage[key]
    record('done',{trainingUsage,selectionUsage,selection,model:actor(c,models[selection.chosen])})
    console.log(name,selection.chosen,usage)
  },Number(process.env.S4_MAX_WORKERS||3))
}
if(import.meta.main)await train(process.argv[2],read(process.argv[3]))
