// Explicit latency challenges. Do not expand the fourteen standard
// settings used by historical panels or expose their labels to a policy.
const pair=(condition,inputTicks,viewTicks=0)=>({condition,transport:{stride:2,inputTicks,viewTicks}})
export const delayed={
  ...Object.fromEntries(Array.from({length:10},(_,i)=>['lag'+(i+1),pair('danny',i+1)])),
  nearOdd:pair('open',0,1),mid:pair('standard',2,3),
  thin:pair('arena',5,2),displaced:pair('arena',1,6),
  longView:pair('open',2,7),nearEven:pair('standard',1,3),
  longEven:pair('arena',3,5),twinDelay:pair('danny',4,4)
}
