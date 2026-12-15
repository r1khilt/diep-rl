// One evaluation at the first shared decision. Mirror PyTorch Linear and
// GRUCell including reset-after on the biased candidate recurrent projection.
const d=24
export const modes=['family','scalar','mean','attention','recurrent','mean_gru','full']
const memory=['recurrent','mean_gru','full']
const width=7
const valid=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(Number.isFinite)
const sigmoid=x=>1/(1+Math.exp(-x))
const decoded=x=>x.map(v=>v/60)
function matrix(net,name,n,m,offset='',bias=true){
  const w=net[name+'.weight'+offset],b=net[name+'.bias'+offset]
  if(!Array.isArray(w)||w.length!==m||!w.every(row=>valid(row,n))||bias&&!valid(b,m))
    throw Error('Invalid Sextant layer '+name+offset)
  return x=>w.map((row,i)=>{
    let s=bias?b[i]:0
    for(let j=0;j<n;j++)s+=row[j]*x[j]
    return s
  })
}
function expert(net,mode){
  const temporal=memory.includes(mode),pool=!['scalar','recurrent'].includes(mode)
  const state=matrix(net,'state',18,d),out=matrix(net,'out',d,width)
  const tok=pool&&matrix(net,'token',10,d),mix=pool&&matrix(net,'mix',d,d,'',false)
  const query=['attention','full'].includes(mode)&&matrix(net,'query',18,d)
  const ih=temporal&&matrix(net,'cell',d,3*d,'_ih'),hh=temporal&&matrix(net,'cell',d,3*d,'_hh')
  function encode([vec,objects]){
    const x=decoded(vec),s=state(x)
    if(pool&&objects.length){
      const q=query&&query(x)
      const values=objects.map(t=>tok(decoded(t)).map(Math.tanh))
      const scores=values.map(v=>q?v.reduce((sum,w,i)=>sum+w*q[i],0)/Math.sqrt(d):0)
      const max=Math.max(...scores),a=scores.map(w=>Math.exp(w-max)),total=a.reduce((s,v)=>s+v,0)
      const sum=new Float64Array(d)
      for(const [i,v] of values.entries())for(let j=0;j<d;j++)sum[j]+=v[j]*a[i]/total
      const update=mix(sum)
      for(let j=0;j<d;j++)s[j]+=update[j]
    }
    return s.map(Math.tanh)
  }
  return history=>{
    let s
    if(temporal){
      const h=new Float64Array(d)
      for(const frame of history){
        s=encode(frame)
        const a=ih(s),b=hh(h)
        for(let j=0;j<d;j++){
          const r=sigmoid(a[j]+b[j]),z=sigmoid(a[j+d]+b[j+d])
          const n=Math.tanh(a[j+2*d]+r*b[j+2*d])
          h[j]=n+z*(h[j]-n)
        }
      }
      for(let j=0;j<d;j++)s[j]+=h[j]
    }else s=encode(history.at(-1))
    const raw=out(s),mean=raw.reduce((a,b)=>a+b,0)/width
    return raw.map(v=>v-mean)
  }
}
export function compile(policy){
  const {mode,table,nets}=policy
  if(!modes.includes(mode))throw Error('Invalid Sextant mode')
  if(mode==='family'){
    if(!Array.isArray(table)||table.length!==4||!table.every(q=>valid(q,width)))
      throw Error('Invalid Sextant lookup')
    return history=>{
      const i=history.at(-1)[0].slice(0,4).indexOf(60)
      if(i<0)throw Error('Missing visual signature')
      return table[i]
    }
  }
  if(!Array.isArray(nets)||nets.length<1||nets.length>8)throw Error('Invalid Sextant ensemble')
  const members=nets.map(net=>expert(net,mode))
  return history=>{
    const result=new Float64Array(width)
    for(const f of members){
      const q=f(history)
      for(let i=0;i<width;i++)result[i]+=q[i]/members.length
    }
    return Array.from(result)
  }
}
export const best=values=>values.indexOf(Math.max(...values))
export function selector(policy){
  const forward=compile(policy)
  return history=>best(forward(history))
}
