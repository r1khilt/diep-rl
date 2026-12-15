import {trial,mutate,pool,file,a} from './train.js'
import {pair} from './games.js'
import {save,read} from '../../season6/common.js'
pool('A')
const history=[]
const jobs=(seed,n,k)=>Array.from({length:n},(_,i)=>pair(seed+i,['GT','GTA0','GT1','GT','GTA1','GT0','GTA2','GT2'][(k+i)%8],['burst','sampled','burst','uneven','half','burst','sampled'][(k+i)%7])).flat()
let elites=[{...a,move:false,lead:.35,extra:-1,open:0},{...a,move:false,stack:.7,lead:1.1},{...a,move:false,lead:.95,open:0,extra:3},
 {...a,move:false,lead:.65,stack:1,extra:0,open:3}]
for(let i=0;i<6;i++){
 const batch=jobs(1704000000+i*100,8,i*9)
 const options=[...elites,...elites.map(p=>mutate(p))]
 const rows=options.map(p=>trial(batch,p)).sort((a,b)=>b.score-a.score)
 const base=trial(batch,null)
 history.push([base,...rows])
 elites=rows.slice(0,4).map(r=>r.p)
 console.log(i,base.w,rows.map(r=>r.w))
 save(file('refine',0),history)
}
const batch=jobs(1704100000,40,0)
const motion=read(file('train',0))[3][1].p
const options=[null,...elites,...elites.slice(0,2).map(p=>({...p,irregular:true})),{...motion,irregular:true}]
const screen=options.map(p=>trial(batch,p))
const model=screen.slice(1).sort((a,b)=>b.score-a.score)[0].p
console.log(screen.map(q=>q.w),model)
save(file('final',0),{screen,model})
