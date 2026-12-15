import assert from 'node:assert/strict'
import {read,save} from '../../../season6/common.js'

const model=name=>read('models/'+name+'.json')
const Squall=model('squall')
const foes={Jetty:model('jetty'),Beacon:model('beacon')}
export function schedule(block,n,limit){
  assert.ok(Number.isInteger(block)&&block>=0&&block<50&&Number.isInteger(n)&&n>0&&n<=500)
  return Object.entries(foes).flatMap(([enemy,rival],i)=>
    Array.from({length:2*n},(_,j)=>{
      const k=j>>1,map=['standard','arena','open','danny'][(k+2*i)%4]
      return {seed:1902900000+1000*block+500*i+k,enemy,rival,map,mode:'clean',limit,seat:j%2}
    }))
}
export function summarize(rows){
  const w=rows.filter(r=>r.result===1).length,l=rows.filter(r=>r.result===-1).length,d=rows.length-w-l
  return {w,l,d,score:(w+.5*d)/rows.length,
    margin:rows.reduce((a,r)=>a+r.hp[0]-r.hp[1],0)/rows.length}
}
const controls={Beacon:foes.Beacon,Jetty:foes.Jetty,Adapt:{...Squall,riptide:{mirror:true}}}
export async function compare(block,n,limit,variants,tag=block){
  const {pool}=await import('../../lee/panel.js')
  const jobs=schedule(block,n,limit),out={}
  await pool(async(play,usage)=>{
    for(const [name,move] of Object.entries(variants)){
      const policy=move?{...Squall,riptide:{move}}:controls[name]
      assert.ok(policy)
      const {games}=await play({games:policy},jobs)
      const breakdown=Object.fromEntries(Object.keys(foes).map(enemy=>[enemy,summarize(games.filter(r=>r.enemy===enemy))]))
      const stats={...summarize(games),...breakdown}
      out[name]={stats,records:games.map(r=>[r.result,r.ticks,...r.hp])}
      console.log(name,stats.w,stats.l,stats.d,stats.score.toFixed(3),stats.margin.toFixed(2),'Jetty',stats.Jetty.score.toFixed(3),'Beacon',stats.Beacon.score.toFixed(3),usage.ms)
      save('runs/s7/riptide-move-'+tag+'.json',{block,n,limit,variants,out})
    }
  })
}
export function finalists(variants,stats,count){
  const names=Object.keys(variants).sort((a,b)=>stats[b].score-stats[a].score||
    stats[b].Jetty.score-stats[a].Jetty.score||stats[b].margin-stats[a].margin)
  return Object.fromEntries(names.slice(0,count).map(k=>[k,variants[k]]))
}
if(import.meta.main){
  const [block,n,limit,variants]=process.argv.slice(2)
  if(block==='replay'){
    for(const row of read('season7/riptide/move/results.json')){
      await compare(row.block,row.n,row.limit,row.variants)
    }
  }else if(block==='select'){
    for(const id of [4,5]){
      const prior=read('runs/s7/riptide-move-'+(id-1)+'.json')
      const stats=Object.fromEntries(Object.entries(prior.out).map(([name,row])=>[name,row.stats]))
      const top=finalists(prior.variants,stats,id===4?2:1)
      if(id===5)top.Adapt=null
      await compare(id,id===4?16:32,1500,top)
    }
  }else if(block==='controls'){
    await compare(0,6,1100,{Adapt:null,Jetty:null,Beacon:null},'controls')
  }else await compare(+block,+n,+limit,JSON.parse(variants))
}
