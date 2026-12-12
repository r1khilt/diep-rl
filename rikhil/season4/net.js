// A small actor-critic network and the PPO update, in plain JavaScript.
// Two tanh layers feed a policy head and a value head. The policy head can hold
// several independent choices (`groups`), each with its own softmax. An action
// is stored as one mixed-radix code over the groups.
export function layout(inputs, hidden, actions, groups = [actions]) {
  const w1 = 0, b1 = w1 + inputs * hidden, w2 = b1 + hidden, b2 = w2 + hidden * hidden
  const wp = b2 + hidden, bp = wp + hidden * actions, wv = bp + actions, bv = wv + hidden
  return { inputs, hidden, actions, groups, w1, b1, w2, b2, wp, bp, wv, bv, size: bv + 1 }
}

export function init(L, random) {
  const theta = new Float32Array(L.size)
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
  const fill = (from, count, scale) => { for (let i = 0; i < count; i++) theta[from + i] = scale * normal() }
  fill(L.w1, L.inputs * L.hidden, 1 / Math.sqrt(L.inputs))
  fill(L.w2, L.hidden * L.hidden, 1 / Math.sqrt(L.hidden))
  fill(L.wp, L.hidden * L.actions, .01 / Math.sqrt(L.hidden)) // near-uniform first policy
  fill(L.wv, L.hidden, 1 / Math.sqrt(L.hidden))
  return theta
}

export const workspace = L => ({
  h1: new Float64Array(L.hidden), h2: new Float64Array(L.hidden), d1: new Float64Array(L.hidden), d2: new Float64Array(L.hidden),
  logits: new Float64Array(L.actions), pi: new Float64Array(L.actions), g: new Float64Array(L.actions), mark: new Uint8Array(L.actions)
})

// Fills the workspace with activations and action probabilities. Returns value.
export function forward(L, theta, x, at, w) {
  const { inputs, hidden, actions } = L
  for (let j = 0; j < hidden; j++) {
    let sum = theta[L.b1 + j]
    const row = L.w1 + j * inputs
    for (let i = 0; i < inputs; i++) sum += theta[row + i] * x[at + i]
    w.h1[j] = Math.tanh(sum)
  }
  let value = theta[L.bv]
  for (let k = 0; k < hidden; k++) {
    let sum = theta[L.b2 + k]
    const row = L.w2 + k * hidden
    for (let j = 0; j < hidden; j++) sum += theta[row + j] * w.h1[j]
    w.h2[k] = Math.tanh(sum)
    value += theta[L.wv + k] * w.h2[k]
  }
  for (let a = 0; a < actions; a++) {
    let sum = theta[L.bp + a]
    const row = L.wp + a * hidden
    for (let k = 0; k < hidden; k++) sum += theta[row + k] * w.h2[k]
    w.logits[a] = sum
  }
  let from = 0
  for (const size of L.groups) {
    let top = -Infinity, total = 0
    for (let a = from; a < from + size; a++) if (w.logits[a] > top) top = w.logits[a]
    for (let a = from; a < from + size; a++) total += w.pi[a] = Math.exp(w.logits[a] - top)
    for (let a = from; a < from + size; a++) w.pi[a] /= total
    from += size
  }
  return value
}

// After forward(): samples one option per group, or without `random` takes the
// most likely. Returns the action code and its log-probability.
export function choose(L, w, random) {
  let code = 0, scale = 1, logp = 0, from = 0
  for (const size of L.groups) {
    let pick = 0
    if (random) {
      let u = random()
      while (pick < size - 1 && (u -= w.pi[from + pick]) > 0) pick++
    } else for (let a = 1; a < size; a++) if (w.pi[from + a] > w.pi[from + pick]) pick = a
    code += scale * pick
    scale *= size
    logp += Math.log(w.pi[from + pick])
    from += size
  }
  return { code, logp }
}

