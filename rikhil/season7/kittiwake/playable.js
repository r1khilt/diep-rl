import {createKittiwake} from './index.js'
import model from './strict.json' with {type:'json'}

// Wrap the deployed Rapid5 controller once per match.
export function createPlayable(side,rapid5){
 if(!Number.isFinite(side)||side<=0||typeof rapid5!=='function')throw TypeError('Expected arena side and a fresh Rapid5 controller')
 return createKittiwake(model,side,rapid5)
}
