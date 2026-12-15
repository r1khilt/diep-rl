import {save} from '../../../season6/common.js'
import {group,half,load,path,transfer} from './recipe.js'
import {schedule,run,spec} from './run.js'
import {digest} from '../../matched.js'
import {rng} from '../../../sim/engine.js'
import assert from 'node:assert/strict'
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
const groups=['Factory','Mirror','Hard']
function decode(packet){
 const slots=schedule(packet.config)
 return Object.fromEntries(Object.keys(packet.config.players).map((id,j)=>[id,slots.map((q,i)=>({
  ...q,family:group(q.enemy),value:(packet.rows[i][j][0]+1)/2
 }))]))
}
function panels(rows){
 return Object.fromEntries(groups.map(k=>[k,rows.filter(r=>r.family===k)]))
}
function average(rows){return mean(rows.map(q=>q.value))}
export function select(packet){
 const ranking=[]
 for(const [id,all] of Object.entries(decode(packet))){
  const scores=Object.values(panels(all)).map(rows=>{
   const stride=average(rows.filter(r=>half.includes(r.condition)))
   const other=average(rows.filter(r=>!half.includes(r.condition)))
   return .75*stride+.25*other
  })
  ranking.push({id,scores,score:mean(scores)})
 }
 ranking.sort((a,b)=>b.score-a.score)
 const winner=ranking.find(q=>!['Rapid5','Dual5','Armor'].includes(q.id)).id
 return {ranking,winner}
}
// The three families have different numbers of pilots. Resample each
// opponent and condition separately with both seats in the same block.
function interval(a,b,balanced=false){
 const cells=new Map()
 let mass=0
 const n=balanced?Object.fromEntries(Object.entries(panels(a)).map(([k,q])=>[k,q.length])):null
 for(let i=0;i<a.length;i+=2){
  const q=a[i],s=a[i+1],k=q.enemy+'/'+q.condition
  assert.ok(q.seed===s.seed&&q.seat===0&&s.seat===1&&q.seed===b[i].seed&&s.seed===b[i+1].seed)
  const w=balanced?1/(n[q.family]*3):1/a.length
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push((q.value+s.value-b[i].value-b[i+1].value)*w)
  mass+=2*w
 }
 assert.ok(Math.abs(mass-1)<1e-8)
 const random=rng(2143400000),draws=[],values=[...cells.values()]
 for(let j=0;j<4000;j++){
  let v=0
  for(const row of values)for(let k=0;k<row.length;k++)v+=row[Math.floor(random()*row.length)]
  draws.push(v)
 }
 draws.sort((x,y)=>x-y)
 return {mean:values.flat().reduce((s,v)=>s+v,0),lo:draws[100],hi:draws[3900],starts:a.length/2}
}
export function analyze(packet){
 const arms=decode(packet)
 const report={}
 for(const [key,all] of Object.entries(arms)){
  const out=report[key]={}
  const subsets={Overall:all,...panels(all)}
  for(const [k,rows] of Object.entries(subsets)){
   const part=out[k]={counts:[1,.5,0].map(v=>rows.filter(q=>q.value===v).length),
    mean:average(rows),seats:[0,1].map(i=>average(rows.filter(q=>q.seat===i))),delta:{}}
   if(k==='Overall')part.balanced=mean(groups.map(g=>average(subsets[g])))
   for(const [id,control] of Object.entries(arms))if(id!==key){
    const base=k==='Overall'?control:control.filter(q=>q.family===k)
    part.delta[id]=interval(rows,base,k==='Overall')
   }
  }
  out.modes=Object.fromEntries(packet.config.conditions.map(k=>[k,average(all.filter(q=>q.condition===k))]))
 }
 return report
}
// Keep the dashboard's equal-opponent contrast separate from the
// equal-family contrast used for screening in this study.
export function comparison(k){
 assert.ok(['main','shift'].includes(k))
 const selection=select(load('screen'))
 assert.deepEqual(selection,load('choice'))
 const source=transfer(selection.winner)[k],packet=load(k)
 const config=spec(source)
 assert.deepEqual(packet.config,config)
 assert.equal(digest(packet),load('audit').records[k])
 const slots=schedule(config),games={}
 assert.equal(slots.length,packet.rows.length)
 for(const [j,id] of Object.keys(config.players).entries()){
  games[id]=slots.map((q,i)=>{
   const [result,ticks,timeout,hp,opp]=packet.rows[i][j]
   assert.equal(result,Number(hp>0)-Number(opp>0))
   assert.equal(timeout,Number(hp>0&&opp>0))
   assert.ok(Number.isSafeInteger(ticks)&&ticks>0&&ticks<=config.limit)
   return {...q,result,ticks,timeout,tank:source.bench[q.enemy].build.tank}
  })
 }
 return {config,games}
}
if(import.meta.main){
 const choice=select(load('screen'))
 console.log(choice)
 save(path('choice'),choice)
 for(const [key,c] of Object.entries(transfer(choice.winner))){
  const data=run(key,c)
  const report=analyze(data)
  save(path(key+'-report'),report)
  for(const [k,q] of Object.entries(report))console.log(key,k,q.Overall.balanced,q.Factory.mean,q.Mirror.mean,q.Hard.mean)
 }
}
