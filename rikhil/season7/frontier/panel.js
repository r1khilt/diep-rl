// Offline only. Each compact vector is from pair.id's perspective, with
// consecutive entries for seat zero then seat one at a fixed opening.
import assert from 'node:assert/strict'

export const variants=['native','settled']
export const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
export const score=r=>(1+r)/2
const table=n=>Array.from({length:n},()=>Array(n))

export function unpack(source){
  const x=source.native??source
  const {ids,tanks,seed,starts,n,pairs}=x
  assert.ok(Number.isInteger(seed)&&Number.isInteger(n)&&n>1,'Need independent starts')
  assert.equal(starts.length,n)
  assert.equal(new Set(starts).size,n,'Repeated opening')
  assert.ok(starts.every(Number.isSafeInteger))
  const k=ids.length
  assert.ok(k>=3&&new Set(ids).size===k,'Need at least three different pilot names')
  assert.ok(ids.every(id=>typeof id==='string'&&id.length&&id!=='__proto__'&&Object.hasOwn(tanks,id)&&
    typeof tanks[id]==='string'&&tanks[id]),'Missing pilot class')
  assert.equal(pairs.length,k*(k-1)/2,'Incomplete round robin')
  if(x.games!==undefined)assert.equal(x.games,k*(k-1)*n*2)
  const data=variants.map(()=>table(k))
  for(const {id,enemy,records} of pairs){
    const i=ids.indexOf(id),j=ids.indexOf(enemy)
    assert.ok(i>=0&&j>=0&&i!==j&&!data[0][i][j],'Unexpected or repeated pair')
    assert.equal(records.length,variants.length)
    for(const [v,y] of records.entries()){
      assert.ok(Array.isArray(y)&&y.length===2*n&&y.every(r=>[-1,0,1].includes(r)),'Invalid paired record')
      data[v][i][j]=y
      data[v][j][i]=y.map((_,t)=>-y[t^1]||0)
    }
  }
  const all=ids.map((_,i)=>i),classes=ids.map(id=>tanks[id])
  if(x.score)for(const [v,label] of variants.entries())for(const i of all){
    const rows=all.filter(j=>i!==j).flatMap(j=>data[v][i][j])
    const q=x.score[ids[i]][label]
    const counts=[1,-1,0].map(s=>rows.filter(r=>r===s).length)
    assert.deepEqual(counts,[q.w,q.l,q.d],'Saved totals disagree with pair vectors')
    assert.equal(q.games,rows.length)
    assert.ok(Math.abs(mean(rows.map(score))-q.points)<1e-12,'Invalid house score')
  }
  return {ids,classes,seed,starts,n,data,all}
}

// Compare outcomes in the same seat against the same third party. A
// perfect alias also requires a seat-symmetric direct encounter.
function agreement(panel,i,j,field){
  let total=0,same=0,direct=true
  for(const matrix of panel.data){
    if(!matrix[i][j].every((r,t)=>r===matrix[j][i][t]))direct=false
    for(const k of field)if(k!==i&&k!==j){
      const a=matrix[i][k],b=matrix[j][k]
      for(let t=0;t<a.length;t++){total++;if(a[t]===b[t])same++}
    }
  }
  return {agreement:total?same/total:0,direct,same,total}
}

export function families(panel,cut=.9){
  assert.ok(cut>0&&cut<1)
  const {ids,classes,all}=panel
  const sorted=all.slice().sort((i,j)=>ids[i]<ids[j]?-1:1)
  function group(field,exact){
    const edges=table(ids.length)
    for(const [k,i] of field.entries())for(const j of field.slice(k+1)){
      const a=agreement(panel,i,j,field)
      edges[i][j]=edges[j][i]=a
    }
    const groups=field.map(i=>[i])
    while(true){
      let best=-1,pair
      for(let a=0;a<groups.length;a++)for(let b=a+1;b<groups.length;b++){
        if(classes[groups[a][0]]!==classes[groups[b][0]])continue
        let low=1
        for(const i of groups[a])for(const j of groups[b]){
          const e=edges[i][j]
          low=Math.min(low,exact&&!e.direct?0:e.agreement)
        }
        if(low>best&&low>=(exact?1:cut)){best=low;pair=[a,b]}
      }
      if(!pair)break
      const [a,b]=pair
      groups[a].push(...groups.splice(b,1)[0])
    }
    return {groups,edges}
  }
  const exact=group(sorted,true)
  const unique=exact.groups.map(a=>a[0])
  assert.ok(unique.length>=3,'Too few distinct opponents after alias removal')
  const near=group(unique,false)
  const describe=({groups,edges})=>groups.filter(g=>g.length>1).map(g=>({
    members:g.map(i=>ids[i]),minimum:Math.min(...g.flatMap((i,k)=>g.slice(k+1).map(j=>edges[i][j].agreement)))
  }))
  const bucket=ids.map((_,i)=>near.groups.findIndex(g=>g.includes(i)))
  const canonical=ids.map((_,i)=>exact.groups.find(g=>g.includes(i))[0])
  return {unique,canonical,bucket,aliases:describe(exact),clusters:describe(near),cut}
}

// A policy's share may be split first within its behavioral cluster, then
// among clusters of its class. Recompute after every common-opponent filter.
export function weights(panel,field,kind='league',bucket=null){
  assert.ok(['league','class','balanced'].includes(kind)&&field.length,'Invalid opponent weights')
  assert.equal(new Set(field).size,field.length)
  const classes=new Map(),members=new Map()
  for(const i of field){
    const c=panel.classes[i],b=bucket?bucket[i]:i
    if(!classes.has(c))classes.set(c,new Set())
    classes.get(c).add(b)
    members.set(b,(members.get(b)??0)+1)
  }
  return field.map(i=>{
    const c=panel.classes[i],b=bucket?bucket[i]:i
    const league=1/members.size,uniform=1/(classes.size*classes.get(c).size)
    return (kind==='league'?league:kind==='class'?uniform:(league+uniform)/2)/members.get(b)
  })
}
