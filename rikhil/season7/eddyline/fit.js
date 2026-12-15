import {read,save} from '../../season6/common.js'
// Paired terminal point differences. Penalize outcomes that flip
// frequently without producing a commensurate gain.
export function fit(rows,depth=2){
 function leaf(group){
   let best={arm:0,value:0}
   for(let j=1;j<group[0].out.length;j++){
     let s=0,v=0
     for(const {out} of group){
       const gain=(out[j][0]-out[0][0])/2
       s+=gain;v+=gain*gain
     }
     const value=s-.75*Math.sqrt(v)
     if(value>best.value)best={value,arm:j}
   }
   return best
 }
 function grow(group,h){
   const base=leaf(group)
   if(!h||group.length<120)return base
   let best=base.value+2,split
   for(let j=0;j<group[0].x.length;j++){
     const a=group.slice().sort((p,q)=>p.x[j]-q.x[j])
     for(let i=60;i<=a.length-60;i++){
       if(a[i].x[j]===a[i-1].x[j])continue
       const left=a.slice(0,i),right=a.slice(i)
       const value=leaf(left).value+leaf(right).value
       if(value>best){
         split={j,cut:(a[i-1].x[j]+a[i].x[j])/2,left,right}
         best=value
       }
     }
   }
   if(!split)return base
   const {j,cut,left,right}=split
   return {j,cut,left:grow(left,h-1),right:grow(right,h-1)}
 }
 return grow(rows.filter(r=>r.x),depth)
}
export function pick(tree,x){
 while(tree.arm===undefined)tree=x[tree.j]<=tree.cut?tree.left:tree.right
 return tree.arm
}
if(import.meta.main){
 const {rows,arms}=read('season7/eddyline/credit.json')
 if(rows.length!==600||arms.length!==7)throw Error('Unfinished credit study')
 const models=[]
 for(let depth=0;depth<=2;depth++){
   let total=0
   for(let fold=0;fold<5;fold++){
     const key=r=>Math.floor((r.job.seed-2009330000)/20)%5
     const tree=fit(rows.filter(r=>key(r)!==fold),depth)
     for(const r of rows.filter(r=>key(r)===fold&&r.x))total+=(r.out[pick(tree,r.x)][0]-r.out[0][0])/2
   }
   models.push({depth,total,tree:fit(rows,depth)})
 }
 const best=models.slice().sort((a,b)=>b.total-a.total)[0]
 console.log(JSON.stringify(models))
 save('season7/eddyline/local.json',{arms,models,tree:best.tree})
}