// Backpropagates d(loss)/d(logits) in w.g and d(loss)/d(value) into `grad`.
// Expects the activations of the same sample from forward().
function backward(L, theta, grad, x, at, dv, w) {
  const { inputs, hidden, actions } = L, dh2 = w.d2, dh1 = w.d1
  for (let k = 0; k < hidden; k++) dh2[k] = dv * theta[L.wv + k]
  for (let a = 0; a < actions; a++) {
    const g = w.g[a]
    grad[L.bp + a] += g
    const row = L.wp + a * hidden
    for (let k = 0; k < hidden; k++) {
      grad[row + k] += g * w.h2[k]
      dh2[k] += g * theta[row + k]
    }
  }
  grad[L.bv] += dv
  dh1.fill(0)
  for (let k = 0; k < hidden; k++) {
    grad[L.wv + k] += dv * w.h2[k]
    const dz = dh2[k] * (1 - w.h2[k] * w.h2[k])
    grad[L.b2 + k] += dz
    const row = L.w2 + k * hidden
    for (let j = 0; j < hidden; j++) {
      grad[row + j] += dz * w.h1[j]
      dh1[j] += dz * theta[row + j]
    }
  }
  for (let j = 0; j < hidden; j++) {
    const dz = dh1[j] * (1 - w.h1[j] * w.h1[j])
    grad[L.b1 + j] += dz
    const row = L.w1 + j * inputs
    for (let i = 0; i < inputs; i++) grad[row + i] += dz * x[at + i]
  }
}

// Adds the gradient of one sample's PPO loss to `grad` and returns the pieces.
// loss = actor * (-min(ratio*adv, clip(ratio)*adv) - entropy*H) + value*0.5*(v - ret)^2
// actor = 0 trains the value head alone, which is how a cloned policy warms up.
export function accumulate(L, theta, grad, x, at, act, oldLogp, adv, ret, c, w) {
  const v = forward(L, theta, x, at, w), actor = c.actor ?? 1
  let logp = 0, entropy = 0, from = 0, code = act
  w.mark.fill(0)
  for (const size of L.groups) {
    const picked = from + code % size
    code = Math.floor(code / size)
    logp += Math.log(w.pi[picked])
    w.mark[picked] = 1
    let h = 0
    for (let a = from; a < from + size; a++) if (w.pi[a] > 0) h -= w.pi[a] * Math.log(w.pi[a])
    entropy += h
    for (let a = from; a < from + size; a++) w.g[a] = c.entropy * w.pi[a] * (Math.log(Math.max(w.pi[a], 1e-12)) + h)
    from += size
  }
  const ratio = Math.exp(logp - oldLogp), clipped = Math.max(1 - c.clip, Math.min(1 + c.clip, ratio))
  const live = ratio * adv <= clipped * adv
  for (let a = 0; a < L.actions; a++) {
    if (live && actor) w.g[a] -= adv * ratio * (w.mark[a] - w.pi[a])
    w.g[a] *= actor
  }
  backward(L, theta, grad, x, at, c.value * (v - ret), w)
  return { policy: -Math.min(ratio * adv, clipped * adv), value: .5 * (v - ret) ** 2, entropy,
    kl: oldLogp - logp, clipped: ratio !== clipped }
}

export const optimizer = L => ({ m: new Float64Array(L.size), v: new Float64Array(L.size), t: 0 })

// One Adam step from a gradient summed over `count` samples, with norm clipping.
export function step(L, theta, adam, grad, count, c) {
  let norm = 0
  for (let i = 0; i < L.size; i++) { grad[i] /= count; norm += grad[i] * grad[i] }
  const shrink = Math.min(1, c.maxNorm / (Math.sqrt(norm) + 1e-8))
  adam.t++
  const rate = c.rate * Math.sqrt(1 - .999 ** adam.t) / (1 - .9 ** adam.t)
  for (let i = 0; i < L.size; i++) {
    const g = grad[i] * shrink
    adam.m[i] = .9 * adam.m[i] + .1 * g
    adam.v[i] = .999 * adam.v[i] + .001 * g * g
    theta[i] -= rate * adam.m[i] / (Math.sqrt(adam.v[i]) + 1e-8)
  }
}

export function shuffled(n, random) {
  const order = Uint32Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1)), t = order[i]
    order[i] = order[j]; order[j] = t
  }
  return order
}

// Several epochs of clipped PPO over shuffled minibatches, with Adam.
export function update(L, theta, adam, batch, c, random) {
  const n = batch.act.length, w = workspace(L), grad = new Float64Array(L.size)
  const stats = { policy: 0, value: 0, entropy: 0, kl: 0, clipped: 0, samples: 0 }
  for (let epoch = 0; epoch < c.epochs; epoch++) {
    const order = shuffled(n, random)
    for (let start = 0; start < n; start += c.minibatch) {
      const end = Math.min(n, start + c.minibatch)
      grad.fill(0)
      for (let q = start; q < end; q++) {
        const s = order[q]
        const r = accumulate(L, theta, grad, batch.obs, s * L.inputs, batch.act[s], batch.logp[s], batch.adv[s], batch.ret[s], c, w)
        stats.policy += r.policy; stats.value += r.value; stats.entropy += r.entropy; stats.kl += r.kl
        stats.clipped += r.clipped; stats.samples++
      }
      step(L, theta, adam, grad, end - start, c)
    }
  }
  for (const key of ['policy', 'value', 'entropy', 'kl', 'clipped']) stats[key] /= stats.samples
  return stats
}

