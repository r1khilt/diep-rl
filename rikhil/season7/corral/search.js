// An offline screen with progressively longer, fresh matched starts for
// survivors. W/L/D is primary, with a smaller bonus for damage and contacts.
import {pool,panel,compact,stats,log} from './pool.js'
import {controls,allowed} from './roster.js'
import {rng} from '../../sim/engine.js'
import {impact} from './impact.js'
import {choices} from './contact.js'
import {core} from './maple.js'
export function fitness(q){
  return (q.w-.4*q.l)/q.games+.21*Math.min(1,q.dealt/178)-.055*Math.min(1,q.taken/198)+.035*q.near/4
}
const range={radius:[170,610],delay:[1,7],flight:[11,17],horizon:[16,35],follow:[0,1.3],run:[-3,7],
  concentrate:[-1,5],extension:[-115,365],arc:[15,170],minimum:[1,5],width:[18,92],keep:[0,.65]}
export function mutate(q,draw,scale=.2){
  const r={...impact,...q}
  for(const [key,[min,max]] of Object.entries(range))if(draw()<.5){
    const x=r[key]+(max-min)*scale*(draw()+draw()+draw()-1.5)
    const v=Math.min(max,Math.max(min,x))
    r[key]=['delay','horizon','minimum'].includes(key)?Math.round(v):+v.toFixed(4)
  }
  return r
}
export const recipes={
  pilot:{n:2,size:10,stages:2,limit:750,hold:4},
  large:{n:7,size:64,stages:7,limit:1100,hold:10},
  smoke:{n:1,size:3,stages:1,limit:150,hold:2}
}
export async function search(play,seed,plan){
  const {n,size,stages,limit,hold}=plan
  const random=rng(seed),initial=[choices.Group,choices.Early,choices.Near,choices.Tail,choices.Impact]
  const rounds=[]
  let parents=initial
  for(let i=0;i<stages;i++){
    const jobs=panel(seed+1000*i,n,['third','lag'],['Northstar'],limit),rows=[]
    for(let j=0;j<size;j++){
      const q=j<parents.length?parents[j]:mutate(parents[Math.floor(random()*parents.length)],random,.36*.8**i)
      const games=await play(core({impact:q}),jobs)
      const metrics=stats(games)
      log([i,j].join('-'),metrics)
      rows.push({q,...metrics,value:fitness(metrics),records:compact(games)})
    }
    rows.sort((a,b)=>b.value-a.value)
    rounds.push(rows)
    parents=rows.slice(0,hold).map(r=>r.q)
  }
  const shortlist=[]
  const jobs=panel(seed+1000*stages,n*2,['third','lag'],['Northstar'],Math.min(1500,limit+250))
  for(const q of [null,...parents]){
    const records=await play(q?core({impact:q}):controls.Maple,jobs)
    const metrics=stats(records)
    log('shortlist',metrics)
    shortlist.push({q,...metrics,value:fitness(metrics),records:compact(records)})
  }
  shortlist.sort((a,b)=>b.value-a.value)
  return {seed,plan,rounds,shortlist,selected:shortlist.find(r=>r.q).q}
}
if(import.meta.main){
  const [recipe='pilot',start='1290100000',cap='3']=process.argv.slice(2)
  const plan=recipes[recipe]
  if(!plan||!Number.isInteger(+cap)||+cap<1||+cap>128)throw Error('Unknown recipe or invalid worker count')
  allowed(+start,plan.stages*1000+plan.n*4)
  await pool(async(play,usage)=>{
    const data=await search(play,+start,plan)
    console.log(JSON.stringify({...data,usage}))
  },+cap)
}
