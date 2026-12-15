import {School,Champion,One,Two,schedule,save,load,General,League,Class,Reserve,regular,half,mixed} from './setup.js'
import {play} from './study.js'
import {read} from '../../season6/common.js'
export const aim={width:33,range:345,reach:405,start:104,min:2,mass:1.45,near:.45,learn:true}
export const aims=[{}, {mass:1,range:200,near:1.25},{mass:2,width:45,near:0},
 {start:52,range:450,reach:300,mass:1.2,near:1.3},{range:160,width:26,mass:1.1,reach:240,near:.8},
 {min:4,mass:1,near:.3,range:390}].map(o=>({aim:{...aim,...o}}))
const unique=list=>[...new Map(list.map(p=>[JSON.stringify(p),p])).values()]
export function nominees(history){
  return unique([...history.at(-1).elite,...history.map(q=>q.elite[0])]).map(motion=>({motion}))
}
const development={School,Champion}
const training=['center','open','clean','sampled','loss','burst']
export function decide(rows,arms,kind){
  let best=-Infinity,result
  for(const [i,p] of arms.entries()){
    if(!p?.[kind])continue
    const score=rows.reduce((sum,[,g])=>sum+g[i][0]*(1+.05*(1-g[i][1]/1500)),0)
    if(score>best){best=score;result=p[kind]}
  }
  return result
}
export function slate(screen){
  const {rows,arms}=screen
  const motion=decide(rows,arms,'motion'),aim=decide(rows,arms,'aim')
  return [null,{motion},{aim},{motion,aim},{motion:{...motion,adapt:false},aim},
    {motion,aim:{...aim,learn:false}}]
}
export function freeze(data){
  const candidates=data.arms.slice(1,4)
  const w=candidates.map((p,i)=>data.rows.reduce((sum,[,g])=>sum+g[i+1][0]*(1+.05*(1-g[i+1][1]/1500)),0))
  return candidates[w.indexOf(Math.max(...w))]
}
const chase={range:480,release:305,start:73,open:1.6,limit:.18,duration:38,recover:32,group:3,side:true,threshold:-.2}
export const sprintOptions=[
 {},{side:false,group:0,duration:46,limit:.45},{side:false,group:4,range:360,open:4},
 {keep:true,group:0,duration:82},{group:0,range:390,release:180,limit:.45,open:4,duration:77,recover:20},
 {side:false,group:0,limit:.5,range:330,release:190,duration:105,recover:12,open:6},
 {group:1,range:330,release:160,limit:.6,open:6,duration:120,recover:6,threshold:-1.8}
].map(v=>({sprint:{...chase,...v}}))
const body={start:90,range:290,max:950,min:1,wings:5,choose:0,blend:1,bound:7}
export const paths=[{}, {range:510},{max:470,range:160},{wings:2},{choose:1},{choose:-1},{bound:.32,blend:.69},{fixed:.75}].map(v=>({path:{...body,...v}}))
export function design(stage){
  if(stage==='path')return [1796570000,4,training,development,Two,[null,...paths]]
  if(stage==='sprint')return [1796560000,4,training,development,Two,[null,...sprintOptions]]
  if(stage==='qualify')return [1796540000,4,training,development,Two,
    [null,...nominees(load('history')),...aims]]
  if(stage==='cross')return [1796550000,6,training,development,Two,slate(load('qualify'))]
  const p=load('local'),pair=[null,p,paths[3]],all=[...regular,...half,...mixed]
  if(stage==='repeat')return [1796600000,8,all,development,Two,pair]
  if(stage==='transfer')return [1796650000,5,all,{General,League,Class,Reserve},Two,pair]
  if(stage==='lighter')return [1796700000,4,all,{School,Champion,League},One,pair]
  if(stage==='ablate'){
    const {motion,aim}=slate(load('qualify'))[3]
    const core=p.motion??motion,focus=p.aim??aim
    return [1796750000,5,['center','clean','near','burst','short','uneven'],development,Two,
      [null,{motion:core},{motion:{...core,adapt:false}},{aim:focus},{aim:{...focus,learn:false}},{motion:core,aim:focus},paths[3],{path:{...paths[3].path,fixed:.75}}]]
  }
  if(stage==='control'){
    const roster=read('season7/wild/first-wave.json').roster
    const ids=[1,2,5,10,14,20,25,29,39,40,42,44,49,54,55]
    const controls=Object.fromEntries(ids.filter(id=>roster[id]).map(id=>['Class'+id,roster[id]]))
    return [1796800000,1,['open','sampled','jitter','burst'],{...controls,Vortex:read('models/vortex.json')},Two,pair]
  }
  throw Error(stage)
}
if(import.meta.main)for(const stage of process.argv.slice(2)){
  if(stage==='freeze'){
    const p=freeze(load('cross'));save('local',p);console.log(p);continue
  }
  const [seed,n,modes,bench,pilot,arms]=design(stage),rows=[]
  for(const task of schedule(seed,n,modes,bench)){
    rows.push([task,arms.map(p=>play(task,bench[task.enemy],pilot,p))])
    if(rows.length%32===0)save(stage,{arms,rows})
  }
  save(stage,{arms,rows})
  console.log(stage,rows.length,arms.map((_,i)=>[1,0,-1].map(v=>rows.filter(([,g])=>g[i][0]===v).length)))
}
