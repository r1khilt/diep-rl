import {read} from '../../season6/common.js'
import {pairs,summarize,hp} from '../league.js'
import {interval} from '../stats.js'
import {names} from './index.js'
export const rivals={Squall:read('models/squall.json'),Cover:read('season7/phase/cover.json'),
  Duelist:read('season7/duelist/local.json'),Kestrel:read('models/kestrel.json')}
export const {p:Wild}=read('season7/fanselect/start.json').results[0]
export const actor=(params={})=>({build:Wild.build,fanselect:{motion:Wild.wild,...params}})
export const fixed=Object.fromEntries(names.map((k,option)=>[k,actor({option})]))
export const allowed=(seed,n)=>{
  if(!Number.isInteger(seed)||seed<1210000000||!Number.isInteger(n)||n<1||seed+n>1220000000)
    throw Error('Invalid FanSelect seed range')
}
export async function playPanel(play,players,seed,n,limit,opponents,modes=['standard']){
  allowed(seed,n*modes.length)
  const results=[],full={}
  for(const [id,player] of Object.entries(players)){
    const jobs=modes.flatMap((condition,i)=>opponents.flatMap(enemy=>
      pairs(player,rivals[enemy],seed+n*i,n,condition,limit).map(g=>({...g,enemy}))))
    const rows=(await play(jobs)).map((r,i)=>({...r,enemy:jobs[i].enemy}))
    full[id]=rows
    const stats=summarize(rows)
    const margin=rows.reduce((s,r)=>s+r.hp[0]/hp(player)-r.hp[1]/hp(rivals[r.enemy]),0)/rows.length
    const score=stats.points+.17*margin
    const by=Object.fromEntries(opponents.map(k=>[k,summarize(rows.filter(r=>r.enemy===k))]))
    results.push({id,stats,margin,score,by,outcomes:rows.map(r=>r.result)})
    console.error(id,stats.w,stats.l,stats.d,Math.round(100*margin))
  }
  results.sort((a,b)=>b.score-a.score)
  return {summary:{seed,n,limit,modes,opponents,results},full}
}
export function compare(rows,base){
  const score=interval(rows),delta=interval(rows,base)
  const byOpponent={}
  for(const k of new Set(rows.map(g=>g.enemy)))byOpponent[k]=interval(rows.filter(r=>r.enemy===k),base.filter(r=>r.enemy===k))
  return {score,delta,byOpponent}
}
