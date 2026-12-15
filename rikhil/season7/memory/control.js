// Match the simulator schedule, pilot, 11 corrections and reward to the
// PyTorch arms, retaining the original JS PPO network and minibatch updates.
import {existsSync} from 'node:fs'
import {init,optimizer,update} from '../../season4/net.js'
import {withPool} from '../../season4/pool.js'
import {count,file,read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {advantages} from '../returns.js'
import {FEATURES} from './observe.js'
import {controlLayout} from './legacy.js'
import {schedule} from './schedule.js'

const [name='echo-control',source='season7/recipes/memory.json']=process.argv.slice(2)
const spec=read(source),{draw,pilot}=schedule(spec)
const {hidden,stride,init:seed,updates,rate,entropy,epochs,damage,drawCharge}=spec
const L=controlLayout(hidden),random=rng(seed),theta=init(L,random),adam=optimizer(L)
theta[L.bp]=spec.prior
const history=[],archive=[],start=Date.now()
const memory={legacy:true,hidden,stride,weights:theta,...(spec.scheme?{scheme:spec.scheme}:{})}
let decisions=0
await withPool(async(play,usage)=>{
  for(let i=0;i<updates;i++){
    if(existsSync(file('runs/s7/STOP')))break
    const {jobs,scales}=draw(i,memory)
    const games=await play(jobs)
    const rows=games.map(g=>({...g,result:g.result||-drawCharge,decisions:g.decisions.map(d=>({...d,x:d.x.slice(0,FEATURES)}))}))
    const batch=advantages(rows,scales,{damage,gamma:spec.gamma??.991,lambda:spec.lambda??.95})
    const train=update(L,theta,adam,batch,{rate:rate*(1-.8*i/updates),epochs,minibatch:256,
      clip:.2,value:.38,entropy:entropy*(1-.8*i/updates),maxNorm:.65},random)
    decisions+=batch.act.length
    const iter=i+1,record=count(games)
    history.push({update:iter,record,...train})
    const keep=iter%Math.ceil(updates/4)===0||iter===updates
    if(iter%8===0||iter===1||keep){
      const model={...pilot,memory:{...memory,weights:Array.from(theta)}}
      if(keep)archive.push(model)
      save('runs/s7/'+name+'.json',{spec,variant:'control',device:'cpu',size:L.size,
        usage,history,iter,archive,model,decisions,ms:Date.now()-start})
      console.log(iter,usage.jobs,usage.ticks,record.w,record.l,record.d,train.entropy.toFixed(3))
    }
  }
})
