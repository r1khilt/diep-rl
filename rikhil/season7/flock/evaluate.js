// Each opponent sees identical starting positions in both seats.
// No fitting or model selection takes place in this script.
import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {pairs,summarize,brief} from '../league.js'
import {roster} from './roster.js'

const [source,name='flock-panel',seedText='260000000',nText='16',modes='standard',limitText='1500',targets]=process.argv.slice(2)
const seed=Number(seedText),n=Number(nText),limit=Number(limitText)
if(!/^flock[\w-]*$/.test(name)||![seed,n,limit].every(Number.isInteger)||n<1||
    seed<200000000||seed+n>300000000||limit<1)throw Error('Invalid evaluation configuration')
const data=read(source),player=data.elite?.[0]??data
const league=roster()
const opponents=(targets??'Pcurl19o,Wcliff19o,talon,snow,Bow,Prism,Striker,Ram,Spike,Orbit,moon,Bastion').split(',')
for(const id of opponents)if(!league[id])throw Error('Missing opponent '+id)
const records=[]
await withPool(async(play,usage)=>{
  for(const condition of modes.split(',')){
    const rows=await play(opponents.flatMap(id=>pairs(player,league[id],seed,n,condition,limit)))
    for(const [i,id] of opponents.entries()){
      const games=rows.slice(2*i*n,2*(i+1)*n)
      const stats=summarize(games)
      console.log(condition,id,stats.w,stats.l,stats.d,stats.points.toFixed(3))
      records.push({condition,id,...stats,games:stats.games,rows:games.map(brief)})
    }
    console.log(condition,'overall',summarize(rows))
    save('runs/s7/'+name+'.json',{player,seed,n,limit,opponents,records,usage})
  }
})
