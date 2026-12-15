import {fit} from './learn.js'
import {read,save} from '../../season6/common.js'
import {job} from '../league.js'
import {withPool} from '../../season4/pool.js'
import {stream} from './resume.js'
import {arms,width} from './index.js'
import {isDeepStrictEqual} from 'node:util'
import {existsSync} from 'node:fs'
const [name,file,restart]=process.argv.slice(2),c=read(file)
const {seed,starts,limit,modes,codes,alternatives,batch,pilot,rivals,duelist}=c
if(!/^duelist[\w.-]+$/.test(name)||seed<870000000||seed+starts>879000000||
   ![seed,starts,limit,batch,alternatives].every(v=>Number.isInteger(v)&&v>0)||
   !codes.every(k=>Number.isInteger(k)&&k>=1&&k<arms.length)||
   codes.length!==new Set(codes).size||alternatives>codes.length)throw Error('Invalid schedule')
const state=stream(c,restart?read(restart):null)
const {draw,rows,previous,hash}=state
const enemies=Object.keys(rivals),path='runs/s7/'+name+'.json'
const actors=arms.map((_,constant)=>({...pilot,duelist:{...duelist,constant,collect:true}}))
if(restart&&path===restart)throw Error('Preserve the input checkpoint')
let skipped=state.skipped
await withPool(async(play,usage)=>{
  const earlier=previous?.usage
  if(earlier)Object.assign(usage,{jobs:earlier.jobs,ticks:earlier.ticks,ms:earlier.ms})
  for(let start=state.done;start<starts;start+=batch){
    if(existsSync('runs/s7/STOP'))throw Error('Stopped')
    const end=Math.min(start+batch,starts),pairs=[],jobs=[]
    for(let i=start;i<end;i++){
      const enemy=enemies[i%enemies.length],mode=modes[Math.floor(i/enemies.length)%modes.length]
      const picks=draw()
      for(const seat of [0,1]){
        pairs.push({offset:jobs.length,picks,seat,seed:seed+i,enemy,mode})
        for(const k of picks)jobs.push(job(actors[k],rivals[enemy],seed+i,seat,mode,limit))
      }
    }
    const games=await play(jobs)
    for(const {picks,offset,...q} of pairs){
      const sample=games.slice(offset,offset+picks.length),base=sample[0],d=base.decisions?.[0]
      if(!d){
        if(sample.some(g=>g.decisions?.length||g.result!==base.result||g.ticks!==base.ticks||
            !isDeepStrictEqual(g.hp,base.hp)))throw Error('Ungated branch diverged')
        skipped++
        continue
      }
      if(d.x.length!==width||!d.x.every(Number.isFinite))throw Error('Invalid observation')
      const outcomes={}
      for(const [i,g] of sample.entries()){
        const k=picks[i],branch=g.decisions?.[0]
        if(g.decisions?.length!==1||branch.t!==d.t||branch.code!==k||
           !isDeepStrictEqual(branch.x,d.x)||!isDeepStrictEqual(branch.hp,d.hp))throw Error('Unmatched decision')
        outcomes[k]=g.result
      }
      rows.push({...q,t:d.t,x:d.x,outcomes})
    }
    const last=end===starts||c.seconds&&usage.ms-(earlier?.ms??0)>1000*c.seconds
    console.log(end,usage.jobs,usage.ticks,Math.round(usage.ms/1000),rows.length)
    if(last||start===state.done||end%(batch*10)===0){
      const snapshot={seed,hash,usage,done:end,skipped,rows,previous}
      save(path,snapshot)
      if(last){
        save(path,{...snapshot,...fit(c,rows)})
      }
    }
    if(last)break
  }
},Number(process.env.S4_MAX_WORKERS||2))
