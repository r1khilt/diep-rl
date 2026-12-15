import {read,save} from '../../season6/common.js'
import {summarize} from '../league.js'
import {training,pool,schedule,validate} from './matches.js'

const [name='formation-turn',s='887100000',n='6',stage='screen']=process.argv.slice(2)
const seed=+s,count=+n
const Formation=read('season7/formation/local.json')
const players={Formation}
const base={band:.87,arc:.46,drag:4,clear:340,mix:0}
function add(id,settings,stats=Formation.build.stats){
  players[id]={build:{tank:52,stats},formation:{...Formation.formation,race:{...base,...settings}}}
}
const conditions=stage==='screen'?['standard']:['standard','native','settled','sampled','burst']
const enemies=stage==='screen'?['Kestrel']:['Kestrel','Bolt']
validate(name,seed,count*conditions.length)
if(stage==='screen'){
  add('Curve',{})
  add('Outer',{band:.98,arc:.36,drag:2})
  add('Blend',{mix:.55,clear:450})
  add('Inner',{band:.65,arc:.66,drag:0})
  add('Fast',{band:.96,arc:.45},[7,6,7,7,6,0,0,0])
  add('Glide',{band:.96,arc:.35,mix:.35},[7,7,7,7,5,0,0,0])
}else players.Curve=read(stage)
const jobs=schedule(seed,count,enemies,conditions,1200)
await pool(training,conditions,async(play,usage)=>{
  const games=await play(Object.values(players),jobs)
  for(const [i,id] of Object.keys(players).entries()){
    const g=summarize(games[i])
    console.log(id,g.w,g.l,g.d,...conditions.map(m=>m+'='+summarize(games[i].filter(r=>r.condition===m)).points.toFixed(3)))
  }
  save('runs/s7/'+name+'.json',{players,games,usage,jobs})
})
