// Multi-output CART with a separate Bernoulli estimate for each horizon.
// Missing horizons have no training weight. They are not negative labels.
const hist=()=>new Float64Array(30)
function add(a,s){
 for(const j of s.y)a[j]++
}
function loss(a,b){
 let sum=0
 for(let i=0;i<30;i+=2){
   const pos=a[i]-(b?b[i]:0),n=pos+a[i+1]-(b?b[i+1]:0)
   if(n)sum+=pos*(1-pos/n)
 }
 return sum
}
export function fit(rows,depth=6,parent){
 const counts=hist()
 for(const r of rows)add(counts,r)
 const value=Array.from({length:15},(_,i)=>{
  const j=i*2,n=counts[j]+counts[j+1],prior=parent?.[i]??.08
  return Math.round(100000*(counts[j]+18*prior)/(n+18))/100000
 })
 if(!depth||rows.length<260)return {value}
 let best=loss(counts)-2,split
 for(let k=0;k<rows[0].x.length;k++){
   const table=Array.from({length:21},hist),size=new Uint32Array(21)
   for(const r of rows){
     const idx=10+Math.round(r.x[k]*10)
     add(table[idx],r)
     size[idx]++
   }
   const left=hist()
   let n=0
   for(let j=0;j<20;j++){
     if(!size[j])continue
     n+=size[j]
     for(let h=0;h<30;h++)left[h]+=table[j][h]
     if(n<90||rows.length-n<90)continue
     const v=loss(left)+loss(counts,left)
     if(v<best){best=v;split={k,cut:j-10}}
   }
 }
 if(!split)return {value}
 const low=[],high=[]
 for(const r of rows)(Math.round(r.x[split.k]*10)<=split.cut?low:high).push(r)
 return {...split,low:fit(low,depth-1,value),high:fit(high,depth-1,value)}
}
export function predict(tree,x){
 while(!tree.value)tree=Math.round(x[tree.k]*10)<=tree.cut?tree.low:tree.high
 return tree.value
}
