// Compare the same motion predictor with and without position correction.
// The original screen confounded exact timing, prediction and mouse shift.
import {read} from '../../season6/common.js'
import {rivals} from '../gust/recipe.js'
import {experiment} from '../polar/experiment.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {classes,shifted} from './collect.js'
import {players,rules,net} from './experiment.js'

const {Cirrus,Exact,Short,Locked}=players
const rule={choice:'exact'},full={...rule,shift:true}
const Adjust=rules(full)
const Learned=net(rule)
const Brief=net({...Short.monsoon,...rule})
const AdjustBrief=net({...Short.monsoon,...full})
export const factorial={Cirrus,Exact,Adjust,Brief,Learned,AdjustBrief,Locked}
const settings=['lag1','lag3','lag5','lag7','lag9']
const other=['nearOdd','mid','thin','displaced','longView']
const make=(seed,n,bench,conditions,players=factorial)=>({seed,n,bench,conditions,players,limit:1500})
export const panels={
  matched:make(1794150000,4,rivals(classes,1794880000,3),settings),
  shifted:make(1794160000,5,rivals(shifted,1794890000,5),other),
  shortlag:make(1794170000,8,rivals([...classes,...shifted],1794900000,4),['nearOdd','lag1','lag3']),
  longlag:make(1794180000,8,rivals([...classes,...shifted],1794910000,4),['lag7','lag9','displaced','longView']),
  compound:make(1794190000,6,rivals([...classes,...shifted],1794920000,5),[...settings,...other],
    {Cirrus,Exact,Adjust,AdjustBrief,Locked})
}
export function report(k){
  const c=panels[k],g=check(c,read('season7/monsoon/'+k+'.json'))
  for(const [a,b] of [...Object.keys(g).map(id=>[id,'Cirrus']),['Locked','Adjust'],['Locked','AdjustBrief'],
    ['Locked','Learned'],['Learned','Exact'],['Adjust','Exact']]){
    if(!(g[a]&&g[b]))continue
    const {after:v,delta:d}=table(g[a],g[b],c.seed,false)
    console.log(k,a,b,...[v.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(report)
  else await experiment('monsoon',panels)
}
