// A compact alternative to the recurrent object encoder. Every scalar is
// derived from the very same signed-byte sequences supplied to the GRU.
const track=[0,2,3,5,6,7,8,9,12,13,14,16,17,18,19,20,21,22,23,28,30,31,32,33,34,36,38]
export function state(history){
  if(!history.length||history.length>8)throw Error('Missing Luff frame history')
  const first=history[0],last=history.at(-1),x=Array.from(last.subarray(0,40))
  for(const k of track){
    let sum=0
    for(const row of history)sum+=row[k]
    x.push(Math.round(sum/history.length),last[k]-first[k])
  }
  let count=0,small=0,large=0,near=0,inbound=0,max=0,speed=0
  for(const row of history){
    if(row.length<40||(row.length-40)%16)throw Error('Bad object row')
    for(let j=40;j<row.length;j+=16){
      if(row[j]!==60)throw Error('Invalid track')
      count++
      if(row[j+14])large++
      if(row[j+15])small++
      if(row[j+3]<22)near++
      if(row[j+10]>0&&row[j+12]>0){
        inbound++
        const v=row[j+6]**2+row[j+7]**2
        max=Math.max(max,v)
        speed+=v
      }
    }
  }
  const n=Math.max(1,count)
  x.push(history.length,count,near,Math.round(64*inbound/n),Math.round(64*small/n),
    Math.round(64*large/n),max,Math.round(speed/Math.max(1,inbound)))
  return x
}

// A node stores an integer feature and threshold followed by its children.
// At a leaf the ten signed advantages are in 1/4096 units. Code 0 always
// has advantage zero. Penalize disagreement only at the ensemble level.
export function values(forest,history){
  const x=state(history)
  return forest.map(tree=>{
    let v=tree
    while(v.length===4)v=v[x[v[0]]<=v[1]?2:3]
    if(v.length!==10)throw Error('Bad Luff leaf')
    return [0,...v.map(k=>k/4096)]
  })
}
