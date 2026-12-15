import {read} from '../../season6/common.js'
export function paired(a,b){
  const d=a.map(([v],i)=>(v-b[i][0])/2)
  const pairs=d.filter((_,i)=>i%2===0).map((v,i)=>(v+d[2*i+1])/2)
  const n=pairs.length
  const mean=pairs.reduce((u,v)=>u+v,0)/n
  const se=Math.sqrt(pairs.reduce((u,v)=>u+(v-mean)**2,0)/(n*(n-1)))
  return {mean,interval:[mean-2.012*se,mean+2.012*se],changed:d.filter(Boolean).length}
}
if(import.meta.main){
  const {players}=read('season7/posterior/evidence.json')
  for(const [name,r] of Object.entries(players)){
    console.log(name,paired(players.adaptive.records,r.records))
  }
}
