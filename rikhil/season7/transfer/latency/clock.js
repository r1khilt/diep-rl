import {shot} from '../../phase/lock.js'

const launch=[0,3,6,8,11,14]
const diff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
// The first regular volley locates the observed center in a 16-tick
// cycle. Its elapsed time since the first fire request also provides a
// prior on time from an action to a visible emission. Refine this under
// irregular delivery using the most recent commanded world targets.
export function clock(){
  const history=[],votes=new Float64Array(11),phases=new Float64Array(16)
  let offset,prior,irregular=false,half=true,prev,clean=false
  const observe=(t,x,y,row)=>{
    if(prev!==undefined){
      if(t-prev!==2)half=false
      if(t-prev!==1)irregular=true
    }
    prev=t
    const pellet=shot(row)
    if(pellet){
      const phase=(t+16-launch[pellet.group])%16
      phases[phase]+=pellet.group?1:4
      if(offset===undefined||phases[phase]>phases[offset])offset=phase
      if(t===2&&pellet.group===0)clean=true
      if(phase>=2&&phase<=10&&prior===undefined)prior=phase
      // A center or a narrow pair gives a more precise firing axis
      // than the near-opposite directions of the last wing group.
      if(pellet.group<=3){
        let total=0
        const matches=[]
        for(const h of history){
          const d=t-h.t
          if(d<2||d>10)continue
          const error=diff(pellet.angle,Math.atan2(h.y-y,h.x-x))
          const weight=Math.max(0,1-(error/.22)**2)
          if(weight){matches.push([d,weight]);total+=weight}
        }
        for(let j=2;j<=10;j++)votes[j]*=.95
        for(const [d,w] of matches)votes[d]+=w/total
      }
    }
    if(offset===undefined||!prior||clean&&!irregular)return
    if(prior<5&&(!irregular||half))return
    let delay=prior
    if(irregular&&!half){
      let sum=2,weighted=prior+6
      for(let j=2;j<=10;j++){weighted+=votes[j]*j;sum+=votes[j]}
      delay=weighted/sum
    }
    return {delay,offset}
  }
  const remember=(t,x,y,action)=>{
    if(action.fire)history.unshift({t,x:x+action.aimX*960,y:y+action.aimY*540})
    if(history.length>11)history.pop()
    return action
  }
  return {observe,remember}
}

export function nextGroup(t,offset,delay){
  const phase=(t+Math.round(delay)-offset+16)%16
  let best=Math.min(phase,16-phase),group=0
  for(let i=1;i<6;i++){
    const d=Math.abs(phase-launch[i])
    if(d<best){best=d;group=i}
  }
  return group
}
