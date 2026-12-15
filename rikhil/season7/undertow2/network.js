const sigmoid=x=>1/(1+Math.exp(-x))
function linear(weights,bias){
 const width=weights[0].length,size=bias.length,buffer=Float64Array.from(weights.flat())
 const result=new Float64Array(size)
 return (x,tanh=false)=>{
   if(x.length!==width)throw Error('Unexpected network input width')
   let at=0
   for(let i=0;i<size;i++){
     let v=bias[i]
     for(let j=0;j<width;j++)v+=buffer[at++]*x[j]
     result[i]=tanh?Math.tanh(v):v
   }
   return result
 }
}
export function compile(p){
 const layer=k=>linear(p[k+'.weight'],p[k+'.bias'])
 const item=layer('item'),query=layer('query'),head=layer('head')
 const input=linear(p['rnn.weight_ih_l0'],p['rnn.bias_ih_l0'])
 const recur=linear(p['rnn.weight_hh_l0'],p['rnn.bias_hh_l0'])
 const state=new Float64Array(32),context=new Float64Array(36),residual=new Float64Array(56)
 return ({h,tokens})=>{
   context.fill(0);context.set(h)
   if(tokens.length){
     const q=query(h,true)
     let total=0
     for(const t of tokens){
       const e=item(t,true)
       let dot=0
       for(let i=0;i<12;i++)dot+=q[i]*e[i]
       const mass=Math.exp(dot*.5);total+=mass
       for(let i=0;i<12;i++)context[24+i]+=e[i]*mass
     }
     for(let i=24;i<36;i++)context[i]/=total
   }
   const a=input(context),b=recur(state)
   for(let i=0;i<32;i++){
     const r=sigmoid(a[i]+b[i]),gate=sigmoid(a[i+32]+b[i+32])
     const value=Math.tanh(a[i+64]+r*b[i+64])
     state[i]=gate*state[i]+(1-gate)*value
   }
   residual.set(h);residual.set(state,24)
   return head(residual)
 }
}
export function position(s,prediction,time){
 const j=Math.min(4,Math.max(0,Math.floor(time/12))),u=Math.min(1,Math.max(0,time/12-j))
 const coord=(base,i)=>Math.min(s.edge,Math.max(-s.edge,base+180*((1-u)*prediction[2*j+i]+u*prediction[2*j+i+2])))
 return {x:coord(s.a,0),y:coord(s.b,1)}
}
