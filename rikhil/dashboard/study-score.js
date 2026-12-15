// Same stratified, paired bootstrap used by the offline evaluation.
// Each cell contains all starts for one rival in one setting. Both seats,
// and both controllers in each seat, stay together in each resample.
function random(seed){
  return ()=>{
    seed=(seed+0x6d2b79f5)|0
    let v=Math.imul(seed^(seed>>>15),seed|1)
    v^=v+Math.imul(v^(v>>>7),v|61)
    return ((v^(v>>>14))>>>0)/4294967296
  }
}
const index={L:0,D:1,W:2}
export function score(study,candidate,prior,filter={},reps=4000){
  const a=study.players.indexOf(candidate),b=study.players.indexOf(prior)
  if(a<0||b<0||a===b)throw Error('Choose two different controllers')
  const cells=study.cells.filter(c=>(!filter.condition||filter.condition===c.condition)&&
    (!filter.enemy||filter.enemy===c.enemy))
  if(!cells.length)throw Error('This matchup is unavailable')
  if(!Number.isSafeInteger(reps)||reps<0)throw Error('Invalid sample count')
  const rng=random(study.seed),boot=new Float64Array(reps)
  const grid=Array.from({length:3},()=>[0,0,0]),after=[0,0,0],base=[0,0,0]
  const seats=[[0,0],[0,0]],n=study.n,starts=n*cells.length
  const values=new Int8Array(n)
  let positive=0,negative=0
  for(const c of cells){
    const x=c.values[a],y=c.values[b]
    if(x?.length!==2*n||y?.length!==2*n)throw Error('A paired result is missing')
    values.fill(0)
    for(let i=0;i<2*n;i++){
      const m=index[x[i]],k=index[y[i]]
      if(m===undefined||k===undefined)throw Error('Unexpected result')
      grid[k][m]++
      after[m]++;base[k]++
      positive+=+(m>k);negative+=+(m<k)
      values[i>>1]+=m-k
      seats[i&1][0]+=m
      seats[i&1][1]+=k
    }
    if(values.some(v=>v!==0)){
      for(let j=0;j<reps;j++){
        let v=0
        for(let i=0;i<n;i++)v+=values[Math.floor(rng()*n)]
        boot[j]+=v
      }
    }else{
      // Advance the random stream even for cells with no net movement.
      for(let i=0;i<n*reps;i++)rng()
    }
  }
  const total=starts*4,mean=([l,d,w])=>(2*w+d)/total
  const av=mean(after),bv=mean(base),delta=av-bv
  boot.sort()
  return {starts,grid,after,base,positive,negative,av,bv,delta,
    seats:seats.map(([a,b])=>[a/(starts*2),b/(starts*2)]),
    lo:reps?boot[Math.floor(.025*reps)]/total:null,
    hi:reps?boot[Math.ceil(.975*reps)-1]/total:null}
}
export function breakdown(study,candidate,prior,filter,key){
  if(!['condition','enemy'].includes(key))throw Error('Unknown split')
  const ids=[...new Set(study.cells.map(q=>q[key]))]
  return ids.map(id=>({id,...score(study,candidate,prior,{...filter,[key]:id},0)}))
}
