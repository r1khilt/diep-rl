import {paired} from './stress-paired.js'
import {isMainThread,workerData,Worker,parentPort} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {once} from 'node:events'
import {read,save} from '../../season6/common.js'
import {opponents,make,summarize} from '../league.js'
import {profile,stress} from './stress.js'

function configure(file){
  const spec=read(file)
  const {seed,count,limit,conditions,profiles}=spec
  if(!Number.isInteger(seed)||!Number.isInteger(count)||count<1||seed<950000000||seed+count>960000000||
     !Number.isInteger(limit)||limit<1||!Array.isArray(conditions)||!conditions.length||
     new Set(conditions).size!==conditions.length)throw Error('Invalid stress panel')
  if(!Object.keys(profiles).length)throw Error('Define at least one timing profile')
  for(const [name,p] of Object.entries(profiles))profiles[name]=profile(p)
  if(!spec.players){
    const Rook={...read('season7/vtrace/cross.json'),crush:read('season7/crush/local.json').crush}
    const transfer=read('season7/transfer/local.json')
    spec.players={Relay:{...Rook,transfer},Quest:{...Rook,transfer:{...transfer,after:420}}}
  }
  spec.bench??={Lake:read('models/lake.json'),Citadel:read('season7/citadel/local.json'),
    Rocketeer:opponents.Rocketeer,Battleship:make(48,[5,7,7,7,7,0,0,0])}
  if(!Object.keys(spec.players).length||!Object.keys(spec.bench).length)throw Error('Empty roster')
  return spec
}

function summarizeLink(rows,i){
  const sums={}
  for(const g of rows)for(const [key,value] of Object.entries(g.channels[i]))
    sums[key]=key.startsWith('max')?Math.max(sums[key]??0,value):(sums[key]??0)+value
  return {...sums,observedDrop:sums.fresh?sums.dropped/sums.fresh:null,
    meanViewAge:sums.used?sums.ageSum/sums.used:null}
}

if(!isMainThread){
  const {players,bench,profiles,limit}=workerData
  parentPort.on('message',job=>{
    const {id,enemy,mode}=job
    const g=stress({...job,limit,policies:[players[id],bench[enemy]],transport:profiles[mode]})
    parentPort.postMessage({...g,enemy,id,mode})
  })
}else{
  const [name='transfer7-stress',file='season7/transfer/stress-panel.json']=process.argv.slice(2)
  if(!/^transfer7[\w-]*$/.test(name))throw Error('Invalid run name')
  const spec=configure(file)
  const {conditions,profiles,seed,count,players,bench}=spec
  const ids=Object.keys(players),modes=Object.keys(profiles)
  const max=Number(process.env.S4_MAX_WORKERS||2)
  if(!Number.isInteger(max)||max<1)throw Error('Invalid worker count')
  const n=Math.min(max,Number(process.env.S4_WORKERS)||max,availableParallelism(),2*count*conditions.length*Object.keys(bench).length)
  if(!Number.isInteger(n)||n<1)throw Error('Invalid worker count')
  const workers=Array.from({length:n},()=>new Worker(new URL(import.meta.url),{workerData:spec}))
  const usage={workers:n,jobs:0,ticks:0,ms:0},rows=[],summary=[],start=performance.now()
  const firstMode=new Map()
  try{
    for(const mode of modes){
      let firstPlayer
      for(const id of ids){
        const jobs=[]
        for(const condition of conditions)for(const enemy of Object.keys(bench))
          for(let i=0;i<count;i++)for(const seat of [0,1])jobs.push({condition,enemy,id,mode,seed:seed+i,seat})
        const panel=[]
        let k=0
        await Promise.all(workers.map(async worker=>{
          while(k<jobs.length){
            const index=k++
            worker.postMessage(jobs[index])
            ;[panel[index]]=await once(worker,'message')
          }
        }))
        if(!firstMode.has(id))firstMode.set(id,panel)
        firstPlayer??=panel
        const totals=summarize(panel)
        const row={mode,id,...totals,vsFirstMode:paired(firstMode.get(id),panel),
          vsFirstPlayer:paired(firstPlayer,panel),channels:[0,1].map(i=>summarizeLink(panel,i))}
        summary.push(row)
        for(const g of panel)rows.push(g)
        usage.ticks+=totals.ticks
        usage.jobs+=panel.length
        usage.ms=performance.now()-start
        console.log(mode,id,row.w,row.l,row.d,row.points.toFixed(3),'paired',row.vsFirstMode.pointsDelta.toFixed(3),
          'used',row.channels[0].used,'of',row.ticks,'jobs',usage.jobs)
      }
      save('runs/s7/'+name+'.json',{spec,usage,summary,rows})
    }
  }finally{await Promise.all(workers.map(w=>w.terminate()))}
}
