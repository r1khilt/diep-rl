// Keep the deployment path independent of research rosters and outcomes.
import {delayedPilot} from '../tern/index.js'

export function changeTracking(root,override){
  const pilot=root?.pilot,ballast=pilot?.ballast,old=ballast?.pilot
  if(!root?.arc||!old?.haloaim?.cadence||root.build?.tank!==42||root.petrel)
    throw Error('Expected Vortex with its cadence guard')
  const inner={...old,haloaim:{...old.haloaim,...override}}
  return {...root,pilot:{...pilot,ballast:{...ballast,pilot:inner}}}
}
export function cirrus(vortex){
  return delayedPilot(changeTracking(vortex,{cadence:false}),'Early')
}
