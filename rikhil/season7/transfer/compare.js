// Compare outcomes and durations from the same seeds. Looking outside
// the target group also catches unexpected changes without a new loss.
import {read,count} from '../../season6/common.js'
const files=process.argv.slice(2)
const panels=(files.length?files:['runs/s7/transfer7-wide.json']).map(read)
const rows=panels.flatMap(panel=>panel.rows.flatMap(g=>g.rows?
  g.rows.map(row=>({...row,id:g.id,enemy:g.enemy})):g))
const ids=new Set(rows.map(g=>g.id))
const comparisons=[['Dance','Foil'],['Rook','Relay'],['Foil','Scout'],['Relay','Quest'],['Rook','Quest']]
for(const [ref,test] of comparisons){
  if(!ids.has(ref)||!ids.has(test))continue
  const base=rows.filter(g=>g.id===ref)
  const pair=rows.filter(g=>g.id===test)
  if(!base.length||base.length!==pair.length)throw Error('Expected matched roster '+ref+' and '+test)
  const by=new Map()
  for(let i=0;i<base.length;i++){
    const a=base[i],b=pair[i]
    for(const key of ['enemy','seed','fast','seat','condition','side','delay','settle','mode'])
      if(a[key]!==b[key])throw Error('Unmatched game '+i+' at '+key)
    const key=[a.enemy,a.condition].filter(v=>v!==undefined).join('/')
    if(!by.has(key))by.set(key,{better:0,worse:0,changed:0,games:0})
    const r=by.get(key)
    r.games++
    if(a.ticks!==b.ticks||a.result!==b.result)r.changed++
    if(b.result>a.result)r.better++
    if(b.result<a.result)r.worse++
  }
  console.log(ref,'vs',test,base.length,'pairs',Object.fromEntries([...by].filter(([,v])=>v.changed)))
}
for(const id of ids)console.log(id,panels.find(p=>p.results?.[id])?.results[id].w??'',count(rows.filter(g=>g.id===id)))
