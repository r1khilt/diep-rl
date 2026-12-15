// Same starts and seats across all fixed arms and the learned selector.
import {withPool} from '../../season4/pool.js'
import {read,save} from '../../season6/common.js'
import {opponents,pairs,summarize,brief} from '../league.js'
import {setup} from './config.js'
import {actions} from './index.js'
const [name='student-test',file='runs/s7/student.json',begin='309600000',n='2',conditions='standard,arena',source='-',cap='1500',subset='0,1,2,3']=process.argv.slice(2)
const {model,seed,games,rounds}=read(file)
const {bench}=setup(source)
const tags=conditions.split(','),start=+begin,starts=+n,limit=+cap
const end=start+tags.length*starts
if(!/^student[\w.-]*$/.test(name)||![start,starts,limit].every(Number.isInteger)||start<3e8||end>4e8||
  starts<1||limit<1||start<seed+games*rounds&&end>seed||!model.student.model)
  throw Error('Invalid or overlapping evaluation range')
const candidates={student:model}
for(const k of subset.split(',').map(Number)){
  if(!actions[k])throw Error('No such arm')
  candidates[actions[k]]={build:model.build,student:{...model.student,model:[{values:actions.map((_,j)=>Number(j===k))}]}}
}
if(source!=='-'){
  const others=read(source).general??{}
  for(const [key,w] of Object.entries(others))bench[key]=typeof w==='string'?opponents[w]:w
}
const jobs=tags.flatMap((mode,i)=>Object.entries(bench).map(([enemy,w])=>({enemy,w,mode,seed:start+starts*i})))
const records={},report=[]
await withPool(async(play,usage)=>{
  const path='runs/s7/'+name+'.json'
  for(const [id,policy] of Object.entries(candidates)){
    const rows=await play(jobs.flatMap(q=>pairs(policy,q.w,q.seed,starts,q.mode,limit)))
    records[id]=rows.map(brief)
    const summary=summarize(rows)
    const groups=jobs.map((q,i)=>({enemy:q.enemy,mode:q.mode,...summarize(rows.slice(2*i*starts,2*(i+1)*starts))}))
    report.push({id,summary,groups})
    console.log(id,summary.w,summary.l,summary.d,summary.points.toFixed(4),usage.jobs)
    save(path,{file,start,starts,tags,source,limit,usage,records,report})
  }
},Number(process.env.S4_MAX_WORKERS||3))
