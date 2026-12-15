import assert from 'node:assert/strict'
import {read,save} from '../../../season6/common.js'
import {pool} from '../../lee/panel.js'
import {interval} from '../../stats.js'
const Squall=read('models/squall.json')
const opponents={Wild:read('season7/flank/wild.json'),Flank:read('season7/flank/local.json')}
const candidates={
  Edge:{min:3,offset:775,vertical:140,aim:false},
  Border:{min:3,offset:960,vertical:90,aim:true},
  Focus:{min:3,offset:210,vertical:90,aim:false},
  Swing:{min:3,offset:140,vertical:50,weave:27,aim:false},
  Pin:{min:3,offset:70,vertical:75,lead:.45,boost:420},
  Route:{min:3,offset:620,vertical:170,weave:38,aim:false},
  Sail:{min:3,orbit:3.5,travel:3.5,turn:99,aim:false},
  Slip:{min:3,orbit:3.5,travel:3.5,turn:36,aim:false},
  Shift:{min:3,orbit:3.5,travel:3.5,turn:22,aim:false},
  Kite:{min:3,orbit:2,travel:2,turn:70,drive:-1,aim:false},
  Flee:{min:3,orbit:.45,travel:.45,turn:15,drive:-1,aim:false},
  Boost:{min:3,orbit:0,travel:0,boost:400,lead:.35},
  Ram:{min:3,orbit:0,travel:0,boost:185,lead:.35,gap:70},
  Thrust:{min:3,orbit:0,travel:0,boost:400,aim:false},
  Steer:{min:3,orbit:.5,travel:.8,turn:30,boost:400,lead:.35},
  SlideBoost:{min:3,orbit:.3,travel:1.5,turn:27,boost:540,lead:.35},
  Surge:{min:3,orbit:0,travel:0,lead:.35},
  Weave:{min:3,orbit:1.2,travel:1.2,turn:28,lead:.3},
  Close:{min:3,orbit:0,travel:0,aim:false},
  Curve:{min:3,orbit:1.4,travel:1.4,turn:26,aim:false},
  Slide:{min:3,orbit:1.4,travel:1.4,turn:47,aim:false},
  Chase:{},Direct:{aim:false},Rush:{lead:.1,stack:.9,extra:-1},Orbit:{orbit:1.4,turn:22,lead:.28},
  Hug:{orbit:0,lead:.35,stack:1,travel:0},Fence:{orbit:1.8,turn:26,gap:310,lead:.6},
  Sweep:{stack:.2,orbit:.9,turn:18},Stay:{move:false},Anchor:{move:false,stack:.2}
}
const [start='1902300000',count='3',names='Squall,Chase,Direct,Rush,Orbit,Hug,Fence,Sweep,Stay,Anchor',modes='combined',maps='arena']=process.argv.slice(2)
assert(Number.isInteger(+start)&&Number.isInteger(+count)&&names.split(',')[0]==='Squall')
assert(+start>=1902300000&&+count>=1&&+start + +count*modes.split(',').length*maps.split(',').length<=1902400000)
const jobs=[]
let k=+start
for(const mode of modes.split(','))for(const map of maps.split(','))for(let i=0;i<+count;i++,k++)
  for(const [enemy,rival] of Object.entries(opponents))for(const seat of [0,1])
    jobs.push({seed:k,enemy,rival,map,mode,seat,limit:1500})
const tally=q=>[1,-1,0].map(x=>q.filter(r=>r.result===x).length)
const runs={}
await pool(async(play,usage)=>{
  for(const id of names.split(',')){
    const stream=candidates[id]
    assert(id==='Squall'||Object.hasOwn(candidates,id))
    const {rows}=await play({rows:stream?{...Squall,jetty:{stream}}:Squall},jobs)
    const diff=interval(rows,runs.Squall?.rows??rows)
    runs[id]={stream,diff,rows}
    console.log(id,tally(rows),tally(rows.filter(x=>x.enemy==='Wild')),diff.mean.toFixed(3),usage.ms)
    save('runs/s7/jetty-stream-'+start+'.json',{usage,runs})
  }
})
