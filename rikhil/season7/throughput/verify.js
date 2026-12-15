import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {duel} from '../../season6/duel.js'
import {fixture} from './fixture.js'
import {laboratory} from './lab.js'
import {save} from '../../season6/common.js'

function trace(run,task,expected){
  const signatures=[]
  const result=run(task,(tick,sim,state,f,actions)=>{
    // Include the delivered and raw camera order, timing, server state and
    // entity telemetry. Encoding distinguishes signed zero and null values.
    const ids=sim.server().clients.map(c=>c.camera.view.map(o=>[o.id,o.hash]))
    const bytes=JSON.stringify([state,f,actions,sim.telemetry(),ids],(_,x)=>
      x===undefined?'@undefined':Object.is(x,-0)?'@-0':typeof x==='number'&&!Number.isFinite(x)?'@'+x:x)
    const hash=createHash('sha256').update(bytes).digest('hex')
    if(expected)assert.equal(hash,expected[tick],'Trace diverged at '+task.seed+' tick '+tick)
    signatures.push(hash)
  })
  if(expected)assert.equal(signatures.length,expected.length)
  return {result,signatures}
}

export function verify(tasks,modes=['silent','indexed']){
  const stock=laboratory('stock')
  const candidates=modes.map(m=>[m,laboratory(m)])
  const reports=[]
  for(const job of tasks){
    const {result,signatures}=trace(stock,job)
    assert.deepEqual(result,duel(job))
    for(const [mode,run] of candidates){
      const trial=trace(run,job,signatures)
      assert.deepEqual(trial.result,result,mode+' diverged on '+job.seed)
    }
    const digest=createHash('sha256').update(signatures.join('')).digest('hex')
    reports.push({...result,digest})
  }
  return reports
}
if(import.meta.main){
  const args=process.argv.slice(2)
  const name=args[0]?.startsWith('throughput-')?args.shift():'throughput-verify'
  assert.match(name,/^throughput-[a-z0-9-]+$/)
  const n=Number(args[0]||20),limit=Number(args[1]||900)
  const seed=1041010000
  const rows=verify(fixture(seed,n,limit))
  const ticks=rows.reduce((n,q)=>n+q.ticks,0)
  console.log({n,limit,ticks})
  save('runs/s7/'+name+'.json',{seed,n,limit,ticks,rows})
}