// Distillation toward measured preferences. `targets` holds, per sample and per
// option, a probability or NaN for options that were never tried. Each group is
// trained on the tried options only, with the policy renormalised over them.
export function distill(L, theta, adam, obs, targets, c, random) {
  const n = targets.length / L.actions, w = workspace(L), grad = new Float64Array(L.size)
  let loss = 0
  for (let epoch = 0; epoch < c.epochs; epoch++) {
    const order = shuffled(n, random)
    loss = 0
    for (let start = 0; start < n; start += c.minibatch) {
      const end = Math.min(n, start + c.minibatch)
      grad.fill(0)
      for (let q = start; q < end; q++) {
        const s = order[q], row = s * L.actions
        forward(L, theta, obs, s * L.inputs, w)
        let from = 0
        for (const size of L.groups) {
          let mass = 0
          for (let a = from; a < from + size; a++) if (!Number.isNaN(targets[row + a])) mass += w.pi[a]
          for (let a = from; a < from + size; a++) {
            const wanted = targets[row + a]
            w.g[a] = Number.isNaN(wanted) ? 0 : w.pi[a] / mass - wanted
            if (wanted > 0) loss -= wanted * Math.log(Math.max(w.pi[a] / mass, 1e-12))
          }
          from += size
        }
        backward(L, theta, grad, obs, s * L.inputs, 0, w)
      }
      step(L, theta, adam, grad, end - start, c)
    }
  }
  return { loss: loss / n }
}

// Regression of the raw policy outputs onto measured values, by squared error.
// `targets` holds a value per option, or NaN where nothing was measured.
export function regress(L, theta, adam, obs, targets, c, random, count = targets.length / L.actions) {
  const w = workspace(L), grad = new Float64Array(L.size)
  let loss = 0
  for (let epoch = 0; epoch < c.epochs; epoch++) {
    const order = shuffled(count, random)
    loss = 0
    for (let start = 0; start < count; start += c.minibatch) {
      const end = Math.min(count, start + c.minibatch)
      grad.fill(0)
      for (let q = start; q < end; q++) {
        const s = order[q], row = s * L.actions
        forward(L, theta, obs, s * L.inputs, w)
        for (let a = 0; a < L.actions; a++) {
          const wanted = targets[row + a]
          w.g[a] = Number.isNaN(wanted) ? 0 : w.logits[a] - wanted
          loss += .5 * w.g[a] ** 2
        }
        backward(L, theta, grad, obs, s * L.inputs, 0, w)
      }
      step(L, theta, adam, grad, end - start, c)
    }
  }
  return { loss: loss / count }
}

// Behaviour cloning: cross-entropy to a teacher's choice in every group.
// Smoothing keeps some probability on every option so self-play can explore.
export function imitate(L, theta, adam, obs, labels, c, random) {
  const n = labels.length, w = workspace(L), grad = new Float64Array(L.size)
  let loss = 0, agree = 0
  for (let epoch = 0; epoch < c.epochs; epoch++) {
    const order = shuffled(n, random)
    loss = agree = 0
    for (let start = 0; start < n; start += c.minibatch) {
      const end = Math.min(n, start + c.minibatch)
      grad.fill(0)
      for (let q = start; q < end; q++) {
        const s = order[q]
        forward(L, theta, obs, s * L.inputs, w)
        let from = 0, code = labels[s], right = 1
        for (const size of L.groups) {
          const label = from + code % size
          code = Math.floor(code / size)
          let top = from
          for (let a = from; a < from + size; a++) {
            const wanted = (a === label ? 1 - c.smoothing : 0) + c.smoothing / size
            w.g[a] = w.pi[a] - wanted
            loss -= wanted * Math.log(Math.max(w.pi[a], 1e-12))
            if (w.pi[a] > w.pi[top]) top = a
          }
          if (top !== label) right = 0
          from += size
        }
        agree += right
        backward(L, theta, grad, obs, s * L.inputs, 0, w)
      }
      step(L, theta, adam, grad, end - start, c)
    }
  }
  return { loss: loss / n, agreement: agree / n }
}
