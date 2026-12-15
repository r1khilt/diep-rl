import {withPool} from '../../season4/pool.js'
import {read,save} from '../../season6/common.js'
import {pairs,summarize,hp,brief} from '../league.js'
import {types,legal,preset} from '../builds.js'

const Kestrel=read('models/kestrel.json')
const [n='1',seed='810000000']=process.argv.slice(2)
if(!Number.isInteger(+seed)||!Number.isInteger(+n)||+seed<810000000||+n<1||+seed+(+n)>811000000)throw Error('Invalid scout schedule')
await withPool(async(play,usage)=>{
  const rows=[]
  for(const id of legal){
    if(id===42)continue
    const w={build:preset(id),pilot:{track:true}}
    const games=await play(pairs(w,Kestrel,+seed,+n,'standard',1500))
    const record=summarize(games)
    const health=games.reduce((s,g)=>s+g.hp[0]/hp(w)-g.hp[1]/hp(Kestrel),0)/games.length
    rows.push({name:types[id].name,id,record,health,records:games.map(brief)})
    console.log(id,types[id].name,record.w,record.l,record.d,Math.round(health*100))
    save('runs/s7/wild-scout.json',{usage,rows})
  }
},Number(process.env.S4_MAX_WORKERS||2))
