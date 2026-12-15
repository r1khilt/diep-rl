// Each seed is one cluster across all seats, opponents and layouts.
export function paired(base,rows){
  let better=0,worse=0,delta=0
  const bySeed=new Map()
  if(base.length!==rows.length)throw Error('Different panel lengths')
  for(const [i,g] of rows.entries()){
    const b=base[i]
    for(const key of ['condition','enemy','seed','seat'])if(b[key]!==g[key])throw Error('Mismatched '+key)
    const change=(g.result-b.result)/2
    if(change>0)better++
    if(change<0)worse++
    delta+=change
    bySeed.set(g.seed,(bySeed.get(g.seed)??0)+change)
  }
  const n=bySeed.size,mean=delta/rows.length
  const se=n<2?null:Math.sqrt([...bySeed.values()].reduce((sum,d)=>sum+(d*n/rows.length-mean)**2,0)/(n*(n-1)))
  return {better,worse,pointsDelta:mean,seAcrossSeeds:se}
}
