import {read,save} from '../../season6/common.js'
import {legal,preset,types,build} from '../builds.js'
import {make,fast} from '../league.js'

export const Rook={...read('season7/vtrace/cross.json'),crush:read('season7/crush/local.json').crush}
export const narrow={gap:0,orbit:1,wall:4,avoid:4}
export const broad={gap:0,orbit:2.2,wall:1,avoid:1,all:true}
export const Nettle={...Rook,nettle:{...broad,auto:narrow}}
export const Kestrel={...Nettle,phase:{jitterOnly:true},transfer:{...read('season7/transfer/local.json'),after:420}}
export const modes=['standard','arena','lag','open','physics']
const {pilot:push}=read('season7/exploiters/brace.json')
export function field(){
  const bench={}
  for(const id of legal){
    const presetStats=preset(id).stats
    const choices=[presetStats,fast,[0,7,7,7,7,3,2,0],[4,7,7,7,5,2,1,0],[0,7,7,7,4,4,4,0]]
    for(const [j,stats] of choices.entries()){
      if(j!==4&&j!==0&&stats.join()===presetStats.join())continue
      if(stats.some((v,i)=>types[id].stats[i].max<v))continue
      const pilot=j===4?{...push,gap:175}:{}
      bench[types[id].name.replaceAll(' ','')+'_'+j]={build:build(id,stats),pilot}
    }
  }
  return bench
}
export function challenge(){
  const traps=Object.fromEntries(Object.entries(field()).filter(([,p])=>[31,33,35,44].includes(p.build.tank)))
  traps.Snare=read('season7/exploiters/snare.json')
  traps.Brace=read('season7/exploiters/brace.json')
  return traps
}
export function raid(){
  const bench={Auto:make(44,fast),Wall:make(44,[0,7,7,7,7,3,2,0],push),Brace:read('season7/exploiters/brace.json')}
  const builds=[[7,7,7,7,5,0,0,0],[0,7,7,7,6,4,2,0],[3,5,7,7,7,2,2,0],[0,7,7,7,5,7,0,0],[0,7,7,7,0,5,7,0]]
  const variants=[{gap:0,drive:4,chase:1,orbit:0,avoid:.1,lead:.8},{gap:390,drive:2,chase:.5,orbit:1,avoid:3,lead:1.2}]
  for(const [i,stats] of builds.entries())for(const [j,p] of variants.entries())bench['Trap'+(i+1)+(j+1)]=make(44,stats,p)
  return bench
}
export function grids(){
  const players={Rook},pick={Rook},wide={Rook,Narrow:{...Rook,nettle:narrow}}
  let k=0
  for(const gap of [0,108,185,305,455,620])for(const orbit of [0,1,2.2])
    for(const strength of [.03,1,4]){
      const nettle={gap,orbit,wall:strength,avoid:strength},id='n'+k
      players[id]={...Rook,nettle}
      if([2,5,7,11,14,20].includes(k)){
        pick[id]=players[id]
        wide[id]={...Rook,nettle:{...nettle,all:true}}
      }
      k++
    }
  const {Auto,Wall,Brace}=raid()
  return {nettle1:{players,bench:{Auto,Wall,Brace}},nettle2:{players:pick,bench:raid()},nettle3:{players:wide,bench:challenge()}}
}
if(import.meta.main){
  const out=grids()
  out.thorns={players:{Rook,Nettle,Kestrel},bench:{...challenge(),...raid()}}
  out.field={players:{Kestrel},bench:field()}
  for(const [name,v] of Object.entries(out))save('runs/s7/'+name+'-in.json',{...v,modes,detail:true})
  save('runs/s7/kestrel-away-in.json',{roster:{Rook,Kestrel},per:48,seed:76000000,versus:128,bothSeats:true,delay:2})
  save('models/kestrel.json',Kestrel)
}
