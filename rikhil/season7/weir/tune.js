import {race} from './screen.js'
import {rank,target,rivals} from './fit.js'
import {defaults} from './evade.js'
import {rng} from '../../sim/engine.js'
import {save} from '../../season6/common.js'
export function options(){
 const r=rng(1934050000)
 const pick=a=>a[Math.floor(r()*a.length)]
 const players={Keep:{evade:true,keep:true},Basic:{evade:true,...defaults}}
 for(let i=0;i<16;i++){
  players['E'+i]={evade:true,...defaults,margin:pick([2,8,16,22,30]),delay:pick([3,5,7,9]),
    avoid:pick([.7,1.5,3,8]),hold:pick([.25,.7,1,1.7]),slide:pick([0,.35,.9,1.4]),
    approach:pick([.1,.6,1,1.3]),gap:pick([195,295,370,450,540]),turn:pick([28,45,57,80]),
    horizon:pick([18,23,27,32]),blind:pick([20,70,160]),threshold:pick([.01,.25,.7,1.5])}
 }
 return players
}
export function summarize(groups){
 const rows=groups.flat()
 return rows.reduce((s,g)=>({jobs:s.jobs+g.games,ticks:s.ticks+g.ticks}),{jobs:0,ticks:0})
}
if(import.meta.main){
 const players=options()
 const modes=['short','jitter','burst','uneven']
 const pilot=rank(race(players,1934100000,3,modes,{...target,...rivals(1934200000,1)}))
 const top=pilot.filter(q=>q.name!=='Keep').slice(0,4).map(q=>q.name)
 const short=Object.fromEntries(['Keep',...top].map(id=>[id,players[id]]))
 const final=rank(race(short,1934300000,6,modes,{...target,...rivals(1934400000,4)}))
 const best=final.find(g=>g.name!=='Keep')
 save('season7/weir/evade.json',{pilot,final,model:players[best.name],usage:summarize([pilot,final])})
 console.log('winner',best,final.find(g=>g.name==='Keep'))
}
