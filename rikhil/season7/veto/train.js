import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {withPool} from '../../season4/pool.js'
import {job,brief,summarize} from '../league.js'
import {transitions} from '../duelist/diagnose.js'
import {fit} from './learn.js'
import {width} from './index.js'

const [name='veto-pilot',file='runs/s7/'+name+'-in.json']=process.argv.slice(2)
const c=read(file)
const {seed,pilot,ribbon,starts,batch,train,limit,modes,test,panel}=c
if(!/^veto[\w.-]+$/.test(name)||![seed,starts,batch,limit,test].every(k=>Number.isInteger(k)&&k>0)||
 seed<942500000||seed>=947000000||seed%100000||starts>=50000||test*Object.keys(panel).length*modes.length>=50000)
  throw Error('Invalid Veto schedule')
const rivals=Object.keys(train),random=rng(seed),rows=[]
const stop=()=>existsSync('runs/s7/STOP')
const actor=q=>({...pilot,veto:{...pilot.veto,...q,collect:true}})
let skipped=0,done=0
const heldModes=[...new Set(modes)]
const hold=seed+50000,holdEnd=hold+test*heldModes.length*Object.keys(panel).length
await withPool(async(play,usage)=>{
  const savePoint=(phase,extra={})=>save('runs/s7/'+name+'.json',{seed,done,skipped,usage,hold,holdEnd,rows,phase,...extra})
  while(done<starts){
    if(stop())return
    const end=Math.min(starts,done+batch),tasks=[],jobs=[]
    for(let i=done;i<end;i++){
      const mode=modes[i%modes.length],enemy=rivals[(Math.floor(i/modes.length)+i%modes.length)%rivals.length]
      for(let seat=0;seat<2;seat++){
        // Sample the index before playing. No later result or observed
        // duration determines whether the pair is eligible.
        const target=c.size==='smoke'?0:Math.floor(random()**2*5)
        const start=seed+i
        tasks.push({start,seat,mode,enemy,target})
        for(const constant of [false,true])jobs.push(job(actor({target,constant}),train[enemy],start,seat,mode,limit))
      }
    }
    const games=await play(jobs)
    for(const [i,q] of tasks.entries()){
      const [a,b]=games.slice(2*i,2*i+2)
      const d=a.decisions?.[0],e=b.decisions?.[0]
      if(!d){
        assert.ok(!e)
        assert.deepEqual(brief(a),brief(b))
        skipped++
        continue
      }
      assert.equal(a.decisions.length,1)
      assert.equal(b.decisions?.length,1)
      assert.equal(d.at,q.target)
      assert.equal(d.veto,false)
      assert.deepEqual(e,{...d,veto:true},'Different observed vectors, time or health before intervention')
      assert.equal(d.x.length,width)
      const {start,...meta}=q
      rows.push({...meta,seed:start,t:d.t,kind:d.kind,x:d.x,keep:a.result,veto:b.result})
    }
    done=end
    if(done===starts||done===batch||done%(batch*10)===0||usage.ms>=c.seconds*1000){
      console.log('training',done,rows.length,usage.jobs,usage.ticks,Math.round(usage.ms/1000)+'s')
      savePoint('training')
    }
    if(usage.ms>=c.seconds*1000)break
  }
  const best=fit(c,rows)
  const forced=actor({constant:true})
  const learned={...best,veto:{...best.veto,collect:true}}
  const plans=[]
  for(const condition of heldModes)for(const enemy of Object.keys(panel))for(let i=0;i<test;i++)
    plans.push({condition,enemy,seed:hold+plans.length})
  const records={},reports={}
  savePoint('fit',{best})
  for(const [id,p] of Object.entries({Ribbon:ribbon,Learned:learned,Forced:forced})){
    if(stop())return
    const jobs=plans.flatMap(q=>[0,1].map(seat=>job(p,panel[q.enemy],q.seed,seat,q.condition,c.size==='smoke'?425:1500)))
    const games=await play(jobs)
    const result=records[id]=games.map((g,i)=>({...brief(g),enemy:plans[i>>1].enemy,
      called:g.decisions?.length??0,active:g.decisions?.some(d=>d.veto)??false}))
    const byMode={}
    for(const mode of heldModes){
      const filter=rows=>rows.filter(g=>g.condition===mode)
      const sub=filter(result)
      byMode[mode]={...summarize(sub),active:sub.filter(g=>g.active).length,
        delta:transitions(sub,filter(records.Ribbon),seed)}
    }
    const r=reports[id]={...summarize(result),active:result.filter(g=>g.active).length,byMode,delta:transitions(result,records.Ribbon,seed)}
    if(id!=='Ribbon')for(const [i,g] of result.entries())if(!g.active){
      const base=records.Ribbon[i]
      assert.deepEqual([g.result,g.ticks,g.hp],[base.result,base.ticks,base.hp])
    }
    console.log(id,r.w,r.l,r.d,r.active,r.delta.points,usage.jobs)
    savePoint(id==='Forced'?'complete':'evaluation',{best,records,reports})
  }
},Number(process.env.S4_MAX_WORKERS||2))
