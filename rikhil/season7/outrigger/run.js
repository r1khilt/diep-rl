import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {file,read,save} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {receiver} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {digest} from '../matched.js'
import {interval} from '../stats.js'
import {arms,createOutrigger} from './index.js'

const model=id=>read('models/'+id+'.json')
export const vortex=model('vortex')
const rivals={Vortex:vortex,Haven2:model('haven2'),Rapid5:model('rapid5'),Orrery:model('orrery'),
  School:read('season7/school/local.json'),Orbit:model('orbit')}
const main=['Vortex','Haven2','Rapid5','Orrery']
const full=['center','open','arena','physics','clean']
export const panels={
  regular:{seed:2146000000,n:3,enemies:main,modes:full},
  transfer:{seed:2146100000,n:1,enemies:['School','Orbit'],modes:['center','clean']},
  timing:{seed:2146200000,n:1,enemies:['Haven2','Rapid5'],modes:['sampled','burst']},
  repeat:{seed:2146300000,n:6,enemies:main,modes:full}
}
const path=id=>'season7/outrigger/'+id+'.json',limit=1500
const schedule=id=>{
  const p=panels[id],out=[]
  let seed=p.seed
  for(let i=0;i<p.n;i++)for(const condition of p.modes)for(const enemy of p.enemies){
    assert.ok(seed>=2146000000&&seed<2146400000)
    for(const seat of [0,1])out.push({seed,seat,condition,enemy})
    seed++
  }
  return out
}
const hash=id=>digest({arms,limit,entries:schedule(id),vortex,rivals:Object.fromEntries(panels[id].enemies.map(k=>[k,rivals[k]]))})
let make
// Same layouts and queues as season6/duel and transfer/stress. Only the
// controller factory changes. Neither policy receives true game state.
export function match({seed,seat,condition,enemy},arm){
  const {condition:mode,transport={}}=modes[condition]
  const {inputTicks=0,viewTicks=0,jitterTicks=0}=transport
  const opts={...options(seed,mode),inputTicks,viewTicks,jitterTicks}
  const layout={danny:'spread',open:'spread',arena:'arena'}[mode]??'center'
  const players=[vortex,rivals[enemy]]
  if(seat)players.reverse()
  const sim=(make??=duelWorker())(opts,layout,players.map(w=>w.build))
  const bot=createOutrigger(vortex,opts.side,arm)
  const peers=players.map((w,i)=>receiver(i===seat?bot:createAgent(w,opts.side),seed,i,transport))
  let frames=sim.observe(),state=sim.audit(),ticks=0
  while(ticks<limit&&state.every(p=>p.health>0)){
    frames=sim.step(peers.map((peer,i)=>peer.sample(frames[i],ticks)))
    state=sim.audit()
    ticks++
  }
  const hp=[state[seat].health,state[1-seat].health]
  const result=+(hp[0]>0)-+(hp[1]>0)
  return [result,ticks,...hp,...(bot.stats?Object.values(bot.stats):[])]
}

export function check(id,out){
  const entries=schedule(id)
  assert.equal(out.hash,hash(id))
  assert.ok(out.rows.length<=entries.length)
  return out.rows.map(({job,games},i)=>{
    assert.deepEqual(job,entries[i])
    assert.deepEqual(Object.keys(games),arms)
    for(const arm of arms){
      const a=games[arm],[result,ticks,x,y,...stats]=a
      assert.equal(a.length,arm==='Vortex'?4:9)
      assert.ok(a.every(Number.isFinite)&&ticks<=limit&&ticks>0&&Number.isInteger(ticks))
      assert.ok(stats.every(n=>Number.isInteger(n)&&n>=0))
      assert.equal(result,+(x>0)-+(y>0))
      if(x>0&&y>0)assert.equal(ticks,limit)
    }
    return {job,games}
  })
}

export function report(id,out=read(path(id))){
  const rows=check(id,out)
  assert.equal(rows.length,schedule(id).length)
  const by=arm=>rows.map(({job,games})=>({...job,result:games[arm][0]}))
  const base=by('Vortex'),summary={}
  for(const arm of arms){
    const g=by(arm),grid=Array.from({length:3},()=>[0,0,0]),stats=[0,0,0,0,0]
    let changed=0
    g.forEach(({result},i)=>{
      grid[1-base[i].result][1-result]++
      const games=rows[i].games
      if(games[arm].slice(0,4).some((x,j)=>games.Vortex[j]!==x))changed++
      games[arm].slice(4).forEach((x,j)=>stats[j]+=x)
    })
    const count=x=>g.filter(r=>r.result===x).length
    const delta=interval(g,base,4000,2146400111)
    summary[arm]={w:count(1),l:count(-1),d:count(0),score:(count(1)+count(0)/2)/g.length,
      delta,grid,changed,stats}
  }
  return summary
}

function run(id){
  assert.ok(Object.hasOwn(panels,id))
  const where=path(id),out=existsSync(file(where))?read(where):{hash:hash(id),rows:[]}
  check(id,out)
  const jobs=schedule(id),start=performance.now(),from=out.rows.length
  for(let i=from;i<jobs.length;i++){
    const job=jobs[i],games={}
    for(const arm of arms)games[arm]=match(job,arm)
    out.rows.push({job,games})
    save(where,out)
    if(i%10===9)console.log(id,out.rows.length*4,'games',Math.round((performance.now()-start)/1000),'seconds since resume')
  }
  console.log(id,JSON.stringify(report(id,out)))
}

export async function replay(){
  const {streams,measure}=await import('../polar/cost.js')
  const data=streams(main,2146400000,rivals,vortex,['center','open'])
  const none=structuredClone(vortex)
  none.pilot.ballast.pilot.prismarc.experts.Gyreregular.breakwater.couple=0
  let active=0
  const differences={None:[0,0],Recomputed:[0,0],Both:[0,0],RecomputedVsNone:[0,0],BothVsRecomputed:[0,0]}
  function compare(key,a,b){
    differences[key][0]+=+(a.dx!==b.dx||a.dy!==b.dy)
    differences[key][1]+=+(a.aimX!==b.aimX||a.aimY!==b.aimY)
  }
  for(const {side,frames} of data){
    const ref=createAgent(none,side),bots=arms.map(arm=>createOutrigger(vortex,side,arm))
    for(const f of frames){
      const [base,a,b,c]=bots.map(bot=>bot(f))
      assert.deepEqual(a,ref(f))
      compare('None',a,base)
      compare('Recomputed',b,base)
      compare('Both',c,base)
      compare('RecomputedVsNone',b,a)
      compare('BothVsRecomputed',c,b)
    }
    active+=bots[1].stats.active
  }
  assert.ok(active>0)
  const bench=Object.fromEntries(arms.map(id=>[id,id]))
  const result=measure(data,bench,5,(arm,side)=>createOutrigger(vortex,side,arm))
  save(path('cost'),{...result,verifiedActive:active,differences})
  console.log('identical None replay',active,'active',result.frames,'frames',result.results)
}

if(import.meta.main){
  const [cmd,...ids]=process.argv.slice(2)
  if(cmd==='cost')await replay()
  else if(cmd==='run')for(const id of ids)run(id)
  else if(cmd==='report')for(const id of ids)console.log(id,JSON.stringify(report(id)))
  else throw Error('Use cost, run <panel> or report <panel>')
}
