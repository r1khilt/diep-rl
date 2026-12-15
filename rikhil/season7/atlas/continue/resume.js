// Atlas PPO. Match the update order in season7/train.js. A checkpoint
// represents the boundary after one complete iteration.
import {withPool} from '../../../season4/pool.js'
import {init,optimizer,update} from '../../../season4/net.js'
import {rng} from '../../../sim/engine.js'
import {count} from '../../../season6/common.js'
import {job,hp,opponents} from '../../league.js'
import {policyLayout} from '../../tactics.js'
import {advantages} from '../../returns.js'
import {existsSync,readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import {serialize,deserialize} from 'node:v8'
import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const hash=value=>createHash('sha256').update(value).digest('hex')
const [name,config,variant]=process.argv.slice(2)
if(!name||!/^[a-zA-Z0-9_-]+$/.test(name)||!config)throw Error('Expected name config [variant]')
const dir=process.env.S7_DIR||'runs/s7'
mkdirSync(dir,{recursive:true})
const path=join(dir,name+'.state.gz'),output=join(dir,name+'.json')
function atomic(file,bytes){
  const temp=file+'.'+process.pid+'.tmp'
  writeFileSync(temp,bytes,{flush:true})
  renameSync(temp,file)
}
const raw=readFileSync(config),input=JSON.parse(raw)
if(variant!==undefined&&(!Object.hasOwn(input.variants,variant)||!/^[0-9]+$/.test(variant)))throw Error('Unknown variant')
const spec=variant===undefined?input:{...input.common,...input.variants[variant]}
if(variant!==undefined){
  spec.actors=spec.actors.map(id=>input.bank[id]??id)
  spec.pilot=input.bank[spec.start]??spec.pilot
}
if(process.env.S7_ITERATIONS)spec.iterations=Number(process.env.S7_ITERATIONS)
const {pilot,seed,iterations=200,games=112,hidden=32,stride=10,rate=.0027,entropy=.012,damage=.45,prior=1,limit=600}=spec
const modes=spec.modes??['standard','arena','standard','lag','open','physics','standard']
const actors=spec.actors.map(a=>typeof a==='string'?opponents[a]:a)
if(!actors.length||actors.some(x=>!x)||!pilot.build)throw Error('Invalid roster')
const seconds=Number(process.env.S7_SECONDS??spec.seconds??0)
const every=Number(process.env.S7_CHECKPOINT??25)
const stop=Number(process.env.S7_STOP_AT??iterations)
for(const n of [every,iterations,games,stop,limit,hidden,stride,spec.keep??5])assert.ok(Number.isSafeInteger(n)&&n>0)
assert.ok(Number.isFinite(seconds)&&seconds>=0&&Number.isSafeInteger(seed)&&seed>=0&&seed+games*iterations<=2**32)
const source=['../resume.js','./resume.js','../../league.js','../../returns.js','../../tactics.js',
  '../../../season4/net.js','../../../sim/engine.js','../../../season4/jobs.js']
const provenance={format:1,node:process.version,platform:process.platform,arch:process.arch,
  code:hash(source.map(s=>hash(readFileSync(new URL(s,import.meta.url)))).join('')),
  bundle:process.env.S7_BUNDLE_ID??null,input:hash(raw),resolved:hash(JSON.stringify({spec,actors})),
  variant:variant??null,iterations,games,seed}
const resuming=process.env.S7_RESUME==='1'
if(!resuming&&(existsSync(path)||existsSync(output)))throw Error('Run already exists. Set S7_RESUME=1 for exact continuation.')
const state=resuming?deserialize(gunzipSync(readFileSync(path))):null
if(resuming)assert.deepEqual(state.provenance,provenance,'Checkpoint provenance mismatch')
const version=spec.version??pilot.brain?.version??1,L=policyLayout(hidden,version)
// engine.rng advances the 32-bit seed by this fixed increment per draw.
let rngState=state?.rngState??seed
const stream=rng(rngState)
function random(){
  rngState=(rngState+0x6d2b79f5)|0
  return stream()
}
const pick=a=>a[Math.floor(random()*a.length)]
const adam=state?.adam??optimizer(L)
const theta=state?.theta??(pilot.brain?Float32Array.from(pilot.brain.weights):init(L,random))
if(!state&&!pilot.brain)theta[L.bp]=theta[L.bp+L.groups[0]]=prior
if(theta.length!==L.size)throw Error('Starting weights have wrong dimension')
const policy=(weights,explore)=>({...pilot,brain:{hidden,stride,weights,...(version===2?{version}:{}),...(explore===undefined?{}:{explore})}})
const snapshot=()=>Array.from(theta,x=>Math.round(x*1e6)/1e6)
const history=state?.history??[],archive=state?.archive??[],frozen=state?.frozen??[]
let samples=state?.samples??0
const started=Date.now()
const difficulty=state?.difficulty??actors.map(()=>.5)
function publish({iter,usage,ms}){
  const summary={seed,usage,history:spec.compact?history.filter(x=>x.iter%10===0||x.iter===iter):history,
    archive:archive.map(weights=>policy(weights)),samples,iter,ms,model:iter===iterations?undefined:policy(snapshot()),provenance}
  atomic(output,JSON.stringify(summary))
}
if(process.env.S7_EXPORT_ONLY==='1'){
  if(!state)throw Error('Export requires S7_RESUME=1 and a matching state file')
  publish(state)
  process.exit(0)
}
const first=(state?.iter??0)+1
if(first>Math.min(stop,iterations))throw Error('No remaining iterations before stop')
let interrupted=false
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{interrupted=true})
function challenge(){
  if(!spec.hard||random()>spec.hard)return Math.floor(random()*actors.length)
  let r=random()*difficulty.reduce((s,x)=>s+x,0)
  return difficulty.findIndex((v,i)=>(r-=v)<=0||i===actors.length-1)
}
await withPool(async(play,usage)=>{
  for(let iter=first;iter<=iterations;iter++){
    if(existsSync(join(dir,'STOP')))throw Error('Stop')
    const requests=[],scales=[],opponentIds=[]
    for(let i=0;i<games;i++){
      const self=random()<(spec.self??.26)
      const opponent=self?-1:challenge()
      opponentIds.push(opponent)
      const rival=self?(frozen.length&&random()<.5?policy(pick(frozen)):policy(theta)):actors[opponent]
      const seedRng=Math.floor(random()*4294967296)
      const actor=policy(theta,seedRng)
      requests.push(job(actor,rival,seed+(iter-1)*games+i,i%2,pick(modes),limit))
      scales.push([hp(actor),hp(rival)])
    }
    const rows=await play(requests)
    if(spec.hard)rows.forEach((r,i)=>{
      const k=opponentIds[i]
      if(k>=0)difficulty[k]=.94*difficulty[k]+.06*(.08+(1-r.result)/2)
    })
    const batch=advantages(rows,scales,{damage,gamma:spec.gamma,lambda:spec.lambda})
    const fraction=(iter-1)/iterations
    const train=update(L,theta,adam,batch,{
      rate:rate*(1-.78*fraction),epochs:spec.epochs??4,minibatch:256,clip:.2,value:.42,
      entropy:entropy*(1-.8*fraction),maxNorm:.65
    },random)
    if(!Number.isFinite(train.value)||!theta.every(Number.isFinite))throw Error('Invalid PPO update')
    samples+=batch.act.length
    history.push({iter,decisions:batch.act.length,record:count(rows),...train})
    if(iter%10===0)frozen.push(theta.slice())
    const last=iter===iterations
    if(iter%Math.ceil(iterations/(spec.keep??5))===0||last)archive.push(snapshot())
    const pause=interrupted||iter>=stop||Boolean(seconds&&(Date.now()-started)/1000>=seconds)||existsSync(join(dir,'STOP'))
    if(iter%every===0||iter===1||last||pause){
      const totals={workers:usage.workers,jobs:(state?.usage.jobs??0)+usage.jobs,
        ticks:(state?.usage.ticks??0)+usage.ticks,ms:(state?.usage.ms??0)+usage.ms}
      const ms=(state?.ms??0)+Date.now()-started
      const checkpoint={provenance,theta,adam,rngState,frozen,difficulty,archive,history,iter,samples,usage:totals,ms}
      const bytes=gzipSync(serialize(checkpoint),{level:1})
      atomic(path,bytes)
      publish(checkpoint)
      console.log(iter,totals.jobs,totals.ticks,samples,'stateBytes',bytes.length)
    }
    if(last||pause)break
  }
},Number(process.env.S4_MAX_WORKERS||2))
