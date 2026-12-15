import {existsSync} from 'node:fs'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {withPool} from '../../season4/pool.js'
import {init,optimizer} from '../../season4/net.js'
import {job,summarize,hp} from '../league.js'
import {policyLayout,movements} from './index.js'
import {trajectory,update} from './learn.js'

const [name,file]=process.argv.slice(2)
const c=read(file)
const {seed,base,bench,train,modes,iterations,games,hidden,stride,saveEvery,validate}=c
const bound=seed+iterations*games+Math.ceil(iterations/saveEvery)*validate
if(!/^vtrace[\w.-]*$/.test(name)||seed<400000000||bound>459000000||
  ![seed,iterations,games,saveEvery,validate,c.replay,c.batch,stride,hidden].every(x=>Number.isInteger(x)&&x>0)||
  !train.length||!modes.length||train.some(k=>!bench[k]))throw Error('Invalid V-trace specification')
const random=rng(seed),pick=a=>a[Math.floor(a.length*random())]
const schedule=c.paired?rng(seed+1):random,draw=a=>a[Math.floor(a.length*schedule())]
const L=policyLayout(hidden),theta=init(L,random),adam=optimizer(L)
theta[L.bp]=1.1
theta[L.bp+6]=c.refine?0:-1.1
theta[L.bp+movements.length+(c.refine?0:1)]=c.refine?1.1:.7
const policy=(weights,explore)=>({build:base.build,vtrace:{core:base.striker,hidden,stride,weights,...(c.refine?{refine:true}:{}),
  ...(explore===undefined?{}:{explore,collect:true})}})
const snapshot=()=>policy(Array.from(theta,x=>Math.round(x*1e6)/1e6))
const replay=[],archive=[],history=[],checks=[],started=Date.now()
const reference=c.refine?{build:base.build,vtrace:{core:base.striker,stride,constant:21}}:base
let model=reference,cursor=seed,collected=0,samples=0
const path='runs/s7/'+name+'.json'
await withPool(async(play,usage)=>{
  const checkpoint=()=>save(path,{seed,usage,collected,samples,history,checks,archive,model,current:snapshot(),ms:Date.now()-started})
  for(let iter=1;iter<=iterations;iter++){
    if(existsSync('runs/s7/STOP'))throw Error('Stopped')
    const fraction=(iter-1)/iterations
    const limit=Math.round(c.warm+(c.limit-c.warm)*Math.min(1,2*fraction))
    const jobs=Array.from({length:games},(_,i)=>{
      const rival=archive.length&&schedule()<c.self?draw(archive):bench[draw(train)]
      return job(policy(theta,Math.floor(schedule()*4294967296)),rival,cursor++,i%2,draw(modes),limit)
    })
    const rows=await play(jobs)
    const fresh=rows.map((r,i)=>trajectory(r,jobs[i].policies,c)).filter(s=>s.length)
    collected+=fresh.reduce((a,s)=>a+s.length,0)
    const batch=fresh.slice()
    if(replay.length)for(let k=0;k<c.reuse*fresh.length;k++)batch.push(pick(pick(replay)))
    if(!batch.length)throw Error('No visible spread-shot decisions')
    if(fresh.length)replay.push(fresh)
    if(replay.length>c.replay)replay.shift()
    const loss=update(L,theta,adam,batch,{...c,rate:c.rate*(1-.76*fraction),entropy:c.entropy*(1-.78*fraction)},random)
    samples+=loss.samples
    history.push({iter,...summarize(rows),...loss})
    const last=iter===iterations||c.seconds&&(Date.now()-started)/1000>=c.seconds
    if(iter%saveEvery===0||last){
      const proposal=snapshot()
      const tests=Array.from({length:validate},()=>[bench[draw(train)],cursor++,draw(modes)])
      const scores=[]
      for(const candidate of [model,proposal]){
        const valid=await play(tests.flatMap(([r,seed,m])=>[0,1].map(s=>job(candidate,r,seed,s,m,c.testLimit))))
        const balance=valid.reduce((a,g,j)=>a+g.hp[0]/hp(candidate)-g.hp[1]/hp(tests[j>>1][0]),0)/valid.length
        const summary=summarize(valid)
        scores.push({...summary,balance,rank:summary.points+.03*balance})
      }
      const accepted=scores[1].rank>scores[0].rank
      if(accepted)model=proposal
      archive.push(proposal)
      checks.push({iter,scores,accepted})
      console.log('validation',iter,scores.map(s=>s.points.toFixed(3)),accepted)
    }
    if(iter===1||iter%5===0||iter%saveEvery===0||last){
      console.log(iter,usage.jobs,usage.ticks,Math.round(usage.ms/1000),collected,samples,loss.entropy.toFixed(2))
      checkpoint()
    }
    if(last)break
  }
})
