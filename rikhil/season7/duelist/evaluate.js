import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job,summarize} from '../league.js'
import {interval} from '../stats.js'
import {arms,choose} from './index.js'

const [name,file,spec,first='879000000',repeats='2',cap='1500']=process.argv.slice(2)
const seed=Number(first),n=Number(repeats),limit=Number(cap),run=read(file),c=read(spec)
if(!/^duelist[\w.-]+$/.test(name)||seed<879000000||seed+n*c.modes.length>880000000||
   ![seed,n,limit].every(v=>Number.isInteger(v)&&v>0)||run.seed!==c.seed||seed<c.seed+c.starts||
   !run.model||!c.codes.includes(run.fixed))throw Error('Invalid checkpoint or seed range')
const {duelist,...pilot}=run.model
assert.deepEqual(pilot,c.pilot)
const rivals={...c.rivals,...c.hold},enemies=Object.keys(rivals)
assert.equal(enemies.length,Object.keys(c.rivals).length+Object.keys(c.hold).length)
const schedule=[]
for(let i=0;i<n;i++)for(const [m,mode] of c.modes.entries())for(const enemy of enemies)
  for(const seat of [0,1])schedule.push({enemy,mode,seat,start:seed+i*c.modes.length+m})
const records={},reports={},plans=[]
const actors={Kestrel:{...c.duelist,constant:0},fixed:{...c.duelist,constant:run.fixed},learned:duelist}
await withPool(async(play,usage)=>{
  for(const [id,params] of Object.entries(actors)){
    const model={...pilot,duelist:{...params,collect:true}}
    const rows=[],choices=Object.fromEntries(arms.map(a=>[a.name,0]))
    for(let i=0;i<schedule.length;i+=70){
      const q=schedule.slice(i,i+70)
      const games=await play(q.map(g=>job(model,rivals[g.enemy],g.start,g.seat,g.mode,limit)))
      for(const [j,g] of games.entries()){
        const {seed,seat,condition,result,ticks,timeout}=g,enemy=q[j].enemy
        const d=g.decisions?.[0]
        if(id==='Kestrel')plans.push(d&&{x:d.x,t:d.t,hp:d.hp})
        else assert.deepEqual(d&&{x:d.x,t:d.t,hp:d.hp},plans[i+j])
        if(d){
          assert.equal(d.code,params.constant??choose(duelist.model,d.x))
          choices[arms[d.code].name]++
        }
        rows.push({seed,seat,condition,enemy,result,ticks,timeout,code:d?.code??null})
      }
    }
    const score=filter=>{
      const group=rows.filter(filter),versus={}
      for(const [other,prior] of Object.entries(records))versus[other]=interval(group,prior.filter(filter),4000,seed)
      return {...summarize(group),versus}
    }
    reports[id]={...score(()=>true),choices,seen:score(r=>Object.hasOwn(c.rivals,r.enemy)),
      held:score(r=>Object.hasOwn(c.hold,r.enemy)),
      byEnemy:Object.fromEntries(enemies.map(key=>[key,score(r=>r.enemy===key)])),
      byMode:Object.fromEntries(c.modes.map(key=>[key,score(r=>r.condition===key)]))}
    records[id]=rows
    const {w,l,d,points,versus}=reports[id]
    console.log(id,w,l,d,points,versus.Kestrel??'',usage.jobs,usage.ticks)
    save('runs/s7/'+name+'.json',{seed,n,limit,file,spec,usage,records,reports,opponents:enemies,modes:c.modes,fixed:run.fixed})
  }
},Number(process.env.S4_MAX_WORKERS||2))
