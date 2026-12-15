// Rebuild every table from the compact outcomes. A start is a pair of
// seats and each opponent × layout combination is a separate stratum.
import assert from 'node:assert/strict'
import {read,save} from '../../../season6/common.js'
import {interval} from '../../stats.js'
import {schedule,summarize,finalists} from './search.js'

const path='season7/riptide/move/results.json'
function collect(){
  return Array.from({length:6},(_,block)=>{
    const src=id=>read('runs/s7/riptide-move-'+id+'.json')
    const {n,limit,variants,out}=src(block)
    if(!block&&!out.Adapt){
      const control=src('controls')
      assert.deepEqual([n,limit],[control.n,control.limit])
      Object.assign(variants,control.variants)
      Object.assign(out,control.out)
    }
    assert.deepEqual(Object.keys(out),Object.keys(variants))
    const results=Object.fromEntries(Object.entries(out).map(([k,g])=>[k,g.records]))
    return {block,n,limit,variants,results}
  })
}
export function inspect(record){
  const {block,n,limit,variants,results}=record,jobs=schedule(block,n,limit)
  assert.deepEqual(Object.keys(variants),Object.keys(results))
  return Object.fromEntries(Object.entries(results).map(([name,values])=>{
    assert.equal(values.length,jobs.length)
    const rows=jobs.map(({seed,seat,enemy,map},i)=>{
      const [result,ticks,...hp]=values[i]
      assert.ok([-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=limit&&hp.length===2&&hp.every(Number.isFinite))
      return {seed,seat,enemy,condition:enemy+'/'+map,result,hp}
    })
    return [name,rows]
  }))
}
export function review(records){
  assert.equal(records.length,6)
  const sizes=[[6,1100,10],[5,1250,6],[12,1500,4],[8,1500,5],[16,1500,2],[32,1500,2]]
  return records.map((record,block)=>{
    assert.equal(block,record.block)
    const table=inspect(record)
    assert.deepEqual([record.n,record.limit,Object.keys(table).length],sizes[block])
    if(block===3||block===4){
      const stats=Object.fromEntries(Object.entries(table).map(([k,rows])=>
        [k,{...summarize(rows),Jetty:summarize(rows.filter(r=>r.enemy==='Jetty'))}]))
      const top=finalists(record.variants,stats,block===3?2:1)
      if(block===4)top.Adapt=null
      assert.deepEqual(top,records[block+1].variants)
    }
    return table
  })
}
if(import.meta.main){
  const publish=process.argv[2]==='publish'
  const records=publish?collect():read(path)
  const tables=review(records)
  if(publish)save(path,records)
  if(process.argv[2]==='verify')assert.deepEqual(records,collect())
  let games=0
  for(const [block,table] of tables.entries()){
    for(const [name,rows] of Object.entries(table)){
      games+=rows.length
      const {w,l,d,score,margin}=summarize(rows)
      console.log(block,name,w,l,d,score.toFixed(4),margin.toFixed(2))
      if(block!==records.length-1)continue
      console.log('Total',interval(rows))
      for(const enemy of ['Jetty','Beacon']){
        const subset=rows.filter(r=>r.enemy===enemy)
        console.log(enemy,summarize(subset),interval(subset))
      }
      if(name!=='Adapt')console.log('Change from Adapt',interval(rows,table.Adapt))
    }
  }
  console.log('Games',games)
}
