// Offline replay diagnostics. Only the usual captureFor frame is handed
// to the actor. Pair observations with render snapshots after each game.
import {read,save} from '../../season6/common.js'
import {compileAway,referee} from '../away.js'
import {types,z} from '../builds.js'
const [path='season7/recovery/exceptions.json',id='Kestrel',file='models/kestrel.json',every='180',out='recovery7-drill',player=id]=process.argv.slice(2)
if(!/^recovery7[\w-]*$/.test(out)||!Number.isInteger(+every)||+every<2)throw Error('Invalid drill')
const data=read(path),spec=read(file),policy=spec.roster?.[player]??spec
if(!policy.build)throw Error('Missing policy weights for '+player)
const cases=(data.jobs??data.rows).filter(g=>g.id===id&&g.mode==='script'&&g.result!==1)
const play=referee(compileAway()),details=[]
for(const c of cases){
  const frames=[]
  const {trace,...result}=play({...c,policy,stride:2,inspect(f,a){
    const red=f.entities.filter(o=>o.color===15&&!o.self)
    const body=red.find(o=>o.radius===34&&o.sides===1||o.radius===31&&o.sides===4)
    frames.push({tick:f.tick,x:f.gridX,y:f.gridY,hp:f.healthFraction,visible:!!body,red:red.map(o=>[o.x,o.y,o.radius,o.sides]),
      move:[a.dx,a.dy],angle:Math.round(180*Math.atan2(a.aimY*540,a.aimX*960)/Math.PI)})
  }})
  let last=-2,hidden=0,seen=0,min=Infinity
  const harms=[]
  const rows=frames.map((f,i)=>{
    const snap=trace[i]
    if(f.tick!==snap.tick)throw Error('Render alignment')
    const foe=snap.tanks.find(o=>o.side===1)
    const dx=Math.round(foe.x*z)-f.x,dy=Math.round(foe.y*z)-f.y
    const distance=Math.round(Math.hypot(dx,dy))
    if(f.visible){last=f.tick;seen++}
    hidden=Math.max(hidden,f.tick-last)
    min=Math.min(min,distance)
    if(f.hp<frames[i-1]?.hp)harms.push([f.tick,f.hp])
    return {...f,dx,dy,distance,opponentHp:foe.hp,since:f.tick-last}
  })
  const summary={seed:c.seed,enemy:types[c.enemy].name,result:result.result,ticks:result.ticks,seen,frames:rows.length,hidden,min,harms}
  console.log(summary)
  for(const f of rows){
    if(f.tick%+every&&f.tick<result.ticks-20)continue
    console.log(f.tick,f.x,f.y,'Δ',f.dx,f.dy,f.visible?'seen':'hidden',f.hp,f.opponentHp,f.move.join('/'),f.angle,
      f.red.slice(0,6).map(([x,y,r,s])=>[r,s,x,y].join('/')).join(' '))
  }
  details.push({summary,result,rows})
}
save('runs/s7/'+out+'.json',{path,id,file,player,details})
