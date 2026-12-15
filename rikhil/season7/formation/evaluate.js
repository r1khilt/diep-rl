// Lock the submitted model before opening the held-out opponent panel.
import {save,read} from '../../season6/common.js'
import {baseline,pool,schedule,modes,benchmark,validate} from './matches.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
const [name='formation-test',file='season7/formation/local.json',s='885000000',n='3',mix=modes.join(','),cap='1500']=process.argv.slice(2)
const seed=+s,count=+n,conditions=mix.split(','),limit=+cap
if(!Number.isInteger(count)||count<1||new Set(conditions).size!==conditions.length)throw Error('Invalid panel')
validate(name,seed,count*conditions.length)
const players={Citadel:baseline,Formation:read(file)}
const jobs=schedule(seed,count,Object.keys(benchmark),conditions,limit)
// Pair native and corrected spawn flags at identical physical starts.
if(conditions.includes('native'))for(const j of jobs)if(j.condition==='settled')
  j.seed+=(conditions.indexOf('native')-conditions.indexOf('settled'))*count
const cluster=rows=>rows.map(g=>({...g,enemy:g.condition+'/'+g.enemy,condition:'mixed'}))
function compare(first,second){
  const groups={All:()=>true,Held:g=>g.enemy!=='Kestrel',OtherFive:g=>!['Kestrel','Pulse'].includes(g.enemy),Kestrel:g=>g.enemy==='Kestrel'}
  for(const id of Object.keys(benchmark))groups[id]=g=>g.enemy===id
  for(const mode of conditions){
    groups[mode]=g=>g.condition===mode
    groups[mode+'-held']=g=>g.condition===mode&&g.enemy!=='Kestrel'
  }
  const results={}
  for(const [label,predicate] of Object.entries(groups)){
    const a=first.filter(predicate),b=second.filter(predicate)
    const delta=interval(cluster(b),cluster(a),4000,seed)
    const A=summarize(a),B=summarize(b)
    results[label]={Citadel:A,Formation:B,delta}
    console.log(label,[A.w,A.l,A.d].join('/'),'to',[B.w,B.l,B.d].join('/'),
      'delta',...[delta.mean,delta.lo,delta.hi].map(v=>(100*v).toFixed(1)))
  }
  return results
}
await pool(benchmark,conditions,async(play,usage)=>{
  const games=await play(Object.values(players),jobs)
  const results=compare(...games)
  save('runs/s7/'+name+'.json',{seed,count,limit,conditions,players,roster:benchmark,usage,games,results})
  console.log(usage)
})
