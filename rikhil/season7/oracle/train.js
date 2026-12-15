// Train a deterministic residual option policy by matched action rollouts.
import {existsSync} from 'node:fs'
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {rng} from '../../sim/engine.js'
import {opponents,job,summarize} from '../league.js'
import {sample,compare,fit} from './learn.js'
import {transition,fitQ} from './q.js'

const [name,file]=process.argv.slice(2)
const spec=read(file)
const {seed,base,actors,modes,limit,hidden,stride,delay,rounds,starts,spacing,trials,validate,margins}=spec
const counts=[starts,validate,spacing,rounds,trials,spec.batch,spec.capacity,limit,spec.testLimit,stride,hidden,spec.members,spec.epochs]
if(!/^oracle[\w.-]*$/.test(name)||!Number.isInteger(seed)||seed<4e8||seed+(starts+validate)*rounds>5e8||
  counts.some(k=>!Number.isInteger(k)||k<1)||trials>8||!margins.length||!modes.length)throw Error('Invalid schedule')
if(spec.q&&(!spec.q.cutoffs?.length||!Number.isInteger(spec.q.sweeps)||spec.q.sweeps<2||!(spec.q.temperature>0)))throw Error('Invalid Q learner')
const random=rng(seed),pick=a=>a[Math.floor(a.length*random())]
const {build,...core}=base
const bench=Object.values(actors).map(a=>typeof a==='string'?opponents[a]:a)
if(!bench.length||bench.some(v=>!v)||base.build.tank!==12)throw Error('Invalid roster')
const path='runs/s7/'+name+'.json'
const archive=[],history=[],started=Date.now()
const original={build,oracle:{core,hidden,stride,delay}}
let model=original,replay=[],cursor=seed,comparison
const make=(p,extra)=>({build,oracle:{...p.oracle,...extra}})
const stats=rows=>rows.length?summarize(rows):null
await withPool(async(play,usage)=>{
  const checkpoint=(progress)=>save(path,{seed,history,usage,progress,archive,model,comparison,ms:Date.now()-started})
  for(let round=1;round<=rounds;round++){
    const before=usage.jobs
    const train=make(model,{collect:true})
    const records=[]
    let groups=0
    for(let start=0;start<starts;start+=spec.batch){
      if(existsSync('runs/s7/STOP'))throw Error('Stopped')
      const n=Math.min(spec.batch,starts-start)
      const requests=Array.from({length:n},(_,i)=>{
        const enemy=round>1&&random()<spec.self?pick(archive):pick(bench)
        return job(train,enemy,cursor++,i%2,pick(modes),limit)
      })
      const baselines=await play(requests)
      const pending=[],branches=[]
      for(const [i,row] of baselines.entries()){
        records.push({result:row.result,ticks:row.ticks,timeout:row.timeout})
        const request=requests[i]
        for(const group of sample(row,spacing,trials,random)){
          pending.push({group,row,request,at:branches.length})
          for(const code of group.choices){
            const actor=make(train,{branch:{index:group.i,code}})
            branches.push({...request,policies:[actor,request.policies[1]]})
          }
        }
      }
      const results=await play(branches)
      for(const {group,row,request,at} of pending){
        const others=results.slice(at,at+group.choices.length)
        const record=compare(group,row,others,request.policies,spec.reward)
        if(spec.q)record.transitions=[row,...others].map(g=>transition(g,group.i,request.policies,spec.q))
        replay.push(record)
        groups++
      }
      if(start===0||(start/spec.batch+1)%5===0){
        console.log('sampling',round,start+n,usage.jobs,usage.ticks,Math.round(usage.ms/1000),groups)
        checkpoint({round,stage:'sampling',done:start+n,groups})
      }
    }
    replay=replay.slice(-spec.capacity)
    if(!groups)throw Error('No matched rollouts')
    const training=usage.jobs-before
    const {ensemble,...fitStats}=fit(replay,spec,random)
    const candidates=[model,...margins.map(margin=>make(model,{margin,ensemble}))]
    const methods=['incumbent',...margins.map(m=>'paired-'+m)]
    if(spec.q){
      // Independent random stream keeps the original validation schedule.
      const q=fitQ(replay,spec,rng(seed+round))
      fitStats.qLoss=q.losses
      fitStats.imitationLoss=q.loss
      for(const [method,net,cutoffs] of [['td',q.critics,margins],['imitate',q.student,spec.q.cutoffs]]){
        for(const margin of cutoffs){
          candidates.push(make(model,{margin,ensemble:net}))
          methods.push(method+'-'+margin)
        }
      }
    }
    const tests=Array.from({length:validate},(_,i)=>[pick(bench),cursor++,pick(modes)])
    const scores=[]
    const paired=[]
    let reference
    if(spec.q){candidates.push(original);methods.push('base')}
    for(const candidate of candidates){
      if(existsSync('runs/s7/STOP'))throw Error('Stopped')
      const rows=await play(tests.flatMap(([other,seed,mode])=>[0,1].map(seat=>job(candidate,other,seed,seat,mode,spec.testLimit))))
      scores.push(stats(rows))
      reference??=rows
      // Cluster both seats from a start when estimating uncertainty.
      const diff=tests.map((_,i)=>(rows[2*i].result+rows[2*i+1].result-reference[2*i].result-reference[2*i+1].result)/4)
      const mean=diff.reduce((a,b)=>a+b,0)/validate
      const se=Math.sqrt(diff.reduce((s,x)=>s+(x-mean)**2,0)/validate/Math.max(1,validate-1))
      paired.push({mean,se})
    }
    // Validation selects the next roll-in policy. Final promotion is a
    // separate tournament on fresh starts, never this selection score.
    let best=0
    for(let j=1;j<scores.length;j++)if(scores[j].points>scores[best].points)best=j
    let proposal=1
    for(let j=2;j<scores.length;j++)if(methods[j]!=='base'&&scores[j].points>scores[proposal].points)proposal=j
    if(spec.q){
      comparison={base:original}
      for(const method of ['paired','td','imitate']){
        const ids=methods.map((s,i)=>s.startsWith(method+'-')?i:-1).filter(i=>i>=0)
        const selected=ids.reduce((a,b)=>scores[b].points>scores[a].points?b:a)
        comparison[method]=candidates[selected]
      }
    }
    model=candidates[best]
    archive.push(candidates[proposal])
    history.push({round,training,groups,replay:replay.length,baseline:stats(records),...fitStats,scores,methods,paired,best,proposal})
    console.log('selection',round,usage.jobs,usage.ticks,Math.round(usage.ms/1000),'points',scores.map(s=>s.points.toFixed(4)),'accepted',best)
    checkpoint({round,stage:'complete'})
    if(spec.seconds&&(Date.now()-started)/1000>spec.seconds)break
  }
})
