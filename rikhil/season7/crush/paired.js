// Compare matched games and aggregate both seats and opponents within
// each seed. A draw is worth half a point. Reports matched changes only.
import {read} from '../../season6/common.js'
const [filename='runs/s7/crush-confirm.json',id='Crush']=process.argv.slice(2)
const data=read(filename)
const baseline=new Map(),key=(r,g)=>[r.m,r.enemy,g.seed,g.seat].join('/')
for(const row of data.rows)if(row.id==='Dance')for(const game of row.rows)
  baseline.set(key(row,game),game.result)
const rows=data.rows.filter(r=>r.id===id)
if(!rows.length)throw Error('Missing candidate')
for(const enemy of new Set(['All',...rows.map(r=>r.enemy)])){
  const clusters=new Map()
  const wld=[[0,0,0],[0,0,0]]
  let better=0,worse=0,same=0
  for(const r of rows)if(enemy==='All'||r.enemy===enemy)for(const g of r.rows){
    const dance=baseline.get(key(r,g))
    if(dance===undefined)throw Error('Missing pair')
    wld[0][dance>0?0:dance<0?1:2]++;wld[1][g.result>0?0:g.result<0?1:2]++
    if(g.result>dance)better++
    else if(g.result<dance)worse++
    else same++
    clusters.set(g.seed,(clusters.get(g.seed)??0)+(g.result-dance)/2)
  }
  const n=better+worse+same
  const values=[...clusters.values()]
  const delta=values.reduce((s,v)=>s+v,0)/n
  const positive=values.filter(v=>v>0).length,negative=values.filter(v=>v<0).length
  console.log(enemy,{games:n,Dance:wld[0],candidate:wld[1],better,worse,same,delta,seeds:clusters.size,positive,negative})
}
