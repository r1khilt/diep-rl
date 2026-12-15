import {read,save} from '../../season6/common.js'
import {build} from '../builds.js'
import {sweep} from '../ballast/recipe.js'
import {game} from './game.js'
export const Kitehawk=read('season7/kitehawk/local.json')
const {Windrose,Plain0,Plain3,Plain6}=sweep
export const train={Windrose,Plain0,Plain3,Plain6}
export const modes=['center','physics','open','sampled','jitter','near','burst','arena','half','clean','uneven','loss']
export const model=(stats=Kitehawk.build.stats,params={})=>({build:build(52,stats),school:{pilot:Kitehawk.kitehawk,...params}})
const gear=[[7,7,7,7,5,0,0,0],[7,7,7,7,0,3,2,0],[5,7,7,7,2,3,2,0],[3,7,7,7,7,1,1,0],
[1,7,7,7,7,2,2,0],[0,7,7,7,6,4,2,0],[6,7,7,7,6,0,0,0]]
const aim=[[.9,0],[.55,0],[1.12,0],[1,.65],[.85,.4],[1,1]].map(([lead,follow])=>model(undefined,{aim:{lead,follow,extra:0,window:0,start:1,stale:12}}))
const orbit=[[1,1,0,0],[1,1,1,0],[1,1,2,.7],[1,0,1,.7],[-1,1,2,.7],[-1,0,1,.7],[1,1,1,2]].map(([spin,orbit,sweep,trust])=>model(undefined,{orbit:{spin,orbit,sweep,trust,radius:.82,escape:2,center:1.5,range:680,start:5}}))
export const stages={orbit:[1911200000,2,train,[Kitehawk,...orbit]],aim:[1911100000,2,train,[Kitehawk,...aim]],gear:[1911000000,2,train,[Kitehawk,...gear.map(s=>model(s))]]}
export function schedule(start,n,roster,conditions=modes){
  const tasks=[]
  for(let i=0;i<n*conditions.length;i++)for(const [j,enemy] of Object.keys(roster).entries()){
    const seed=start+8*i+j,mode=conditions[(i+5*j)%conditions.length]
    for(const seat of [0,1])tasks.push({seed,mode,seat,enemy})
  }
  return tasks
}
if(import.meta.main){
  const key=process.argv[2],[start,n,roster,arms]=stages[key]
  const tasks=schedule(start,n,roster),rows=[],sum=arms.map(()=>0)
  for(const task of tasks){
    const games=arms.map((player,j)=>{
      const g=game(player,roster[task.enemy],task)
      sum[j]+=(g[0]+1)/2
      return g
    })
    rows.push([task,games])
    if(rows.length%96===0||rows.length===tasks.length)console.log(rows.length,sum)
  }
  save('runs/s7/school-'+key+'.json',{arms,rows})
}
