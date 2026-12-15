import {read,count} from '../../season6/common.js'
import {types} from '../builds.js'
const [path='runs/s7/recovery7-check.json',candidate='Recovery']=process.argv.slice(2)
const data=read(path)
const base=data.jobs??data.rows.filter(g=>g.id==='Kestrel'&&g.mode==='script')
const pair=data.rows.filter(g=>g.id===candidate&&g.mode==='script')
if(!pair.length||pair.length!==base.length)throw Error('Expected paired starts')
const by=new Map()
const transitions=[]
for(let i=0;i<base.length;i++){
  const a=base[i],b=pair[i]
  for(const k of ['enemy','fast','seed','mode','side','delay','settle'])if(a[k]!==b[k])throw Error('Unmatched '+i+' '+k)
  if(!by.has(a.enemy))by.set(a.enemy,{base:[],pair:[],changed:0,better:0,worse:0})
  const row=by.get(a.enemy)
  row.base.push(a);row.pair.push(b)
  if(a.ticks!==b.ticks||a.result!==b.result)row.changed++
  if(a.result<b.result)row.better++
  if(a.result>b.result)row.worse++
  if(a.result!==b.result)transitions.push({enemy:types[a.enemy].name,fast:a.fast,seed:a.seed,was:a.result,now:b.result})
}
const line=games=>{const {w,l,d}=count(games);return [w,l,d].join('/')}
for(const [k,v] of by)console.log(types[k].name,line(v.base),'to',line(v.pair),
  'changed',v.changed,'better',v.better,'worse',v.worse)
console.log('Total',count(base),count(pair),'changes',transitions.length)
for(const g of transitions)console.log(g.enemy,g.fast?'fast':'default',g.seed,g.was,'to',g.now)
