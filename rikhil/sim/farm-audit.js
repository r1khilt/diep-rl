// Optional evaluator. An engine factory runs one game at a time. Restore the
// hooks before returning a pooled engine, including when a rollout throws.
export function watchFarm({Shape, Crasher}, cameras, now) {
  const bodies = cameras.map(c => c.player)
  const hits = new WeakMap()
  const totals = bodies.map(() => ({
    polygons: 0, polygonXP: 0, shared: 0, sharedXP: 0, crasherXP: 0, otherXP: 0,
    first1000: null, first5000: null
  }))
  const proto = Shape.prototype
  if (Object.hasOwn(proto, 'receiveDamage')) throw Error('Unexpected shape override or duplicate audit')
  const receive = proto.receiveDamage
  proto.receiveDamage = function(source, amount) {
    if (amount > 0 && this.healthData.values.health > .0001) {
      const seat = bodies.indexOf(bodies.includes(source) ? source : source.relationsData.values.owner)
      if (seat >= 0) hits.set(this, (hits.get(this) ?? 0) | (1 << seat))
    }
    return receive.call(this, source, amount)
  }
  const originals = bodies.map(body => body.onKill)
  bodies.forEach((body, i) => {
    body.onKill = function(victim, source) {
      const before = cameras[i].score
      const result = originals[i].call(this, victim, source)
      const xp = cameras[i].score - before
      const t = totals[i]
      if (victim instanceof Crasher) t.crasherXP += xp
      else if (victim instanceof Shape && xp > 0) {
        t.polygons++
        t.polygonXP += xp
        if (hits.get(victim) === 3) {
          t.shared++
          t.sharedXP += xp
        }
        if (t.polygonXP >= 1000) t.first1000 ??= now()
        if (t.polygonXP >= 5000) t.first5000 ??= now()
      } else t.otherXP += xp
      return result
    }
  })
  return () => {
    delete proto.receiveDamage
    bodies.forEach(body => { delete body.onKill })
    return totals
  }
}
