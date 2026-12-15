// Independent direct three-way evaluation. All outcomes are simulated even
// when two agents choose exactly the same option.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job,summarize} from '../league.js'
import {transitions} from './diagnose.js'
import {interval} from '../stats.js'
import {choose} from './index.js'

const [name='duelist-shadow',source='runs/s7/duelist-pilot-in.json',checkpoint='season7/duelist/local.json',
  first='879400000',rep='4',cap='1500']=process.argv.slice(2)
const c=read(source),saved=read(checkpoint),model=saved.model??saved
const seed=Number(first),n=Number(rep),limit=Number(cap)
if(!/^duelist[\w.-]+$/.test(name)||![n,limit,seed].every(v=>Number.isInteger(v)&&v>0)||
  seed<879000000||seed+n*c.modes.length>879900000||seed<c.seed+c.starts)throw Error('Invalid confirmation schedule')
const {duelist,...pilot}=model
assert.deepEqual(c.pilot,pilot)
const players={Kestrel:{...c.duelist,constant:0},Duelist:duelist,Shadow:{...duelist,shadow:true}}
const rivals={...c.rivals,...c.hold},opponents=Object.keys(rivals),modes=c.modes,plans=[],records={},reports={}
const schedule=[]
for(let i=0;i<n;i++)for(const [m,mode] of modes.entries())for(const enemy of opponents)
  for(const seat of [0,1])schedule.push({seed:seed+i*modes.length+m,enemy,seat,mode})
await withPool(async(play,usage)=>{
  for(const [id,params] of Object.entries(players)){
    const p={...pilot,duelist:{...params,collect:true}},rows=[]
    for(let i=0;i<schedule.length;i+=42){
      const batch=schedule.slice(i,i+42)
      const games=await play(batch.map(g=>job(p,rivals[g.enemy],g.seed,g.seat,g.mode,limit)))
      for(const [j,g] of games.entries()){
        const {seed,seat,condition,ticks,timeout,result}=g,k=i+j,enemy=batch[j].enemy
        const d=g.decisions?.[0],code=d?.code??null
        const prefix=d&&{x:d.x,t:d.t,hp:d.hp}
        if(id==='Kestrel')plans.push(prefix)
        else assert.deepEqual(prefix,plans[k])
        if(id==='Duelist'&&d)assert.equal(code,choose(duelist.model,d.x))
        if(id==='Shadow'){
          const ref=code?records.Duelist[k]:records.Kestrel[k]
          assert.deepEqual([code,ticks,result],[ref.code,ref.ticks,ref.result])
          if(d)assert.equal(d.proposed,records.Duelist[k].code)
        }
        rows.push({seed,seat,condition,enemy,ticks,timeout,result,code,...(d?.evidence?{evidence:d.evidence}:{})})
      }
    }
    const vs={}
    for(const [other,prior] of Object.entries(records))vs[other]=transitions(rows,prior,seed)
    const subset=cb=>{
      const q=rows.filter(cb)
      return {...summarize(q),active:q.filter(r=>r.code).length,
        ...(id==='Kestrel'?{}:{delta:interval(q,records.Kestrel.filter(cb),4000,seed)})}
    }
    const totals=subset(()=>true)
    reports[id]={...totals,vs,lossAverse:(totals.w-2*totals.l)/rows.length,
      seen:subset(r=>Object.hasOwn(c.rivals,r.enemy)),held:subset(r=>Object.hasOwn(c.hold,r.enemy)),
      byEnemy:Object.fromEntries(opponents.map(e=>[e,subset(r=>r.enemy===e)]))}
    records[id]=rows
    console.log(id,totals.w,totals.l,totals.d,totals.points,totals.delta??'',usage.jobs,usage.ticks)
    save('runs/s7/'+name+'.json',{seed,n,limit,opponents,modes,checkpoint,records,reports,usage})
  }
},Number(process.env.S4_MAX_WORKERS||2))
