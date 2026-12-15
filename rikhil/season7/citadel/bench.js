import {read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {pairs,summarize,brief} from '../league.js'
import {citadel} from './index.js'
import {loadLeague} from './league.js'
const [source='-',name='citadel-panel',seedText='283000000',nText='8',modes='standard',cap='1500',ids]=process.argv.slice(2)
const seed=+seedText,n=+nText,limit=+cap
if(!/^citadel[\w-]*$/.test(name)||![seed,n,limit].every(Number.isInteger)||n<1||
    seed<210000000||seed+n>300000000||limit<1)throw Error('Invalid evaluation configuration')
const data=source==='-'?citadel():read(source),league=loadLeague()
const players=data.players??{player:data.elite?.[0]??data}
const opponents=(ids??'Sieve,Lake,Bolt,Breach,Prism,Orbit,Flock,Talon,Snow,Ram').split(',')
for(const id of opponents)if(!league[id])throw Error('Missing opponent '+id)
const records=[]
await withPool(async(play,usage)=>{
  for(const [key,player] of Object.entries(players))for(const condition of modes.split(',')){
    const rows=await play(opponents.flatMap(id=>pairs(player,league[id],seed,n,condition,limit)))
    const line=[]
    for(const [i,id] of opponents.entries()){
      const games=rows.slice(2*i*n,2*(i+1)*n)
      const stats=summarize(games)
      line.push(id+'='+stats.w+'/'+stats.l+'/'+stats.d)
      records.push({key,condition,id,...stats,rows:games.map(brief)})
    }
    console.log(key,condition,summarize(rows).points.toFixed(3),line.join(' '))
    save('runs/s7/'+name+'.json',{players,seed,n,limit,opponents,records,usage})
  }
})
