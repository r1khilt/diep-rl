// One terminal option, selected from a delivered camera and prior history.
// The two outputs per option are paired changes in return and in loss rate.
const outputs=20
export function validateForest(model){
  const fail=()=>{throw Error('Malformed Vesper forest')}
  if(!model||model.version!==1||!Array.isArray(model.trees)||
     model.trees.length<1||model.trees.length>96)fail()
  const visit=(tree,level)=>{
    if(!Array.isArray(tree)||level>6)fail()
    if(tree.length===outputs){
      if(tree.some((x,i)=>!Number.isFinite(x)||Math.abs(x)>(i%2?1:2)))fail()
      return
    }
    const [k,v,left,right]=tree
    if(tree.length!==4||!Number.isInteger(k)||k<0||k>=40||!Number.isInteger(v)||Math.abs(v)>120)fail()
    visit(left,level+1)
    visit(right,level+1)
  }
  for(const t of model.trees)visit(t,0)
  return model
}
export function predict({model,margin=.025,penalty=0,risk=0,budget=1}){
  validateForest(model)
  if(![margin,penalty,risk,budget].every(x=>Number.isFinite(x)&&x>=0&&x<=4))throw Error('Invalid Vesper preferences')
  return x=>{
    if(x.length<40)throw Error('Incomplete Vesper context')
    const sum=new Float64Array(10),sq=sum.slice(),loss=sum.slice()
    const n=model.trees.length
    for(let tree of model.trees){
      while(tree.length===4)tree=tree[x[tree[0]]<=tree[1]?2:3]
      for(let j=0;j<10;j++){
        const p=tree[2*j+1]
        const gain=tree[2*j]-penalty*p
        sum[j]+=gain/n
        sq[j]+=gain*gain/n
        loss[j]+=p/n
      }
    }
    let best=margin,id=0
    for(let i=0;i<10;i++){
      const adjusted=sum[i]-risk*Math.sqrt(Math.max(0,sq[i]-sum[i]*sum[i]))
      if(adjusted>best&&loss[i]<=budget){best=adjusted;id=i+1}
    }
    return id
  }
}
