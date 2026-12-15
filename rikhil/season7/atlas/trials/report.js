import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {config,dir,stages} from './plan.js'
import {schedule} from '../evaluate.js'
import {interval,score} from '../../stats.js'
import {read,save} from '../../../season6/common.js'

const fingerprint=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
function layout(stage){
  const [seed,n]=stages[stage],input=config()
  return {stage,seed,n,limit:schedule.limit,modes:input.modes,rivals:Object.keys(input.bench),
    ids:Object.keys(input.players),inputHash:fingerprint(input)}
}
// Each character stores one result, ordered by mode, opponent, start and seat.
function walk(meta,visit){
  let count=0
  for(const id of meta.ids)for(const [j,condition] of meta.modes.entries())
    for(const enemy of meta.rivals)for(let i=0;i<2*meta.n;i++){
      visit(id,{condition,enemy,seed:meta.seed+j*10000+(i>>1),seat:i%2},i)
      count++
    }
  return count
}
export function compress(stage,raw,input){
  assert.deepEqual(input,config())
  const meta=layout(stage),codes={}
  for(const k of ['seed','n','limit'])assert.equal(raw[k],meta[k])
  let index=0,cell
  const games=walk(meta,(id,{condition,enemy,seed,seat},i)=>{
    if(!i){
      cell=raw.rows[index++]
      assert.equal(cell.id,id)
      assert.equal(cell.enemy,enemy)
      assert.equal(cell.m,condition)
      assert.equal(cell.rows.length,2*meta.n)
    }
    const r=cell.rows[i]
    assert.deepEqual([r.condition,r.seed,r.seat],[condition,seed,seat])
    assert.ok([-1,0,1].includes(r.result))
    codes[id]=(codes[id]??'')+'LDW'[r.result+1]
  })
  assert.equal(index,raw.rows.length)
  assert.equal(games,raw.usage.jobs)
  return {meta,codes,usage:raw.usage}
}
export function analyze({meta,codes,usage}){
  assert.deepEqual(meta,layout(meta.stage))
  assert.deepEqual(Object.keys(codes),meta.ids)
  const rows={}
  const games=walk(meta,(id,g)=>{
    const list=rows[id]??=[]
    const symbol=codes[id][list.length]
    assert.ok(['L','D','W'].includes(symbol))
    list.push({...g,result:'LDW'.indexOf(symbol)-1})
  })
  assert.equal(games,usage.jobs)
  const summary={}
  for(const [id,list] of Object.entries(rows)){
    assert.equal(codes[id].length,list.length)
    const record=g=>[1,0,-1].map(v=>g.filter(r=>r.result===v).length)
    const delta=b=>meta.n===1?{mean:mean(list)-mean(b)}:interval(list,b)
    const mean=g=>g.reduce((a,r)=>a+score(r),0)/g.length
    summary[id]={wdl:record(list),points:mean(list),
      byEnemy:Object.fromEntries(meta.rivals.map(k=>[k,record(list.filter(r=>r.enemy===k))])),
      vsAtlas:delta(rows.atlas00)}
    if(rows[id+'-base'])summary[id].vsPilot=delta(rows[id+'-base'])
  }
  return summary
}
if(import.meta.main){
  const stage=process.argv[2],base='runs/s7/atlas-trial-'+stage
  const data=compress(stage,read(base+'.json'),read(base+'-in.json'))
  const summary=analyze(data)
  save(dir+stage+'.json',{...data,summary})
  console.table(Object.entries(summary).map(([id,r])=>({id,wdl:r.wdl.join('/'),points:r.points,
    gain:r.vsPilot?.mean,vsAtlas:r.vsAtlas.mean,Aurora:r.byEnemy.Aurora.join('/'),Facets:r.byEnemy.Facets.join('/')})))
}
