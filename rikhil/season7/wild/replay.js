// A biased regression bank, deliberately selected on Kestrel losses.
// Include the opposite seat as a check, never as fresh evaluation data.
import {withPool} from '../../season4/pool.js'
import {read,save} from '../../season6/common.js'
import {pairs,brief,summarize} from '../league.js'
import {Kestrel,familyOf} from './field.js'
import {config} from './shards.js'

const [name='wild7-replay',prefix='wild7-fleet',ids='0,1,2,3,4,5,6',file='-']=process.argv.slice(2)
if(![name,prefix].every(q=>/^wild7[\w.-]*$/.test(q)))throw Error('Invalid replay name')
const samples=new Map()
for(const i of ids.split(',').map(Number)){
  const data=read('runs/s7/'+prefix+'-'+i+'.json')
  const {seed,family}=config(i,data.scale)
  if(data.seed!==seed||data.shard!==i||data.family!==family)throw Error('Shard mismatch')
  for(const q of data.bank){
    if(q.seed<seed||q.seed>=data.cursor||q.result!==1||q.enemy!=='Kestrel'||familyOf(q.policy.build.tank)!==family)
      throw Error('Invalid loss bank entry')
    const key=JSON.stringify([q.seed,q.condition,q.policy,q.limit])
    if(!samples.has(key))samples.set(key,{...q,seats:[]})
    samples.get(key).seats.push({seat:q.seat,ticks:q.ticks})
  }
}
const bank=[...samples.values()]
const versions={Kestrel}
if(file!=='-')versions.Revision=read(file)
const reports={}
const stats=rows=>rows.length?summarize(rows):{games:0,w:0,l:0,d:0,ticks:0,timeouts:0,points:null,sec:null}
await withPool(async(play,usage)=>{
  for(const [id,opponent] of Object.entries(versions)){
    const games=await play(bank.flatMap(q=>pairs(q.policy,opponent,q.seed,1,q.condition,q.limit)))
    const selected=[],different=[]
    for(const [i,q] of bank.entries())for(const {seat,ticks} of q.seats){
      const g=games[2*i+seat]
      if(g.seed!==q.seed||g.seat!==seat)throw Error('Replay position mismatch')
      if(g.result!==1||g.ticks!==ticks)different.push({i,seat,ticks,result:g.result,actual:g.ticks})
      selected.push(g)
    }
    reports[id]={selected:stats(selected),paired:stats(games),different,records:games.map(brief)}
    console.log(id,selected.length,'prior losses,',different.length,'changed,',games.length,'paired games')
  }
  save('runs/s7/'+name+'.json',{bank,reports,usage})
  if(reports.Kestrel.different.length)throw Error('At least one archived Kestrel loss changed on replay')
},Number(process.env.S4_MAX_WORKERS||2))
