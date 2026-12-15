// Match schedules are paired by starting position and balanced by seat.
import {read,save,count} from '../season6/common.js'
import {build,preset,types} from './builds.js'
export const make=(tank,stats,pilot={})=>({build:stats?build(tank,stats):preset(tank),pilot})
export const fast=[5,7,7,7,7,0,0,0], agile=[7,5,7,7,7,0,0,0]
export const opponents={
  Tempo:read('models/tempo.json'),Fusion:read('models/fusion.json'),Pivot:read('models/pivot.json'),
  Danny:{booster:'models/danny-fix3-2650'},
  Hybrid:make(25,fast),Annihilator:make(49,fast),Destroyer:make(10,agile),
  Spread:make(42,fast),Factory:make(52),Overlord:make(12),Fighter:make(24),
  Booster:make(23),Gunner:make(39),Penta:make(14,fast),
  Spike:make(51),Ranger:make(22,fast),Sprayer:make(29),Rocketeer:make(55),
  Triplet:make(2),Ram:make(23,[7,7,0,0,0,7,7,5],{gap:0,early:0,drive:3,chase:1.6,orbit:0,avoid:.12,retreat:0})
}
export const hp=w=>138+20*(w.booster?2:w.build?.stats[6]??0)
export const job=(a,b,seed,seat,condition='standard',limit=1500)=>({kind:'endgame',policies:[a,b],seed,seat,condition,limit})
export const pairs=(a,b,seed,n,condition,limit)=>Array.from({length:2*n},(_,i)=>job(a,b,seed+(i>>1),i%2,condition,limit))
export const summarize=rows=>{
  const v=count(rows)
  return {...v,points:(v.w+.5*v.d)/v.games,sec:v.ticks/v.games/25}
}
export function brief(row) {
  const {seed,seat,result,ticks,timeout,hp,hurt,condition}=row
  return {seed,seat,result,ticks,timeout,hp,hurt,condition}
}
export function label(w) {
  return w.build?types[w.build.tank].name+' '+w.build.stats.join('/'):w.booster?'Booster PPO':'Penta Shot'
}
export async function tournament(play,roster,seed,n,conditions=['standard'],limit=1500,report=()=>{}){
  const names=Object.keys(roster),rows=[]
  for(const condition of conditions)for(const [i,a] of names.entries()){
    const bs=names.slice(i+1)
    if(!bs.length)continue
    const all=await play(bs.flatMap(b=>pairs(roster[a],roster[b],seed,n,condition,limit)))
    bs.forEach((b,j)=>{
      const games=all.slice(2*j*n,2*(j+1)*n).map(brief)
      rows.push({a,b,condition,...summarize(games),rows:games})
    })
    report(rows)
  }
  return rows
}
export function ranking(rows) {
  const by={}
  for(const r of rows){
    for(const name of [r.a,r.b]){
      const x=by[name]??={name,w:0,l:0,d:0,games:0}
      x.w+=r.a===name?r.w:r.l
      x.l+=r.a===name?r.l:r.w
      x.d+=r.d
      x.games+=r.games
    }
  }
  return Object.values(by).map(x=>({...x,points:(x.w+x.d/2)/x.games})).sort((a,b)=>b.points-a.points)
}
