import {read,save} from '../../../season6/common.js'
import {opponents,make} from '../../league.js'
const [name='transfer7-latency-in',mode='screen',s='958000000',n='4']=process.argv.slice(2)
const seed=+s,count=+n
if(!/^transfer7[\w-]*$/.test(name)||!Number.isInteger(count)||!Number.isInteger(seed)||count<1||seed<950000000||seed+count>960000000)
  throw Error('Invalid panel')
const transfer={...read('season7/transfer/local.json'),after:420}
const Quest={...read('season7/vtrace/cross.json'),crush:read('season7/crush/local.json').crush,transfer}
const all=read('season7/transfer/stress-panel.json').profiles
const {fixed,combined}=all
let profiles={fixed,combined},conditions=['standard']
const bench={Citadel:read('season7/citadel/local.json'),Rocketeer:opponents.Rocketeer}
const players={Quest}
const add=(id,latency)=>players[id]={...Quest,transfer:{...transfer,latency}}
if(mode==='screen'){
  for(const [id,q] of Object.entries({
    Calibrated:{},Early:{phase:-1},Late:{phase:1},Close:{lead:.3,extra:0},Ahead:{lead:.8,extra:3},
    Orbit:{orbit:1.3,turn:44},Rush:{mix:1},Slow:{self:0},Steady:{delay:6},Stack:{stack:.84}
  }))add(id,q)
}else if(mode==='select'){
  conditions=['standard','danny']
  add('Late',{phase:1})
  add('Slow',{self:0})
  add('Stack',{stack:.84})
  add('Blend',{phase:1,self:.3,stack:.96})
}else if(mode==='cloud'||mode==='check'){
  conditions=['standard','danny']
  if(mode==='cloud'){
    profiles=all
    Object.assign(bench,{Lake:read('models/lake.json'),Battleship:make(48,[5,7,7,7,7,0,0,0]),
      Factory:opponents.Factory,Hybrid:opponents.Hybrid})
  }else profiles={clean:all.clean,view:all.view,fixed,combined}
  add('Sync',read('season7/transfer/latency/local.json'))
}else throw Error('Unknown mode')
save('runs/s7/'+name+'.json',{seed,count,limit:1500,conditions,profiles,players,bench})
