// Is there a learnable signal in Gunner's paired-rollout data? Fits a network to
// predict each tried option's measured gain on 80% of the recorded fight
// moments and scores it on the rest. Reads runs/s5/iterate.json. No simulation.
// node season5/signal.js
import { readFileSync, writeFileSync } from 'node:fs'
import { rng } from '../sim/engine.js'
import { init, optimizer, regress, forward, workspace } from '../season4/net.js'
import { shape, inputs, moves, aims } from './gunner.js'

const here = name => new URL('../' + name, import.meta.url)
const state = JSON.parse(readFileSync(here('runs/s5/iterate.json'))), log = JSON.parse(readFileSync(here('dashboard/gunner-pi.json')))
const L = shape(64), A = moves + aims, heat = log.config.heat
const n = state.data.targets.length / A, obs = Float32Array.from(state.data.obs), gains = new Float32Array(n * A).fill(NaN)
const heads = [[0, moves], [moves, aims]]
// The saved targets are a softmax of the gains, so each tried option's gain
// relative to the mean of the tried options can be recovered exactly.
for (let s = 0; s < n; s++) for (const [from, size] of heads) {
  const tried = []
  for (let a = from; a < from + size; a++) { const p = state.data.targets[s * A + a]; if (p !== null && !Number.isNaN(p)) tried.push([a, heat * Math.log(Math.max(p, 1e-30))]) }
  const mean = tried.reduce((t, [, v]) => t + v, 0) / (tried.length || 1)
  for (const [a, v] of tried) gains[s * A + a] = v - mean
}
const split = Math.floor(.8 * n), theta = init(L, rng(21)), w = workspace(L)
regress(L, theta, optimizer(L), obs, gains, { epochs: 8, minibatch: 256, rate: 5e-4, maxNorm: 5 }, rng(3), split)
let sxy = 0, sxx = 0, syy = 0, count = 0, agree = 0, pairs = 0
for (let s = split; s < n; s++) {
  forward(L, theta, obs, s * inputs, w)
  for (const [from, size] of heads) {
    const tried = []
    for (let a = from; a < from + size; a++) if (!Number.isNaN(gains[s * A + a])) tried.push(a)
    for (const a of tried) { const x = w.logits[a], y = gains[s * A + a]; sxy += x * y; sxx += x * x; syy += y * y; count++ }
    // Among pairs of tried options that measured differently, is the predicted order right?
    for (let i = 0; i < tried.length; i++) for (let j = i + 1; j < tried.length; j++) {
      const dy = gains[s * A + tried[i]] - gains[s * A + tried[j]], dx = w.logits[tried[i]] - w.logits[tried[j]]
      if (Math.abs(dy) > .02) { pairs++; agree += dx * dy > 0 }
    }
  }
}
const sum = Array(A).fill(0), tries = Array(A).fill(0)
for (let i = 0; i < n * A; i++) if (!Number.isNaN(gains[i])) { sum[i % A] += gains[i]; tries[i % A]++ }
const report = { moments: n, heldOut: n - split, correlation: sxy / Math.sqrt(sxx * syy), agreement: agree / pairs, pairs,
  noise: Math.sqrt(syy / count), predicted: Math.sqrt(sxx / count), meanGain: sum.map((v, k) => v / tries[k]), tries, moves, aims }
writeFileSync(here('dashboard/gunner-signal.json'), JSON.stringify(report))
console.log('moments', n, '· held out', n - split, '· correlation', report.correlation.toFixed(3), '· pair order agreement', (100 * report.agreement).toFixed(1) + '% of', pairs,
  '· spread of measured gains', report.noise.toFixed(3), '· mean gain by aim', report.meanGain.slice(moves).map(v => v.toFixed(3)).join(' '))
