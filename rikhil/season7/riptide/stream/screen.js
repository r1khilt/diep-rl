import assert from 'node:assert/strict'
import {read,save} from '../../../season6/common.js'
import {pool} from '../../lee/panel.js'
import {interval} from '../../stats.js'
const Squall=read('models/squall.json')
const load=name=>read('season7/'+name+'.json')
const opponents={Wild:load('flank/wild'),Flank:load('flank/local'),Direct:load('flank/direct'),
  Breakwater:load('breakwater/safe-still'),Current:load('current/local'),Flow:load('undertow/flow'),
  Veer:load('gauntlet/counters/veer'),Gale:load('wild/gale'),Orbit:read('models/orbit.json'),Snow:read('models/snow.json')}
const rush={move:1,gap:120,orbit:1.2,danger:4,margin:12}
const timing={catchup:1,fixed:7.8,motion:6}
const hunt={...rush,...timing},drive={...timing,seek:true}
const dash={...timing,margin:8,danger:8}
const candidates={
  Cover:{...drive,margin:19,danger:5},Dart:{...drive,spin:3},
  Shove:{...hunt,danger:7,margin:17},
  Safe:{...hunt,motion:7,margin:18},
  Gap:{...hunt,turn:30,orbit:2.6,gap:190},
  TuneDrive:{...drive,catchup:1.5,fixed:7.9,width:1.7},
  Finish:{...drive,center:1.65,width:1.65},
  Flow:timing,Scan:{...timing,motion:8},Hunt:hunt,
  Drive:drive,Swing:{...timing,seek:true,travel:2},Wall:{...timing,seek:true,travel:0},
  Razor:{...timing,width:1.1,blend:0},Mix:{...timing,width:2,blend:1},
  Pull:{...timing,lead:.15,extra:-3,self:.6},Drag:{...timing,lead:.6,self:.7,extra:-.5},
  Wide:{...timing,margin:25,danger:8},Dash:dash,
  Sync:{...timing,motion:7,spin:2},
  Long:{},Sprint:rush,Delay7:{fixed:7},Delay9:{fixed:9},Delay10:{fixed:10},
  Early:{fixed:7.5},Late:{fixed:8.5},Near:{...rush,fixed:7.5},Chase:{...rush,fixed:8.5},
  Step:{...rush,motion:6},Quick:{...rush,motion:5,fixed:7.5},Slip:{...rush,motion:7,fixed:7.75},
  Lock:{...rush,danger:10,margin:8},Evade:{...rush,danger:9,margin:24},Light:{...rush,danger:1.5},
  Arc:{...rush,orbit:2.5,turn:28},Slide:{...rush,orbit:3.5,turn:41},Steady:{...rush,orbit:0}
}
const [start='1902849900',count='6',names='Squall,Long,Sprint,Near,Late',modes='combined',maps='arena',enemies='Wild,Flank']=process.argv.slice(2)
assert(names.split(',')[0]==='Squall')
assert(Number.isInteger(+start)&&Number.isInteger(+count))
assert(+start>=1902800000&&+count>=1&&+start + +count*modes.split(',').length*maps.split(',').length<=1902850000)
for(const enemy of enemies.split(','))assert(Object.hasOwn(opponents,enemy))
const jobs=[]
let k=+start
for(const mode of modes.split(','))for(const map of maps.split(','))for(let i=0;i<+count;i++,k++)
  for(const enemy of enemies.split(','))for(const seat of [0,1])
    jobs.push({seed:k,enemy,rival:opponents[enemy],map,mode,seat,limit:1500})
const tally=q=>[1,-1,0].map(x=>q.filter(r=>r.result===x).length)
const runs={}
await pool(async(play,usage)=>{
  for(const id of names.split(',')){
    const stream=candidates[id]
    assert(id==='Squall'||Object.hasOwn(candidates,id))
    const bot=id==='Squall'?Squall:{...Squall,riptide:{stream}}
    const {rows}=await play({rows:bot},jobs)
    const diff=interval(rows,runs.Squall?.rows??rows)
    runs[id]={stream,diff,rows}
    console.log(id,tally(rows),tally(rows.filter(x=>x.enemy==='Wild')),diff.mean.toFixed(3),usage.ms)
    save('runs/s7/riptide-stream-'+start+'.json',{usage,runs})
  }
})
