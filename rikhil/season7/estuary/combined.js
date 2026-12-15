// The fixed reference panel and independent variants receive equal
// total mass as in the training prior, despite different roster sizes.
import {load,file} from './run.js'
import {save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {dot} from '../exploiters/equilibrium.js'
import assert from 'node:assert/strict'
const avg=x=>x.reduce((s,v)=>s+v,0)/x.length
function pairBlocks(data,p,q){
 const {config:{n},records}=data,cells=[]
 for(let i=0;i<records.length;i+=2*n){
  const cell=[]
  for(let j=i;j<i+2*n;j+=2){
   const delta=records[j].map((g,k)=>(g[0]+records[j+1][k][0])/4)
   cell.push(dot(p,delta)-dot(q,delta))
  }
  cells.push(cell)
 }
 return cells
}
function compare(data,p,q){
 const groups=data.map(a=>pairBlocks(a,p,q))
 const mean=avg(groups.map(g=>avg(g.map(avg))))
 const random=rng(2070300000),draws=[]
 for(let i=0;i<4000;i++){
  const values=groups.map(g=>{
   let sum=0
   for(const b of g)for(let k=0;k<b.length;k++)sum+=b[Math.floor(random()*b.length)]
   return sum/(g.length*g[0].length)
  })
  draws.push(avg(values))
 }
 draws.sort((a,b)=>a-b)
 return {mean,lo:draws[100],hi:draws[3900]}
}
export function combined(){
 const data=['peers','variants'].map(load)
 const reports=['peers-report','variants-report'].map(load)
 const {single,rules,newBuilds}=load('policy')
 const candidates=['Robust','Maximin',single,...newBuilds]
 const controls=['Haven2','Sundial','School','Rapid5','Uniform',single]
 const stats={},contrasts={}
 for(const k of Object.keys(rules)){
  const mean=avg(reports.map(a=>a.arms[k].mean))
  const worst=Math.min(...reports.map(a=>a.arms[k].worst))
  stats[k]={mean,worst,guarded:.65*mean+.35*worst}
 }
 for(const k of candidates){
  contrasts[k]={}
  for(const c of controls)if(k!==c){
   const delta=compare(data,rules[k],rules[c])
   assert.ok(Math.abs(delta.mean-stats[k].mean+stats[c].mean)<1e-9)
   contrasts[k][c]=delta
  }
 }
 return {stats,contrasts}
}
if(import.meta.main){
 const result=combined()
 console.log(result.stats,result.contrasts.Robust)
 save(file('combined'),result)
}
