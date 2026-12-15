// Recipes embed all opponents, controls and starting policies. Package
// the JSON once to run on a dedicated CPU shard.
import {existsSync} from 'node:fs'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {withPool} from '../../season4/pool.js'
import {hp,pairs,summarize,brief} from '../league.js'
import {interval} from '../stats.js'
import {build} from '../builds.js'
import {defaults} from './index.js'
import {routeDefaults} from './route.js'
const [name='typhoon-local',file='runs/s7/'+name+'-in.json']=process.argv.slice(2)
const c=read(file)
const {seed,family,population,generations,keep,starts,recheck,control,enemies,seeds,limit,test}=c
if(!/^typhoon[\w.-]*$/.test(name)||![seed,population,generations,keep,starts,recheck,limit,test].every(k=>Number.isInteger(k)&&k>0)
  ||seed<891000000||seed>=896000000||seed%100000!==0||keep>population||
  generations*(starts+recheck)>50000||test>1000)throw Error('Invalid Typhoon shard')
const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)]
const normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.sin(2*Math.PI*random())
const ranges={
  aim:{mix:[0,3,.56],pace:[4,11,1],ahead:[-6,17,4],round:[2,15,3],lead:[-.7,1,.23],
    guard:[210,960,130],tangential:[-2.5,3,.85],far:[110,925,140],blind:[10,180,30],turn:[11,145,27],
    commit:[-1.2,4,.8],wall:[-1,2.5,.5],future:[-.3,1.2,.25],centerWeight:[.1,6,1],wait:[0,15,4],sector:[-.2,.2,.052]},
  route:{range:[230,970,130],avoid:[0,16,2.5],margin:[0,48,7],clear:[0,3,.45],side:[-1.1,3,.66],
    under:[.2,3.6,.68],pace:[4,10,1.25],match:[-.55,1.6,.3],bind:[.05,1,.22],curve:[8,22,3],keep:[-.5,2,.37]},
  wild:{vertical:[0,720,120],gap:[250,950,130],drive:[.1,4,.8],strafe:[-2,3,.85],
    margin:[6,45,7],turn:[10,100,14],coast:[10,140,25],lead:[-.5,1,.22],avoid:[1,13,2]}
}
function tune(obj,kind,sigma,n){
  for(let i=0;i<n;i++){
    const key=pick(Object.keys(ranges[kind])),[a,b,sd]=ranges[kind][key]
    let value=Math.max(a,Math.min(b,obj[key]+sigma*sd*normal()))
    if(['turn','wait','curve','round','blind','coast'].includes(key))value=Math.round(value)
    obj[key]=value
  }
}
function mutate(src,sigma){
  const w=structuredClone(src)
  const p=w.typhoon={...defaults,...w.typhoon}
  if(random()<.16)p.pattern=!p.pattern
  if(random()<.22)p.reverse=!p.reverse
  if(random()<.1)p.orbit=1-p.orbit
  tune(p,'aim',sigma,2+Math.floor(random()*7))
  if(random()<.15)p.route=p.route?null:{}
  if(p.route){
    p.mix=0
    p.route={...routeDefaults,...p.route}
    tune(p.route,'route',sigma,2+Math.floor(random()*6))
  }
  if(family!=='stable'&&family!=='citadel'){
    tune(w.wild,'wild',sigma,2)
    if(random()<.27){
      const stats=[...w.build.stats]
      const from=pick(stats.flatMap((s,i)=>s>0?[i]:[]))
      const to=pick(stats.flatMap((s,i)=>s<7&&i<7&&i!==from?[i]:[]))
      stats[from]--;stats[to]++
      w.build=build(54,stats)
    }
  }
  return w
}
const started=Date.now(),history=[],models=[]
let next=seed,elite=seeds
function schedule(n){
  const pivot=Math.floor(random()*c.rivals.length)
  return Array.from({length:n},(_,i)=>({
    seed:next++,enemy:c.rivals[(i+pivot)%c.rivals.length],
    mode:pick(['standard','standard','arena','open','physics'])
  }))
}
await withPool(async(play,usage)=>{
  async function rank(pool,matches,cap){
    const rows=await play(pool.flatMap(w=>matches.flatMap(q=>pairs(w,enemies[q.enemy],q.seed,1,q.mode,cap))))
    return pool.map((policy,i)=>{
      const games=rows.slice(i*2*matches.length,(i+1)*2*matches.length)
      const health=games.reduce((s,g,j)=>s+g.hp[0]/hp(policy)-g.hp[1]/hp(enemies[matches[j>>1].enemy]),0)/games.length
      const report=summarize(games)
      return {policy,report,fitness:report.points+.12*health-.04*report.d/report.games}
    }).sort((a,b)=>b.fitness-a.fitness)
  }
  const checkpoint=(phase,extra={})=>save('runs/s7/'+name+'.json',{seed,next,family,history,usage,models,best:elite[0],phase,...extra})
  for(let g=0;g<generations;g++){
    if(existsSync('runs/s7/STOP'))return
    if(g&&Date.now()-started>1000*c.seconds)break
    const pool=elite.slice(0,population)
    while(pool.length<population)pool.push(mutate(pick(random()<.16?seeds:elite),(.45+random())*(1-.57*g/generations)))
    const screen=await rank(pool,schedule(starts),limit)
    const finalists=screen.slice(0,keep).map(q=>q.policy)
    const deep=await rank([...finalists,control],schedule(recheck),c.scale==='smoke'?220:1500)
    const baseline=deep.find(q=>q.policy===control)
    const challengers=deep.filter(q=>q.policy!==control)
    elite=challengers.slice(0,Math.max(2,Math.ceil(keep/2))).map(q=>q.policy)
    models.push(elite[0])
    history.push({chosen:challengers[0].report,control:baseline.report})
    console.log(g+1,usage.jobs,usage.ticks,challengers[0].report.points,baseline.report.points)
    checkpoint('train')
  }
  if(existsSync('runs/s7/STOP'))return
  const tests=['Sweep','Citadel','Kestrel'].flatMap((enemy,i)=>Array.from({length:test},(_,k)=>({
    enemy,seed:seed+50000+i*test+k,mode:['standard','arena','open','lag','physics'][k%5]
  })))
  const results={}
  for(const [id,policy] of Object.entries({Gale:control,Trained:elite[0]})){
    const rows=await play(tests.flatMap(q=>pairs(policy,enemies[q.enemy],q.seed,1,q.mode,c.scale==='smoke'?240:1500)))
    const records=rows.map((r,i)=>({...brief(r),enemy:tests[i>>1].enemy}))
    const by=Object.fromEntries(['Sweep','Citadel','Kestrel'].map(k=>[k,summarize(records.filter(r=>r.enemy===k))]))
    results[id]={records,by,summary:summarize(rows)}
  }
  const diff=interval(results.Trained.records,results.Gale.records,4000,seed)
  console.log('holdout',usage.jobs,diff)
  checkpoint('complete',{results,diff,hold:seed+50000,holdEnd:seed+50000+3*test})
},Number(process.env.S4_MAX_WORKERS||2))
