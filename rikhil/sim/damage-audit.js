// Optional evaluator. Attributes every health loss of the two players to the
// opponent, a polygon or a crasher. Privileged: never pass to a policy.
// Detach before returning a pooled engine, including when a rollout throws.
export function watchDamage({Shape, Crasher}, cameras, now) {
  const bodies = cameras.map(c => c.player)
  const totals = bodies.map(() => ({
    enemy: 0, shape: 0, crasher: 0, other: 0,
    firstEnemy: null, lastEnemy: null, lastHit: null, cause: null
  }))
  bodies.forEach((body, i) => {
    if (Object.hasOwn(body, 'receiveDamage')) throw Error('Duplicate damage audit')
    const receive = body.receiveDamage
    body.receiveDamage = function(source, amount) {
      const before = this.healthData.values.health
      const result = receive.call(this, source, amount)
      const lost = before - this.healthData.values.health
      if (lost > 0) {
        const from = bodies.includes(source) ? source : source.relationsData.values.owner
        const kind = bodies.includes(from) && from !== this ? 'enemy' :
          source instanceof Crasher ? 'crasher' : source instanceof Shape ? 'shape' : 'other'
        const t = totals[i]
        t[kind] += lost
        t.lastHit = now()
        if (kind === 'enemy') { t.firstEnemy ??= now(); t.lastEnemy = now() }
        if (this.healthData.values.health <= 0) t.cause = kind
      }
      return result
    }
  })
  return () => {
    bodies.forEach(body => { delete body.receiveDamage })
    return totals
  }
}
