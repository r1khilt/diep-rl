import {race,arms} from './screen.js'
import {defaults} from './index.js'
import {mutate} from '../wild/shards.js'
import {roster} from '../equinox/recipe.js'
import {summarize} from '../league.js'
import {rng} from '../../sim/engine.js'
import {save} from '../../season6/common.js'
import assert from 'node:assert/strict'
export const rivals=(seed,n)=>Object.fromEntries(Array.from({length:n},(_,i)=>['G'+i,mutate(roster.GunnerTrapper,'lattice',rng(seed+i),.92)]))
const chase={...defaults,...arms.Follow,clock:true,aim:.58,delay:7,stack:1,self:1,center:1.15}
export function change(q,r,amp){
 const p={...chase,...q}
 const pick=a=>a[Math.floor(r()*a.length)]
 const mutateValue=(k,delta,min,max)=>{
   if(r()<.48)p[k]=Math.min(max,Math.max(min,p[k]+(2*r()-1)*amp*delta))
 }
 mutateValue('gap',140,35,640)
 mutateValue('lead',18,-5,49)
 mutateValue('hold',.6,0,2)
 mutateValue('slide',1,-2.8,2.8)
 mutateValue('turn',24,10,120)
 mutateValue('tail',140,10,480)
 mutateValue('stack',.1,.72,1.25)
 mutateValue('center',.9,.5,3)
 mutateValue('self',.65,0,2)
 mutateValue('delay',2,2,11)
 mutateValue('aim',.52,-.18,1.5)
 p.turn=Math.round(p.turn)
 if(r()<.22)p.radius=pick([0,0,250,375,520])
 if(r()<.23)p.still=!p.still
 if(r()<.24)p.aim=0
 if(r()<.22)p.hidden=0
 return p
}
export function rank(data){
 return Object.entries(data).map(([name,gs])=>{
   const score=gs.reduce((s,g)=>s+g.result+.12*(g.hp[0]-g.hp[1])/178+.08*g.result*(1-g.ticks/1500),0)/gs.length
   return {name,score,...summarize(gs)}
 }).sort((a,b)=>b.score-a.score)
}
export const target={GunnerTrapper:roster.GunnerTrapper}
export const domains={irregular:['short','burst','uneven','jitter'],regular:['clean','open','center'],sampled:['far','sampled','half']}
export function search(domain,seed,n=6,width=10){
 const modes=domains[domain]
 const r=rng(seed+95000)
 const history=[],archive=[]
 let elites=[chase,{...chase,aim:0},{...chase,still:true}, {...chase,slide:1.8,gap:480,hold:.6}]
 for(let i=0;i<n;i++){
   const players={Keep:arms.Keep}
   for(let j=0;j<width-1;j++)players['P'+j]=elites[j]??change(elites[Math.floor(r()*elites.length)],r,1.35-i/n)
   const rows=race(players,seed+1000*i,2,modes,{...target,...rivals(seed+81000+i,1)})
   const ranking=rank(rows)
   const best=ranking.filter(g=>g.name!=='Keep').slice(0,3)
   elites=best.map(g=>players[g.name])
   archive.push(elites[0])
   history.push({ranking,champion:elites[0]})
   console.log('leader',domain,i,best[0].points)
 }
 const list=Array.from(new Set(archive.concat(elites).map(p=>JSON.stringify(p))),y=>JSON.parse(y))
 const players={Keep:arms.Keep,...Object.fromEntries(list.map((p,i)=>['F'+i,p]))}
 const final=rank(race(players,seed+70000,5,modes,{...target,...rivals(seed+83000,3)}))
 const ref=final.find(x=>x.name==='Keep'),best=final[0]
 const winner=best.points>ref.points+.02?players[best.name]:arms.Keep
 console.log('winner',domain,best.points,ref.points,winner)
 return {history,list,final,winner}
}
if(import.meta.main){
 const n=Number(process.argv[2]||6),width=Number(process.argv[3]||10)
 assert.ok(Number.isInteger(n)&&n>=2&&n<=60&&Number.isInteger(width)&&width>=6&&width<=64)
 const studies={},p={adaptive:true,clock:true}
 for(const [i,k] of Object.keys(domains).entries()){
   studies[k]=search(k,1931000000+i*1000000,n,width)
   p[k]=studies[k].winner
   const rows=Object.values(studies).flatMap(s=>s.history.flatMap(q=>q.ranking).concat(s.final))
   const usage=rows.reduce((s,g)=>({jobs:s.jobs+g.games,ticks:s.ticks+g.ticks}),{jobs:0,ticks:0})
   save('season7/weir/search.json',{n,width,studies,usage})
   save('season7/weir/local.json',p)
 }
}
