import {read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {Rapid5} from '../sundial/speed.js'
import {Haven2} from '../sirocco/recipe.js'
import {Gyre,gear} from '../gyre/cross.js'

export const adjust=(w,wait,opts={})=>({...w,downbeat:{wait,...opts}})
const bench={Haven2,Gyre,Rapid5,Heavy:gear(Haven2,2)}
const pilots=(name,w)=>({[name]:w,...Object.fromEntries([2,4,6,8,10,12,14].map(i=>['Wait'+i,adjust(w,i)]))})
const seedTest=(seed,players)=>({seed,players,bench,n:2,conditions:['center','open','arena'],limit:1250})
const control=(w,d)=>({
  ['Both'+d]:adjust(w,d),['Pause'+d]:adjust(w,d,{reset:false}),['Reset'+d]:adjust(w,d,{pause:false})
})
export const panels={
  first:seedTest(2080100000,pilots('Rapid5',Rapid5)),
  second:seedTest(2080200000,pilots('Gyre',Gyre)),
  control:{...seedTest(2080300000,{Rapid5,...control(Rapid5,2),...control(Rapid5,8),...control(Rapid5,14)}),n:4},
  late:{...seedTest(2080400000,{Rapid5,...Object.fromEntries([2,4,6,8].map(d=>
    ['Late'+d,adjust(Rapid5,d,{warm:576,space:395})]))}),n:5,limit:1500}
}
if(import.meta.main){
  if(process.argv[2]==='report')for(const key of process.argv.slice(3)){
    const c=panels[key],q=read('season7/downbeat/'+key+'.json'),games=check(c,q)
    console.log(key,q.usage)
    const [base]=Object.keys(games)
    for(const [k,v] of Object.entries(games)){
      const {after:a,delta:d,changed,tickChanges}=table(v,games[base],c.seed,false)
      console.log(k,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(x*100).toFixed(3)),changed,tickChanges)
    }
  }else await experiment('downbeat',panels)
}
