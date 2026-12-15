import {save,read} from '../../season6/common.js'
import {summarize} from '../league.js'
import {compact} from '../ripple/report.js'
import {withGames,blocks,schedule} from './games.js'
import {variants,rivals} from './variants.js'
const [name='drift-screen',start='1230010000',count='3',players='Beacon,Drift',modes='short,jitter,burst',foes='Tidal,Direct',file]=process.argv.slice(2)
const n=+count,tasks=blocks(+start,n,modes.split(','),foes.split(','))
if(!/^drift-[\w-]+$/.test(name))throw Error('Invalid Drift run name')
const group={...variants}
if(file){
 const q=read(file)
 if(+start<q.holdEnd&&q.seed<tasks.at(-1).seed+n)throw Error('Overlapping schedules')
 group.Trained=q.best??q
}
await withGames(rivals,async(play,usage)=>{
 const records={},repeats={}
 for(const id of players.split(',')){
   if(!Object.hasOwn(group,id))throw Error('Unknown Drift variant')
   const [rows]=await play([group[id]],schedule(tasks,n))
   const {w,l,d}=summarize(rows)
   records[id]=rows
   if(id!=='Beacon'&&records.Beacon)repeats[id]=rows.filter((g,i)=>JSON.stringify(g)===JSON.stringify(records.Beacon[i])).length
   const parts=tasks.map((_,i)=>summarize(rows.slice(i*n*2,(i+1)*n*2)))
   console.log(id,w,l,d,parts.map(q=>q.w+'/'+q.l),Math.round(usage.ms/1000)+'s')
   save('runs/s7/'+name+'.json',{...compact({n,tasks,records,usage}),repeats})
 }
})
