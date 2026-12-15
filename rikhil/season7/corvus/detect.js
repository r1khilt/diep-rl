import {detector, observe} from '../tack/detect.js'

// Tack's directed detector requires two distinct pair widths launched
// toward us. Keep that evidence for the duel even if the body leaves view.
export function createPentaDetector(){
  const match=detector({span:24,pair:true,inward:true})
  let locked=false, last=-Infinity
  return frame=>{
    if(!locked&&frame?.alive&&frame.tick>last){
      last=frame.tick
      locked=match(last,observe(frame,true))
    }
    return locked
  }
}
