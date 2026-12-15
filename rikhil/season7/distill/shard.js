// Compute the same paired teacher schedule regardless of how many workers
// are available. Preserve Float32 inputs exactly over compressed transfers.
import {panel} from '../chorus/arena.js'
import {schedule,teachers,train} from '../chorus/recipe.js'
import {names,stride,width,warm} from '../chorus/index.js'
import {createHash} from 'node:crypto'
import {save} from '../../season6/common.js'
import assert from 'node:assert/strict'
export const seed=932000000,limit=1500,starts=7200,steps=warm/stride+1
export const digest=createHash('sha256').update(JSON.stringify({seed,limit,starts,teachers,train,names,stride,width,warm})).digest('hex')
export const output=(name,spec)=>save('runs/s7/'+name+'.json',spec)
export function pack(row){
  const {x,...rest}=row
  if(x)assert.equal(x.length,steps*width)
  const data=x&&Buffer.alloc(4*x.length)
  if(x)for(const [i,v] of x.entries()){
    assert.ok(Number.isFinite(v)&&v===Math.fround(v))
    data.writeFloatLE(v,4*i)
  }
  return {...rest,x:data&&data.toString('base64')}
}
export function unpack(row){
  if(!row.x)return row
  const data=Buffer.from(row.x,'base64')
  assert.equal(data.length,steps*width*4)
  return {...row,x:Array.from({length:data.length/4},(_,i)=>data.readFloatLE(i*4))}
}
if(import.meta.main){
  const [name,a,b]=process.argv.slice(2)
  const offset=Number(a),count=Number(b)
  assert.ok(/^chorus-[a-z0-9-]+$/.test(name))
  assert.ok(Number.isSafeInteger(offset)&&offset>=0&&Number.isSafeInteger(count)&&count>0&&offset+count<=starts)
  process.env.CHORUS_WORKERS=process.env.S4_MAX_WORKERS||'5'
  const jobs=schedule(seed,starts).slice(offset*2,(offset+count)*2)
  const rows=[]
  let ticks=0
  const usage=await panel(jobs,{},limit,row=>{
    rows.push(pack(row))
    for(const g of Object.values(row.records))ticks+=g.ticks
    if(rows.length%100===0)console.log(rows.length,rows.length*names.length,ticks)
  })
  assert.equal(rows.length,2*count)
  assert.equal(ticks,usage.ticks)
  output(name,{digest,offset,count,usage,rows})
  console.log('complete',usage.jobs,usage.ticks)
}
