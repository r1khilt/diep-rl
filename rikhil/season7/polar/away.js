// Local-only sibling-engine comparison. Compile in memory, store outcomes
// and a hash of the public starting coordinates, never engine code.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {pool} from '../formation/matches.js'
import {digest} from '../matched.js'
import {Aurora,Polar,portable} from './recipe.js'
import {compare} from './score.js'
export const config={seed:1340200000,n:32,limit:2250,players:{Aurora,Polar},bench:portable}
const conditions=['native','settled']
export function tasks(c){
  let seed=c.seed
  const out=[]
  for(const enemy of Object.keys(c.bench)){
    for(let j=0;j<c.n;j++,seed++)for(const condition of conditions)for(const seat of [0,1]){
      out.push({condition,seed,seat,enemy,limit:c.limit})
    }
  }
  return out
}
export function analyze(q,c=config){
  assert.equal(q.hash,digest(c))
  const games=tasks(c)
  const ids=Object.keys(c.players)
  assert.deepEqual(Object.keys(q.records),ids)
  assert.equal(q.usage.jobs,games.length*ids.length)
  const results={},by={}
  let ticks=0
  for(const id of ids){
    assert.equal(q.records[id].length,games.length)
    by[id]=games.map((g,i)=>{
      const [result,t,timeout,start]=q.records[id][i]
      assert.ok([-1,0,1].includes(result)&&t>0&&t<=g.limit&&t%2===0)
      assert.equal(timeout,Number(!result&&t>=g.limit))
      assert.equal(start,q.records[ids[0]][i-i%4][3])
      assert.match(start,/^[0-9a-f]{16}$/)
      ticks+=t
      return {...g,tank:c.bench[g.enemy].build.tank,result}
    })
  }
  assert.equal(ticks,q.usage.ticks)
  for(const mode of conditions){
    const rows=Object.fromEntries(Object.entries(by).map(([k,v])=>[k,v.filter(g=>g.condition===mode)]))
    results[mode]=compare(rows,ids[0],ids[1],c.seed)
  }
  for(const id in by)results[id]=q.records[id].filter((row,i)=>i%4<2&&row.some((v,j)=>v!==q.records[id][i+2][j])).length
  return results
}
export async function run(c,name){
  assert.match(name,/^[a-z0-9-]+$/)
  // A frozen extra arm may reuse a validated control on the same schedule.
  assert.ok([1,2].includes(Object.keys(c.players).length))
  const jobs=tasks(c),output={hash:digest(c),records:Object.fromEntries(Object.keys(c.players).map(k=>[k,[]]))}
  await pool(c.bench,conditions,async(play,usage)=>{
    const nameList=Object.keys(c.players)
    for(let i=0;i<jobs.length;i+=48){
      const batch=jobs.slice(i,i+48),res=await play(Object.values(c.players),batch)
      for(const [k,id] of nameList.entries())for(const [j,g] of res[k].entries()){
        const task=batch[j]
        for(const field of ['seed','seat','enemy','condition','limit'])assert.equal(g[field],task[field])
        output.records[id].push([g.result,g.ticks,+g.timeout,digest([g.side,g.starts]).slice(0,16)])
      }
      output.usage={...usage}
      console.log('paired',usage.jobs,usage.ticks,Math.round(usage.ms))
      save('runs/s7/'+name+'.json',output)
    }
  })
  return output
}
if(import.meta.main){
  const cmd=process.argv[2]??'full'
  assert.ok(['full','smoke','report'].includes(cmd))
  const smoke=cmd==='smoke',c=smoke?{...config,n:1,seed:1340290000,limit:200}:config
  const output=cmd==='report'?read('runs/s7/polar-away.json'):await run(c,smoke?'polar-away-smoke':'polar-away')
  const q=analyze(output,c)
  console.log('Paired changes',q.Aurora,q.Polar,'native',q.native.classes,'settled',q.settled.classes)
}
