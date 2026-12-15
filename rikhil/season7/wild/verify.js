// Independent jitter follow-up on the frozen Skimmer. No fitting here.
import {withPool} from '../../season4/pool.js'
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import {compare} from './matches.js'

const policy=read('season7/wild/gale.json')
const seed=835100000
const tests=['Kestrel','Cross','Sparrow'].flatMap((enemy,i)=>
  Array.from({length:i?8:24},(_,j)=>({mode:'lag',enemy,seed:seed+i*100+j})))
await withPool(async(play,usage)=>{
  const [{records}]=await compare(play,[policy],tests,1500,true)
  const by={}
  for(const enemy of new Set(tests.map(q=>q.enemy))){
    const rows=records.filter(g=>g.enemy===enemy)
    by[enemy]={...summarize(rows),ci:interval(rows,null,4000,seed)}
    console.log(enemy,by[enemy])
  }
  save('runs/s7/wild7-verify.json',{seed,usage,records,by})
},Number(process.env.S4_MAX_WORKERS||2))
