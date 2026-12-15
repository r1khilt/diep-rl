// Construct a fresh link each round. Encode the action now, on the
// visible camera frame. Delay delivery of the bytes, never the aim origin.
export function cameraLink(stride,delay,drop){
  if((drop!==undefined&&typeof drop!=='function')||!Number.isSafeInteger(stride)||stride<1||!Number.isSafeInteger(delay)||delay<0)
    throw RangeError('Invalid camera timing')
  const queued=[]
  let previous=-1
  return (tick,capture,send)=>{
    if(!Number.isSafeInteger(tick)||tick<=previous)throw Error('Expected a new tick')
    previous=tick
    // Skipping an observation never cancels a command already due.
    if(!drop?.(tick)&&tick%stride===0)queued.push({due:tick+delay,packets:capture()})
    while(queued.length&&queued[0].due<=tick){
      for(const bytes of queued.shift().packets)send(bytes)
    }
  }
}
