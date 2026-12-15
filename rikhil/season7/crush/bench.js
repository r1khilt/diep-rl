import {save,read} from '../../season6/common.js'
import {field,Dance,crush} from './league.js'
import {pairs,brief,summarize} from '../league.js'
import {withPool} from '../../season4/pool.js'
const [source='-',name='crush-bench',s='230000000',nText='12',modes='standard',ids='Bastion,Citadel',cap='1500']=process.argv.slice(2)
const seed=+s,n=+nText,limit=+cap
const conditions=modes.split(','),bench=ids.split(',')
if(!/^crush[\w-]*$/.test(name)||![seed,n,limit].every(Number.isInteger)||n<1||limit<1||
    seed<230000000||seed+10000*conditions.length+n>=250000000||bench.some(k=>!field[k]))
  throw Error('Invalid panel')
const data=source==='-'?crush():read(source)
const players=data.players??{Dance,Crush:data.elite?.[0]??data}
const rows=[]
await withPool(async(play,usage)=>{
  for(const [id,a] of Object.entries(players)){
    const cells=conditions.flatMap((m,j)=>bench.map(enemy=>({enemy,m,tests:pairs(a,field[enemy],seed+j*10000,n,m,limit)})))
    const out=await play(cells.flatMap(c=>c.tests))
    let line=[]
    for(const [i,{enemy,m}] of cells.entries()){
      const g=out.slice(i*2*n,(i+1)*2*n),stats=summarize(g)
      rows.push({id,enemy,m,...stats,rows:g.map(brief)})
      line.push(m[0]+enemy+'='+stats.w+'/'+stats.l+'/'+stats.d)
    }
    console.log(id,summarize(out).points.toFixed(3),line.join(' '))
    save('runs/s7/'+name+'.json',{players,seed,n,limit,rows,usage})
  }
})
