// Fixed level-45 rematches on the same starts, including the home
// simulator's spread layout with delayed controls and neutral shapes.
import {withPool} from '../../season4/pool.js'
import {read,save} from '../../season6/common.js'
import {opponents,make,pairs,brief,summarize} from '../league.js'
const [name='transfer7-home',s='956000000',n='8',m='standard,arrival',panel='hard']=process.argv.slice(2)
const seed=+s,count=+n,modes=m.split(',')
if(!/^transfer7[\w-]*$/.test(name)||seed<950000000||seed+10000*modes.length+count>=960000000||
    !Number.isInteger(seed)||!Number.isInteger(count)||count<1)throw Error('Invalid transfer panel')
const Dance=read('models/dance.json'),Rook={...read('season7/vtrace/cross.json'),crush:read('season7/crush/local.json').crush}
const transfer=read('season7/transfer/local.json')
const players=panel==='quest'?{Rook,Relay:{...Rook,transfer},Quest:{...Rook,transfer:{...transfer,after:420}}}:
  {Dance,Rook,Foil:{...Dance,transfer},Relay:{...Rook,transfer}}
const bench=panel==='hard'?{
  Battleship:make(48,[5,7,7,7,7,0,0,0]),Rocketeer:opponents.Rocketeer,
  Fleet:make(48,[0,7,7,7,7,2,3,0],{lead:.29,extra:4,gap:510}),
  Rocket:make(55,[5,7,7,7,7,0,0,0],{lead:.59,extra:1,gap:400})
}:{
  Talon:read('models/talon.json'),Orbit:read('models/orbit.json'),Prism:read('models/prism.json'),
  Lake:read('models/lake.json'),Citadel:read('season7/citadel/local.json'),Hybrid:opponents.Hybrid
}
const rows=[]
await withPool(async(play,usage)=>{
  for(const [id,player] of Object.entries(players)){
    const cells=modes.flatMap((condition,i)=>Object.entries(bench).map(([enemy,policy])=>({
      condition,enemy,jobs:pairs(player,policy,seed+i*10000,count,condition,1500)
    })))
    const games=await play(cells.flatMap(cell=>cell.jobs)),line=[]
    for(const [j,{condition,enemy}] of cells.entries()){
      const group=games.slice(2*count*j,2*count*(j+1)),stats=summarize(group)
      rows.push({id,condition,enemy,...stats,rows:group.map(brief)})
      line.push(enemy+'/'+condition+'='+stats.w+'-'+stats.l+'-'+stats.d)
    }
    console.log(id,summarize(games).points.toFixed(3),line.join(' '))
    save('runs/s7/'+name+'.json',{players,bench,seed,count,rows,usage})
  }
})
