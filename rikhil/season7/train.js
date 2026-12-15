// PPO with frozen opponents, current self-play and historical snapshots.
import {withPool} from '../season4/pool.js'
import {init,optimizer,update} from '../season4/net.js'
import {rng} from '../sim/engine.js'
import {read,save,count} from '../season6/common.js'
import {job,hp,opponents} from './league.js'
import {policyLayout} from './tactics.js'
import {advantages} from './returns.js'
import {existsSync} from 'node:fs'
const [name,config,variant]=process.argv.slice(2)
const input=read(config)
const spec=variant===undefined?input:{...input.common,...input.variants[variant]}
if(variant!==undefined){
  spec.actors=spec.actors.map(id=>input.bank[id]??id)
  spec.pilot=input.bank[spec.start]??spec.pilot
}
if(process.env.S7_SECONDS)spec.seconds=Number(process.env.S7_SECONDS)
if(process.env.S7_ITERATIONS)spec.iterations=Number(process.env.S7_ITERATIONS)
const {pilot,seed,iterations=200,games=112,hidden=32,stride=10,rate=.0027,entropy=.012,damage=.45,prior=1,limit=600}=spec
const modes=spec.modes??['standard','arena','standard','lag','open','physics','standard']
const actors=spec.actors.map(a=>typeof a==='string'?opponents[a]:a)
if(actors.some(x=>!x)||!pilot.build)throw Error('Invalid roster')
const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)]
const version=spec.version??pilot.brain?.version??1
const L=policyLayout(hidden,version),adam=optimizer(L)
const theta=pilot.brain?Float32Array.from(pilot.brain.weights):init(L,random)
if(!pilot.brain)theta[L.bp]=theta[L.bp+L.groups[0]]=prior
if(theta.length!==L.size)throw Error('Starting weights have wrong dimension')
const policy=(weights,explore)=>({...pilot,brain:{hidden,stride,weights,...(version===2?{version}:{}),...(explore===undefined?{}:{explore})}})
const snapshot=()=>policy(Array.from(theta,x=>Math.round(x*1e6)/1e6))
const history=[],archive=[],frozen=[]
let samples=0
const started=Date.now()
const difficulty=actors.map(()=>.5)
function challenge(){
  if(!spec.hard||random()>spec.hard)return Math.floor(random()*actors.length)
  let r=random()*difficulty.reduce((s,x)=>s+x,0)
  return difficulty.findIndex((v,i)=>(r-=v)<=0||i===actors.length-1)
}
await withPool(async(play,usage)=>{
  for(let iter=1;iter<=iterations;iter++){
    if(existsSync('runs/s7/STOP'))throw Error('Stop')
    const requests=[],scales=[],opponentIds=[]
    for(let i=0;i<games;i++){
      const self=random()<(spec.self??.26)
      const opponent=self?-1:challenge()
      opponentIds.push(opponent)
      const rival=self?(frozen.length&&random()<.5?pick(frozen):policy(theta)):actors[opponent]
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
    if(iter%10===0)frozen.push(policy(theta.slice()))
    const last=iter===iterations||Boolean(spec.seconds&&(Date.now()-started)/1000>spec.seconds)
    if(iter%Math.ceil(iterations/(spec.keep??5))===0||last)archive.push(snapshot())
    const stop=iter===Number(process.env.S7_STOP_AT)
    if(iter%10===0||iter===1||last||stop){
      const {w,l,d}=count(rows)
      console.log(iter,usage.jobs,usage.ticks,Math.round(usage.ms/1000),w,l,d,'entropy',train.entropy.toFixed(3),'kl',train.kl.toFixed(4),samples)
      save('runs/s7/'+name+'.json',{seed,usage,history:spec.compact?history.filter(x=>x.iter%10===0||x.iter===iter):history,archive,samples,iter,ms:Date.now()-started,model:archive.length&&last?undefined:snapshot()})
    }
    if(last||stop)break
  }
},Number(process.env.S4_MAX_WORKERS||5))
