// Population search over friendly cover, pressure, wall traps and
// damage-triggered retreats. All proposals keep Phase's jitter handling.
import {existsSync} from 'node:fs'
import {withPool} from '../../season4/pool.js'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {hp,pairs,summarize} from '../league.js'
import {roster,Cross} from '../sight/config.js'
import {entries} from './variants.js'
import {defaults} from './screen.js'

const [name='phase7-search',begin='946000000',epochs='6',population='8',starts='2',budget='360']=process.argv.slice(2)
const seed=+begin,size=+population,n=+starts,rounds=+epochs
if(!/^phase7[\w.-]*$/.test(name)||![seed,size,n,rounds].every(Number.isInteger)||size<4||n<1||rounds<1||
  seed<946000000||seed+rounds*3*n>948000000||!(+budget>0))throw Error('Invalid Phase search settings')
const Rook={...Cross,crush:read('season7/crush/local.json').crush}
const rivals=[Cross,roster.Sparrow,Rook,roster.Sparrow]
const first=['Rush','Blitz','Track','Filter','Corner','Reverse','Screen','Overrun'].map(id=>entries[id])
const bounds={
 gap:[110,650,70],drive:[.4,5,.85],orbit:[.1,3,.55],turn:[10,110,12],follow:[-.1,.4,.09],
 cut:[-1,2,.5],hold:[0,1.5,.32],wall:[-.7,2,.37],danger:[2,20,3],margin:[7,37,5],
 block:[0,1,.18],horizon:[12,36,4],bias:[-1.6,2,.6],burst:[0,4,.85],need:[1,8,1.4],
 life:[90,820,130],holdHealth:[.14,.86,.13]
}
const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)]
const normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random())
function mutate(pool,scale){
  const a=pick(pool).phase.screen,b=pick(pool).phase.screen,screen={...defaults,...a}
  const visits=2+Math.floor(random()*8)
  for(let j=0;j<visits;j++){
    const key=pick(Object.keys(bounds)),[min,max,sd]=bounds[key]
    const mean=random()<.2?b[key]??defaults[key]:screen[key]
    const value=Math.max(min,Math.min(max,mean+scale*normal()*sd))
    screen[key]=['horizon','need','life','turn'].includes(key)?Math.round(value):value
  }
  return {...Cross,phase:{jitterOnly:true,screen}}
}
const history=[],winners=[]
let next=seed,pool=first
const started=Date.now()
await withPool(async(play,usage)=>{
  async function rank(candidates,count){
    const offset=Math.floor(random()*rivals.length)
    const schedule=Array.from({length:count},(_,i)=>({
      seed:next++,mode:pick(['standard','standard','standard','arena']),
      rival:winners.length&&random()<.13?pick(winners):rivals[(i+offset)%rivals.length]
    }))
    const rows=await play(candidates.flatMap(policy=>schedule.flatMap(q=>pairs(policy,q.rival,q.seed,1,q.mode,1500))))
    return candidates.map((policy,i)=>{
      const games=rows.slice(i*count*2,(i+1)*count*2)
      const report=summarize(games)
      const health=games.reduce((s,g,k)=>s+g.hp[0]/hp(policy)-g.hp[1]/hp(schedule[k>>1].rival),0)/games.length
      const merit=report.points+.14*health-.095*report.d/report.games
      return {policy,report,merit}
    }).sort((a,b)=>b.merit-a.merit)
  }
  for(let g=0;g<rounds;g++){
    if(existsSync('runs/s7/STOP')||Date.now()-started>1000*+budget)break
    const group=pool.slice(0,size)
    while(group.length<size)group.push(mutate(random()<.2?first:pool,(1-.45*g/rounds)*(.55+random())))
    const screen=await rank(group,n)
    const check=await rank([...screen.slice(0,Math.max(2,Math.ceil(size*.22))).map(o=>o.policy),Cross],n*2)
    const contenders=check.filter(o=>o.policy.phase)
    const chosen=contenders[0]
    pool=contenders.slice(0,Math.max(2,Math.ceil(size*.12))).map(o=>o.policy)
    winners.push(chosen.policy)
    const control=check.find(o=>o.policy===Cross)
    history.push({win:chosen.report,control:control.report})
    console.log(g+1,usage.jobs,usage.ticks,chosen.report.points,control.report.points,chosen.report.d)
    save('runs/s7/'+name+'.json',{seed,next,n,size,rounds,usage,history,winners,best:chosen.policy})
  }
},Number(process.env.S4_MAX_WORKERS||2))
