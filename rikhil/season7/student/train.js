// A sequential randomized trial over frozen experts. Draw action lotteries
// independently from game seeds, and store only each chosen arm's propensity.
import {existsSync} from 'node:fs'
import {withPool} from '../../season4/pool.js'
import {save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {job,hp,summarize} from '../league.js'
import {setup} from './config.js'
import {actions} from './index.js'
const [name='student',begin='309200000',n='100',epochs='1',source='-',cap='900',seconds='1200']=process.argv.slice(2)
const seed=+begin,games=+n,rounds=+epochs,limit=+cap
if(!/^student[\w.-]*$/.test(name)||![seed,games,rounds,limit].every(Number.isInteger)||seed<3e8||
  seed+games*rounds>4e8||games<1||rounds<1||limit<100||!(+seconds>0))throw Error('Invalid student schedule')
const {bench,policy}=setup(source)
const enemies=Object.values(bench)
const random=rng(seed^0x16dfaf),pick=a=>a[Math.floor(random()*a.length)]
const modes=['standard','standard','standard','arena','physics','open','lag']
const started=Date.now(),path='runs/s7/'+name+'.json',history=[]
const memory=[]
let current=policy,cursor=seed
function trials(game,request){
  // Delay the credit window by a fraction of a volley so that the last
  // shots have time to arrive. All HP lookups here are evaluator-only.
  const decisions=game.decisions??[]
  const [self,other]=request.policies.map(hp)
  const balance=p=>p[0]/self-p[1]/other
  const out=[]
  for(let i=0;i<decisions.length;i++){
    const d=decisions[i],u=decisions[i+1],v=decisions[i+2]
    if(game.timeout&&game.ticks-d.t<policy.student.stride*.65)break
    const now=balance(d.hp),next=balance(u?.hp??game.hp),late=balance(v?.hp??game.hp)
    const terminal=!u?game.result:!v?game.result*.4:0
    const reward=next-now+.45*(late-next)+.4*terminal
    out.push({x:d.x,code:d.code,prob:d.prob,reward})
  }
  return out
}
await withPool(async(play,usage)=>{
  const checkpoint=(stage,progress)=>save(path,{seed,games,rounds,limit,source,names:Object.keys(bench),history,
    usage,stage,progress,records:memory.length,model:current,ms:Date.now()-started})
  for(let r=0;r<rounds;r++){
    let added=0
    const coverage=actions.map(()=>0),summaries=[]
    for(let i=0;i<games;i+=128){
      if(existsSync('runs/s7/STOP')||Date.now()-started>1000*+seconds)break
      const requests=Array.from({length:Math.min(128,games-i)},(_,j)=>{
        const lottery=Array.from({length:Math.ceil(limit/current.student.stride)+2},()=>random())
        const actor={build:current.build,student:{...current.student,lottery,epsilon:r===0?1:.55}}
        return job(actor,pick(enemies),cursor++,j%2,pick(modes),limit)
      })
      const rows=await play(requests)
      rows.forEach((g,j)=>{
        summaries.push({result:g.result,timeout:g.timeout,ticks:g.ticks})
        const group=trials(g,requests[j])
        for(const d of group)coverage[d.code]++
        if(group.length){memory.push(group);added++}
      })
      checkpoint('collect',summaries.length)
      console.log('trial',r+1,usage.jobs,usage.ticks,coverage)
    }
    if(!summaries.length)break
    if(added<2)throw Error('Insufficient observed fan matches')
    if(memory.length>15000)memory.splice(0,memory.length-15000)
    const {fit}=await import('./learn.js')
    const {model,statistics}=fit(memory,rng(seed+97*r))
    current={build:policy.build,student:{...policy.student,model}}
    history.push({coverage,added,statistics,exploration:summarize(summaries)})
    checkpoint('fit',r+1)
    console.log('fit',r+1,usage.jobs,statistics)
  }
},Number(process.env.S4_MAX_WORKERS||3))
