import {train,game,Strand,write} from './setup.js'
import {evaluate,sight,horizons} from './motion.js'
const rows=[],games=[]
let seed=1792700800
for(let i=0;i<10;i++)for(const mode of ['center','arena','open','physics','clean'])for(const [enemy,rival] of Object.entries(train)){
 for(const seat of [0,1]){
   const task={mode,seat,enemy,seed},frames=[]
   const r=game(Strand,rival,task,(pilot,side)=>{
     const watch=sight(side)
     return f=>{
       const s=watch(f)
       if(s)frames[s.t]=s
       return pilot(f)
     }
   })
   games.push([task,r])
   for(let t=0;t<frames.length;t+=5){
     const s=frames[t]
     if(!s)continue
     for(let j=0;j<2;j++){
       const {feature,sign}=s.axes[j]
       const y=horizons.map(h=>{
         const b=frames[t+h],k=j?'py':'px'
         return b?(b[k]-s[k])*sign/h:null
       })
       rows.push({feature,y,valid:i>=8})
     }
   }
 }
 seed++
 if(games.length%30===0)console.log(games.length,rows.length)
}
// Quantile-binned least squares gradient boosting, sharing weights between
// horizontal and vertical outputs after reflecting motion into a quadrant.
const trainRows=rows.filter(r=>!r.valid),valid=rows.filter(r=>r.valid)
const bins=32,n=rows[0].feature.length
const cuts=Array.from({length:n},(_,j)=>{
 const a=trainRows.map(r=>r.feature[j]).sort((a,b)=>a-b)
 return Array.from({length:bins-1},(_,k)=>a[Math.floor(a.length*(k+1)/bins)])
})
for(const r of trainRows)r.bin=Uint8Array.from(cuts,(c,j)=>{
 let i=0
 while(i<c.length&&r.feature[j]>c[i])i++
 return i
})
function tree(group,depth){
 let total=0
 for(const r of group)total+=r.error
 let best=total*total/group.length+1,split
 if(depth&&group.length>=96)for(let j=0;j<n;j++){
   const sums=new Float64Array(bins),counts=new Uint32Array(bins)
   for(const r of group){
     const i=r.bin[j];counts[i]++;sums[i]+=r.error
   }
   let a=0,b=0
   for(let k=0;k<bins-1;k++){
     a+=counts[k];b+=sums[k]
     const c=group.length-a
     if(a<48||c<48)continue
     const score=b*b/a+(total-b)**2/c
     if(score>best){best=score;split=[j,k]}
   }
 }
 if(!split)return .14*total/(group.length+8)
 const [j,k]=split,l=[],r=[]
 for(const q of group)(q.bin[j]<=k?l:r).push(q)
 return [j,cuts[j][k],tree(l,depth-1),tree(r,depth-1)]
}
const metrics=[]
const net=horizons.map((h,k)=>{
 const group=trainRows.filter(r=>r.y[k]!==null)
 for(const r of group)r.error=r.y[k]
 const trees=[]
 for(let i=0;i<38;i++){
   const model=tree(group,4)
   trees.push(model)
   for(const r of group)r.error-=evaluate(model,r.feature)
 }
 const v=valid.filter(r=>r.y[k]!==null)
 const mae=fn=>v.reduce((s,r)=>s+Math.abs(h*(fn(r)-r.y[k])),0)/v.length
 metrics.push({h,n:group.length,validation:v.length,learned:mae(r=>trees.reduce((s,t)=>s+evaluate(t,r.feature),0)),linear:mae(r=>.65*r.feature[0])})
 return trees
})
console.log(metrics)
write('motion',net)
write('fit',{metrics,games})
