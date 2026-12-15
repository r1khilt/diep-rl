import {read,save,count} from '../../season6/common.js'
import {game} from './run.js'
import assert from 'node:assert/strict'
const [family,s,f,n,part='all']=process.argv.slice(2)
assert.ok(['factory','spread'].includes(family)&&Number.isInteger(+n)&&+n>0&&+n<=2000)
const model=(batch,id)=>{
 const data=read('runs/s7/surge-'+batch+'-'+id+'.json')
 assert.equal(data.history.length,data.gens)
 return data.w
}
const w=model(s,'spread').map((x,i)=>i<6?x:0)
const fw=model(f,'factory')
for(let i=6;i<12;i++)w[i]=fw[i]
const rows=[]
const roster=family==='factory'?['Quay','Balanced']:['Aurora','Facets','Orbitals','Polar']
const summary={}
for(const [j,enemy] of roster.entries()){
 if(part!=='all'&&j%2!==+part)continue
 const games=[],base=[]
 for(let i=0;i<+n;i++)for(let seat=0;seat<2;seat++){
   const q={seed:1460000000+Number(s)*100000+80000+(family==='factory'?10000:0)+j*2000+i,seat,enemy,condition:'lag'}
   const control=game(q,null,1500),candidate=game(q,w,1500)
   games.push(candidate);base.push(control);rows.push({control,candidate})
 }
 summary[enemy]={control:count(base),candidate:count(games)}
 console.log(enemy,summary[enemy])
 save('runs/s7/surge-eval-'+family+'-'+s+'-'+f+'-'+part+'.json',{w,summary,rows})
}
