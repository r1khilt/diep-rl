import {race} from './screen.js'
import {rank,target,rivals} from './fit.js'
import {rng} from '../../sim/engine.js'
import {save} from '../../season6/common.js'
import {summarize} from './tune.js'
const r=rng(1934900000),pick=a=>a[Math.floor(r()*a.length)]
const arms={Keep:{tide:true,keep:true}}
for(let i=0;i<27;i++){
 arms['A'+i]={tide:true,move:i<9||i>=18,aim:i>=9,gap:pick([280,440,600]),
   vertical:pick([.55,1,1.65]),look:pick([0,9,20]),swing:pick([0,.6,1.2,2]),
   hold:pick([.2,.6,1,1.5]),turn:pick([22,45,66]),lead:pick([.2,.56,.9,1.15]),
   delay:pick([5,6,7,8,9]),stack:pick([.94,1,1.04]),wing:pick([0,-1,1]),center:pick([.8,1.4,2])}
}
const first=rank(race(arms,1934910000,20,['burst']))
const shortlist=first.filter(q=>q.name!=='Keep').slice(0,5).map(q=>q.name)
const players=Object.fromEntries(['Keep',...shortlist].map(k=>[k,arms[k]]))
const second=rank(race(players,1934920000,18,['burst'],{...target,...rivals(1934930000,3)}))
const model=arms[second.find(q=>q.name!=='Keep').name]
save('season7/weir/tidefit.json',{first,second,model,usage:summarize([first,second])})
console.log('candidate',model)
