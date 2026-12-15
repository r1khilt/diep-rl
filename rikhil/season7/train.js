// PPO with frozen opponents, current self-play and historical snapshots.
import {withPool} from '../season4/pool.js'
import {init,optimizer,update} from '../season4/net.js'
import {rng} from '../sim/engine.js'
import {read,save,count} from '../season6/common.js'
import {job,hp,opponents} from './league.js'
import {policyLayout} from './tactics.js'
import {advantages} from './returns.js'
import {existsSync} from 'node:fs'
const [name,config]=process.argv.slice(2)
const spec=read(config)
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
await withPool(async(play,usage)=>{
  for(let iter=1;iter<=iterations;iter++){
    if(existsSync('runs/s7/STOP'))throw Error('Stop')
    const requests=[],scales=[]
    for(let i=0;i<games;i++){
      const self=random()<(spec.self??.26)
      const rival=self?(frozen.length&&random()<.5?pick(frozen):policy(theta)):pick(actors)
      const seedRng=Math.floor(random()*4294967296)
      const actor=policy(theta,seedRng)
      requests.push(job(actor,rival,seed+(iter-1)*games+i,i%2,pick(modes),limit))
      scales.push([hp(actor),hp(rival)])
    }
    const rows=await play(requests)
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
    if(iter%Math.ceil(iterations/5)===0||last)archive.push(snapshot())
    if(iter%10===0||iter===1||last){
      const {w,l,d}=count(rows)
      console.log(iter,usage.jobs,usage.ticks,Math.round(usage.ms/1000),w,l,d,'entropy',train.entropy.toFixed(3),'kl',train.kl.toFixed(4),samples)
      save('runs/s7/'+name+'.json',{seed,usage,history,archive,samples,iter,ms:Date.now()-started,model:archive.length&&last?undefined:snapshot()})
    }
    if(last)break
  }
},Number(process.env.S4_MAX_WORKERS||5))
