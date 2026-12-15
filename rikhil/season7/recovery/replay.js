// Rerun saved native starts exactly. This supports both development on
// earlier exceptions and paired testing against all rows of a fresh panel.
import {Worker,parentPort,isMainThread,workerData} from 'node:worker_threads'
import {once} from 'node:events'
import {read,save,count} from '../../season6/common.js'
import {compileAway,referee} from '../away.js'

if(!isMainThread){
  const play=referee(workerData.source)
  parentPort.on('message',({job,id})=>{
    const policy=workerData.roster[id]
    const g=play({...job,policy})
    parentPort.postMessage({...g,id})
  })
}else{
  const [name='recovery7-screen',mode='screen',...files]=process.argv.slice(2)
  if(!/^recovery7[\w-]*$/.test(name))throw Error('Invalid name')
  const Kestrel=read('models/kestrel.json'),roster={}
  const add=(name,recovery)=>roster[name]={...Kestrel,recovery}
  if(mode==='screen'){
    roster.Kestrel=Kestrel
    for(const [id,q] of Object.entries({
      Reset:{},Low:{gap:185,turn:32},High:{gap:590,turn:88},Short:{turn:20},Long:{turn:130},
      Wide:{health:.85,turn:84,aim:false},Early:{after:45,blind:340},Far:{start:2,after:320,blind:720},
      Later:{start:1,after:520,blind:760},Slope:{start:5,width:.5,height:.68,after:320,blind:820}
    }))add(id,q)
  }else if(mode==='late'){
    const base={wait:100000,after:1400,blind:1400}
    add('Crossing',base)
    add('Upper',{...base,after:1600,blind:1600,start:0})
    add('Lower',{...base,after:1600,blind:1600,start:1})
    add('Across',{...base,start:3,width:.58,height:.74})
  }else if(mode==='orbit'){
    const base={keepPlume:true,health:.81,wait:122}
    for(const [id,q] of Object.entries({
      Wait:{},Short:{turn:36},Wide:{turn:86,gap:540},Face:{turn:78,orbit:.85,gap:320},
      Near:{minRange:380,wait:80,health:.65},Thin:{wait:118,health:.43},Hold:{wait:150,health:.65,aim:false}
    }))add(id,{...base,...q})
  }else if(mode==='matched'||mode==='exceptions')add('Recovery',read('season7/recovery/local.json'))
  else throw Error('Unknown replay mode')
  const paths=files.length?files:['season7/recovery/exceptions.json','runs/s7/recovery7-base.json']
  function load(path){
    const data=read(path)
    if(!Array.isArray(data))return data.rows
    // Compact copy of the 96 historical Rocketeer observations from
    // kestrel-away. Other saved runs use the usual row objects.
    return data.map(([seed,fast,side,result,ticks])=>({seed,fast:!!fast,side,result,ticks,
      id:'Kestrel',enemy:55,delay:2,settle:false,mode:'script',timeout:false}))
  }
  const jobs=paths.flatMap(path=>load(path).filter(g=>g.id==='Kestrel'&&g.mode==='script'&&
    (mode==='late'?g.ticks>1400:mode==='orbit'?g.enemy===55&&g.ticks>80:mode==='matched'||g.result!==1)))
  if(!jobs.length)throw Error('Empty panel')
  const source=compileAway()
  const n=Math.max(1,Math.min(2,Number(process.env.S4_MAX_WORKERS)||2))
  const workers=Array.from({length:n},()=>new Worker(new URL(import.meta.url),{workerData:{source,roster}}))
  const rows=[],summary=[]
  try{
    for(const id of Object.keys(roster)){
      const out=[]
      let next=0
      await Promise.all(workers.map(async worker=>{
        while(next<jobs.length){
          const i=next++
          worker.postMessage({job:jobs[i],id})
          ;[out[i]]=await once(worker,'message')
        }
      }))
      const diff={better:0,worse:0,changed:0}
      for(const [i,g] of out.entries()){
        const ref=jobs[i]
        if(g.side!==ref.side||g.seed!==ref.seed)throw Error('Mismatched start')
        if(g.result!==ref.result||g.ticks!==ref.ticks)diff.changed++
        if(g.result>ref.result)diff.better++
        if(g.result<ref.result)diff.worse++
      }
      if(id==='Kestrel'&&diff.changed)throw Error('Historical replay diverged')
      const stats={id,...count(out),...diff}
      summary.push(stats)
      rows.push(...out)
      console.log(id,stats.w,stats.l,stats.d,diff,mode==='matched'||mode==='orbit'?'':out.map(g=>g.result===1?'W':g.result===-1?'L':'D').join(''))
      save('runs/s7/'+name+'.json',{paths,mode,roster,jobs,rows,summary})
    }
  }finally{await Promise.all(workers.map(w=>w.terminate()))}
}
