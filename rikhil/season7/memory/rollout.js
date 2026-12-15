// Persistent simulator workers. Each draw runs both seats from the same start.
// A single base64 line per update carries packed trajectories to the learner.
import {createInterface} from 'node:readline'
import {withPool} from '../../season4/pool.js'
import {read,count} from '../../season6/common.js'
import {schedule} from './schedule.js'
import {WIDTH} from './observe.js'
const spec=read(process.argv[2])
const {draw}=schedule(spec)
const shape=spec.damage??.45
const frame=WIDTH+4
const packed=net=>({...net,weights:Object.fromEntries(Object.entries(net.weights).map(([k,v])=>[k,Float32Array.from(v)]))})
const encoder=new Int32Array([1])
if(new Uint8Array(encoder.buffer)[0]!==1)throw Error('Little-endian platform required')
const lines=createInterface({input:process.stdin})
await withPool(async(play,usage)=>{
  for await(const line of lines){
    const {update,network}=JSON.parse(line)
    const {jobs,scales}=draw(update,packed(network))
    const rows=await play(jobs)
    const lengths=rows.map(g=>g.decisions?.length||0)
    if(lengths.includes(0))throw Error('No actor samples')
    const block=new Float32Array(lengths.reduce((a,b)=>a+b)*frame)
    let offset=0
    for(const [i,g] of rows.entries()){
      const [own,enemy]=scales[i],dec=g.decisions
      for(const [k,s] of dec.entries()){
        const after=dec[k+1]?.hp??g.hp
        const delta=(s.hp[1]-after[1])/enemy-(s.hp[0]-after[0])/own
        const reward=shape*delta+(k===dec.length-1?(g.result||-(spec.drawCharge??0)):0)
        block.set(s.x,offset)
        block.set([s.code,s.logp,s.value,reward],offset+WIDTH)
        offset+=frame
      }
    }
    const binary=Buffer.from(block.buffer).toString('base64')
    process.stdout.write(JSON.stringify({lengths,record:count(rows),usage,frame,binary})+'\n')
  }
})
