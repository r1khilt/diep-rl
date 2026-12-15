// Candidate search with common starts and independent paired rechecks.
import {existsSync} from 'node:fs'
import {withPool} from '../../season4/pool.js'
import {save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {hp,pairs,summarize} from '../league.js'
import {make,first,roster,pilots,lanes,endgames,close} from './config.js'
import {defaults} from './index.js'
import {option} from './lanes.js'
import {finishDefaults} from './finish.js'

const [name='sight',begin='387000000',epochs='35',pop='16',count='6',cap='1100',budget='1500',style='standard']=process.argv.slice(2)
const seed=+begin,rounds=+epochs,size=+pop,n=+count,limit=+cap
if(!/^sight[\w.-]*$/.test(name)||![seed,rounds,size,n,limit].every(Number.isInteger)||
  seed<386000000||seed+rounds*3*n>400000000||size<4||n<1||rounds<1||limit<100||!(+budget>0))
  throw Error('Invalid Sight search schedule')
const range={
 inertia:[-1.2,3,.55],evade:[0,9,2],step:[0,17,4],lead:[.12,1.65,.24],drift:[-1.3,1.7,.49],
 spread:[.75,1.28,.072],block:[0,2.8,.53],pressure:[-.2,1.68,.33],pace:[4,9,1],
 guard:[30,125,22],range:[75,720,125],slide:[-1.1,1.1,.33]
}
const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)]
const normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random())
if(!['standard','lanes','finish'].includes(style))throw Error('Unknown search style')
const finish=style==='finish'
if(finish&&limit<1400)throw Error('Use full-length matches for endgame training')
const useLanes=style==='lanes'||finish
const late={
  start:[120,1200,150],late:[720,1450,120],minimum:[.08,.8,.16],urgent:[.12,.9,.18],
  hits:[0,8,1.5],cool:[0,160,34],duration:[30,350,60],window:[66,470,82]
}
const settings={
  weight:[0,8,1.35],safety:[1,18,2.5],prefer:[0,1.6,.38],drive:[.2,4,.62],side:[-2.5,2.5,.55],
  turn:[9,120,27],delay:[4,17,3],margin:[34,78,9],keep:[120,640,85],curve:[0,2,.95],edge:[0,2,.47]
}
if(useLanes){
  range.block=[-1.8,2,.48]
  for(const k of ['pressure','range','slide'])delete range[k]
}
let next=seed,elite=Object.values(finish?endgames:useLanes?pilots:first).filter(a=>a.sight)
const history=[],archive=[],enemies=Object.values(roster)
const modes=['standard','standard','arena','arena','physics','open','lag']
const started=Date.now()
function mutant(a,b,sigma){
  const p={...defaults,...a.sight.params}
  const keys=Object.keys(range)
  for(let j=0,n=2+Math.floor(8*random());j<n;j++){
    const key=pick(keys),[low,high,scale]=range[key]
    const mean=random()<.22?b.sight.params[key]??defaults[key]:p[key]
    const value=Math.max(low,Math.min(high,mean+normal()*sigma*scale))
    p[key]=key==='step'?Math.round(value):value
  }
  if(!useLanes)return make(p)
  const lane={...option,...a.sight.lane}
  for(let j=0,n=1+Math.floor(6*random());j<n;j++){
    const key=pick(Object.keys(settings)),[low,high,scale]=settings[key]
    const mean=random()<.22?b.sight.lane[key]??option[key]:lane[key]
    const value=Math.max(low,Math.min(high,mean+normal()*sigma*scale))
    lane[key]=key==='delay'||key==='curve'?Math.round(value):value
  }
  if(!finish)return lanes(p,lane)
  const params={...finishDefaults,...a.sight.finish}
  if(random()<.15)params.native=!params.native
  for(let j=0,n=1+Math.floor(5*random());j<n;j++){
    const key=pick(Object.keys(late)),[low,high,scale]=late[key]
    const mean=random()<.25?b.sight.finish[key]??finishDefaults[key]:params[key]
    const value=Math.max(low,Math.min(high,mean+normal()*sigma*scale))
    params[key]=high>1?Math.round(value):value
  }
  return close(params,lane,p)
}
function schedule(starts){
  const offset=Math.floor(random()*enemies.length)
  return Array.from({length:starts},(_,i)=>({
    enemy:archive.length&&random()<.1?pick(archive):enemies[(offset+i)%enemies.length],
    mode:pick(modes),seed:next++
  }))
}
await withPool(async(play,usage)=>{
  async function rank(group,tests){
    const rows=await play(group.flatMap(a=>tests.flatMap(q=>pairs(a,q.enemy,q.seed,1,q.mode,limit))))
    return group.map((policy,i)=>{
      const games=rows.slice(2*i*tests.length,2*(i+1)*tests.length)
      const fitness=games.reduce((s,g,k)=>{
        const health=g.hp[0]/hp(policy)-g.hp[1]/hp(tests[k>>1].enemy)
        return s+g.result*(1-.06*g.ticks/g.limit)+.34*health+(g.result===0?-.13:0)
      },0)/games.length
      return {policy,fitness,record:summarize(games)}
    }).sort((a,b)=>b.fitness-a.fitness)
  }
  for(let g=0;g<rounds;g++){
    if(existsSync('runs/s7/STOP')||Date.now()-started>1000*+budget)break
    const group=Array.from({length:size},(_,j)=>elite[j]??mutant(pick(elite),pick(elite),(.45+random())*(1-.65*g/rounds)))
    const stage=await rank(group,schedule(n))
    const finalists=stage.slice(0,Math.max(2,Math.ceil(size*.2))).map(r=>r.policy)
    const deep=await rank([...finalists,roster.Cross],schedule(n*2))
    const control=deep.find(r=>!r.policy.sight)
    const proposals=deep.filter(r=>r.policy.sight)
    elite=proposals.slice(0,Math.max(2,Math.ceil(size*.13))).map(r=>r.policy)
    if(g%4===0||g===rounds-1)archive.push(elite[0])
    history.push({win:proposals[0].record,fitness:proposals[0].fitness,cross:control.record})
    console.log(g+1,usage.jobs,usage.ticks,proposals[0].record.points,control.record.points)
    save('runs/s7/'+name+'.json',{seed,style,rounds,size,n,limit,next,usage,history,archive,elite,best:elite[0]})
  }
},Number(process.env.S4_MAX_WORKERS||2))
