import {Harbor,Helm,gear} from './panel.js'
import {quay} from './index.js'
import {search,mutate as baseMutate,grade as baseGrade} from './train.js'
import {save} from '../../season6/common.js'
import {summarize} from '../league.js'

const builds=['57777000','37776030','77775000','47777010','27777030','67774020','57775020','17777040']
const tactics=[[180,174],[115,260],[275,210],[70,95],[-65,36],[-55,208],[350,55],[208,178]]
export const crossfire=(depth,flank,params={})=>({crossfire:true,depth,flank,split:30,pulse:0,brake:7,
  timing:{delay:4,window:1},...params})
const stock=()=>[
  quay(gear[0],{aim:0}),quay(gear[0],{depth:111,flank:122,brake:8,timing:{delay:4,window:1}}),
  ...tactics.map(([d,f],i)=>quay(Array.from(builds[i],Number),crossfire(d,f))),
  ...tactics.map(([d,f],i)=>quay(gear[0],crossfire(d,f,{pulse:i%2?0:100,avoid:i%2?1:2})))
]
function mutate(draw,parents,temp){
  const candidate=baseMutate(draw,parents,temp),p=candidate.quay
  const fire=p.timing??={delay:4,window:1}
  if(draw()<.1)p.aim=p.aim===0?1:0
  if(draw()<.25){
    p.crossfire=true
    p.split=Math.max(0,Math.min(310,(p.split??30)+(draw()-.5)*145*temp))
    p.pulse=Math.max(0,Math.min(235,(p.pulse??0)+(draw()-.5)*210*temp))
  }
  if(draw()<.12)p.crossfire=false
  if(draw()<.12)fire.window=draw()<.75?1:2
  if(draw()<.12)p.fallback=!p.fallback
  if(draw()<.08)p.aim=1
  return candidate
}
function grade(rows){
  const stats=baseGrade(rows)
  const games=rows.filter(g=>g.enemy==='Harbor')
  const harbor=games.length?summarize(games).points:stats.points
  const fitness=.5*stats.points+.28*harbor+.22*Math.min(harbor,stats.helm)+.06*stats.margin
  return {...stats,harbor,fitness}
}
export const experiment={name:'quay-balanced',stock,mutate,grade,training:{Helm,Harbor},order:['Harbor','Helm','Harbor','Harbor']}
export async function run(args,write=save,seconds=3800){
  const [name,...sizes]=args
  if(!/^quay-balanced[\w-]*$/.test(name)||sizes.length!==5)throw Error('Expected quay-balancedNAME seed generations population screen depth')
  const path='runs/s7/'+name,deadline=performance.now()+Math.max(0,seconds-5)*1000
  const timer=setTimeout(()=>{
    console.error('Quay Balanced reached hard deadline. Retaining last complete checkpoint.')
    process.exit(0)
  },seconds*1000)
  try{
    return await search(sizes,{deadline,experiment,log:console.log,checkpoint:q=>{
      write(path+'.json',q)
      write(path+'-best.json',q.best)
    }})
  }finally{clearTimeout(timer)}
}
if(import.meta.main){
  if(process.argv[2]==='local')console.log(JSON.stringify(await search(process.argv.slice(3),{experiment})))
  else await run(process.argv.slice(2))
}
