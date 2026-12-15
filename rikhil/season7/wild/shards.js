import {families,opening} from './field.js'
import {types,build} from '../builds.js'
import {defaults} from './index.js'
export const groups=Object.keys(families)
export const scales={
  smoke:{population:5,generations:1,starts:1,deep:1,keep:2,limit:130,check:200,seconds:90},
  pilot:{population:10,generations:4,starts:3,deep:4,keep:3,limit:820,check:1500,seconds:300},
  full:{population:32,generations:45,starts:10,deep:24,keep:6,limit:1100,check:1500,seconds:3000},
  large:{population:48,generations:90,starts:16,deep:36,keep:8,limit:1350,check:1500,seconds:3550}
}
export function config(shard,scale){
  if(!Number.isInteger(shard)||shard<0||shard>=196||!Object.hasOwn(scales,scale))throw Error('Unknown Wild shard or scale')
  const family=groups[shard%groups.length]
  const seed=811000000+shard*100000
  const ids=families[family],replica=Math.floor(shard/groups.length)
  const starters=Array.from({length:ids.length*3},(_,i)=>{
    const index=(i+replica)%ids.length
    return opening(ids[index],(Math.floor(i/ids.length)+replica)%3)
  })
  return {shard,scale,family,seed,replica,starters,...scales[scale]}
}
const ranges={
  gap:[0,940,130],drive:[.1,6,1],orbit:[-3,3,.7],turn:[8,155,20],chase:[-1,3,.63],
  center:[-1.5,2,.48],wall:[0,4,.7],avoid:[0,16,2.3],margin:[-6,48,8],horizon:[12,39,5],
  lead:[-.2,1.6,.27],extra:[-10,12,4],drift:[-150,150,42],arc:[-.2,.2,.05],
  strafe:[-3,3,.85],offset:[-2,3,.75],vertical:[0,820,125],coast:[5,220,46]
}
export function mutate(parent,family,random,amplitude=1){
  const choice=a=>a[Math.floor(random()*a.length)]
  const normal=()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(2*Math.PI*random())
  const {tank}=parent.build
  const stats=[...parent.build.stats]
  const w={...defaults,...parent.wild}
  const extra={}
  if(family==='payload'||tank===32)Object.assign(extra,{guard:[0,1100,210],reverse:[0,820,160]})
  if(family==='lattice')extra.shelter=[0,3,.65]
  if(tank===14||tank===5||tank===24)extra.stack=[-.2,1.5,.25]
  const limits={...ranges,...extra}
  const keys=Object.keys(limits)
  for(let k=0,n=2+Math.floor(random()*7);k<n;k++){
    const key=choice(keys),[lo,hi,sd]=limits[key]
    let value=Math.min(hi,Math.max(lo,w[key]+amplitude*sd*normal()))
    if(['vertical','guard','reverse'].includes(key)&&random()<.4)value=w[key]?0:hi*(.5+.5*random())
    if(['turn','guard','reverse','vertical','horizon','coast'].includes(key))value=Math.round(value)
    w[key]=value
  }
  if(random()<.16)w.spin=choice([-1,0,1])
  if(random()<.18){
    w.finish=choice([0,560,850,1150])
    w.commit=120+random()*410
  }
  if(random()<.43){
    for(let m=0,n=1+Math.floor(random()*4);m<n;m++){
      const from=choice(stats.flatMap((v,i)=>v>0?[i]:[]))
      const valid=stats.flatMap((v,i)=>i!==from&&v<types[tank].stats[i].max?[i]:[])
      if(!valid.length)break
      stats[from]--
      stats[choice(valid)]++
    }
  }
  return {build:build(tank,stats),wild:w}
}
export function schedule(seed,n,random,deep=false){
  const modes=deep?['standard','standard','arena','open','lag','physics']:['standard','standard','standard','arena','physics']
  const reserve=['Cross','Rook','Sparrow','Dance','Snare','Citadel','Snow','Oracle']
  const offset=Math.floor(random()*modes.length)
  return Array.from({length:n},(_,i)=>{
    const enemy=i%4===3?reserve[Math.floor(random()*reserve.length)]:'Kestrel'
    return {seed:seed+i,enemy,mode:i===0?'standard':modes[(i+offset)%modes.length]}
  })
}
