// A small, explicit grammar for early-game decisions. The gate switches back
// to Relay after the Triple Shot upgrade. No hidden enemy or shape IDs.
export function chooseRoute(program, f, original, enemy) {
  const {harvest, contact, travel} = program
  let target = original
  if (harvest !== 'relay') {
    const food = f.entities.filter(o => o.color >= 7 && o.color <= 11)
    let best = -Infinity
    for (const o of food) {
      const d = Math.max(1, Math.hypot(o.x,o.y))
      // Favor short trips and clear groups along one heading.
      const worth = s => s.color===10 ? 3 : s.color===9 ? 1.65 : 1
      let utility = worth(o)
      if (o.color===11 && d<220) utility+=4
      if (harvest === 'sweep') for (const q of food) {
        if (q===o) continue
        const along = (q.x*o.x + q.y*o.y)/d
        const across = Math.abs(q.x*o.y-q.y*o.x)/d
        if (along>0 && along<d+280 && across<q.radius+10) utility+=.55*worth(q)
      }
      if (harvest==='race' && enemy) {
        const rival = Math.hypot(o.x-enemy.x,o.y-enemy.y)
        if (rival+70<d) utility*=.3
        else if (rival<d+200) utility*=2
      }
      const value=utility/(d+65)
      if(value>best) {best=value;target={...o,d}}
    }
  }
  const distance=enemy?Math.hypot(enemy.x,enemy.y):Infinity
  const gather = contact==='gather' && target && distance>360 && f.healthFraction>.6
  const pursue = travel==='follow' && target && target.d>170
  return {target,gather,pursue}
}
