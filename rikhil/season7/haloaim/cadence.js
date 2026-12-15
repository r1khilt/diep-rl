// A strict every-other-tick feed keeps Facets. Once any other positive
// gap arrives, permanently release the hold. No profile metadata.
export function everyOther(){
 let prior,hold=true
 return tick=>{
   if(prior!==undefined&&tick>prior&&tick-prior!==2)hold=false
   prior=tick
   return hold
 }
}
