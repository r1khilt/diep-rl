// Series 05 viewer. Reads saved JSON only and tolerates files that are not
// written yet, so it works while the overnight runs are still going.
const $ = id => document.getElementById(id)
async function get(file) {
  try {
    const r = await fetch(file + '.json', { cache: 'no-store' })
    if (!r.ok) return null
    const data = await r.json()
    Object.defineProperty(data, 'modified', { value: Date.parse(r.headers.get('last-modified') ?? '') })
    return data
  } catch { return null }
}
const number = n => Math.round(n).toLocaleString('en-US')
const signed = (n, d = 2) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(d)
const row = cells => '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>'
const header = cells => '<thead><tr>' + cells.map(c => '<th>' + c + '</th>').join('') + '</tr></thead>'
const pending = text => '<p class="pending">' + text + '</p>'
const key = items => items.map(([color, label]) => '<span><i style="background:' + color + '"></i>' + label + '</span>').join('')
const tints = { Relay: '#ff9479', Sentry: '#7affbd', Commander: '#b7acfc', Rusher: '#ffd98a', Vanguard: '#7affbd' }
const W = 720, H = 250, left = 44, right = 14, top = 12, bottom = 30
// A line chart of shares between 0 and 1 against a run's step counter.
function chart(steps, lines, dots, label) {
  const x = i => left + (W - left - right) * (steps.length > 1 ? i / (steps.length - 1) : .5), y = v => top + (H - top - bottom) * (1 - v)
  const grid = [0, .25, .5, .75, 1].map(v => '<line x1="' + left + '" x2="' + (W - right) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#1f3f46"/><text x="' + (left - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(100 * v) + '%</text>').join('')
  const marks = [...new Set([0, Math.floor((steps.length - 1) / 2), steps.length - 1])].map(i => '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + steps[i] + '</text>').join('')
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + label + '" font-size="12" fill="#8fa9a3" font-family="ui-monospace,Menlo,monospace">' + grid + marks +
    lines.map(([values, color, width = 2.2]) => '<polyline points="' + values.map((v, i) => v === null ? null : x(i).toFixed(1) + ',' + y(v).toFixed(1)).filter(Boolean).join(' ') + '" fill="none" stroke="' + color + '" stroke-width="' + width + '" stroke-linejoin="round"/>').join('') +
    dots.map(([i, v, color, title]) => '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="3.6" fill="' + color + '" stroke="#0f292f" stroke-width="1.4"><title>' + title + '</title></circle>').join('') + '</svg>'
}
const share = t => t.win / (t.win + t.loss + t.draw)
const live = d => Date.now() - d.modified < 240000

async function evolution() {
  const d = await get('vanguard-log')
  if (!d?.history.length) { $('evoCurve').innerHTML = pending('The evolution log is not written yet.'); return false }
  const h = d.history
  $('evoTag').innerHTML = live(d) ? '<span class="live">● Live</span> · League evolution' : 'League evolution · run finished or paused'
  $('evoClock').textContent = 'Generation ' + d.generation + ' · ' + (d.seconds / 3600).toFixed(1) + ' h'
  const rolling = field => h.map((_, i) => {
    const rows = h.slice(Math.max(0, i - 4), i + 1)
    let wins = 0, games = 0
    for (const r of rows) for (const t of Object.values(r.versus)) { wins += t[field]; games += t.win + t.loss + t.draw }
    return games ? wins / games : null
  })
  const dots = h.flatMap((r, i) => Object.entries(r.monitor ?? {}).map(([name, t]) => [i, share(t), tints[name], 'Generation ' + r.generation + ' vs ' + name + ': ' + t.win + ' wins, ' + t.loss + ' losses, ' + t.draw + ' draws']))
  $('evoCurve').innerHTML = chart(h.map(r => r.generation), [[rolling('loss'), '#ff9479'], [rolling('win'), '#7affbd']], dots, 'Share of league games the current champion won and lost, by generation')
  $('evoKey').innerHTML = key([['#7affbd', 'Champion wins vs the league'], ['#ff9479', 'Champion losses'], ...Object.entries(tints).slice(0, 4).map(([n, c]) => [c, 'Check vs ' + n])]) + '<span>5-generation average · x axis is the generation</span>'
  const recent = h.slice(-10), names = [...new Set(recent.flatMap(r => Object.keys(r.versus)))]
  $('evoLeague').innerHTML = header(['Champion vs, last ' + recent.length + ' generations', 'Wins', 'Losses', 'Draws']) + names.map(name =>
    row([name.replace('fame ', 'Its champion at generation '), ...['win', 'loss', 'draw'].map(f => recent.reduce((t, r) => t + (r.versus[name]?.[f] ?? 0), 0))])).join('')
  $('evoFacts').innerHTML = '<b>' + number(d.games) + '</b> games and <b>' + number(d.ticks) + '</b> ticks in <b>' + (d.seconds / 3600).toFixed(1) + '</b> hours. ' + d.fame.length + ' earlier champions joined the league. Largest moves, as a share of each allowed range:'
  const moved = d.space.map((s, i) => ({ ...s, from: h.length ? d.start?.[i] : null, to: d.mean[i] })).map((s, i) => ({ ...s, shift: (d.mean[i] - (d.start?.[i] ?? d.mean[i])) / (s.hi - s.lo) }))
  $('drift').innerHTML = d.start ? header(['Parameter', 'Start', 'Now', 'Shift']) + moved.sort((a, b) => Math.abs(b.shift) - Math.abs(a.shift)).slice(0, 10).map(s =>
    row([s.path.replace('vanguard.', '').replace('farm.', 'farm · ').replace(/tiers\.(\d)\./, (_, t) => ['Basic', 'Twin', 'Triple Shot', 'Penta Shot'][t] + ' · '), (+s.from.toPrecision(3)), (+s.to.toPrecision(3)),
      '<span class="bar" style="width:' + Math.round(120 * Math.abs(s.shift)) + 'px;background:' + (s.shift > 0 ? '#308463' : '#d9694a') + '"></span> ' + signed(100 * s.shift, 0) + '%'])).join('') : ''
  return live(d)
}
const skillColors = ['#7affbd', '#9fb8c4', '#ffd98a', '#ff9479', '#f4b6e2'], skillNames = ['farm', 'avoid', 'kite', 'fight', 'rush']
async function captain() {
  const d = await get('captain-log')
  if (!d?.history.length) { $('capCurve').innerHTML = pending('Captain has not written a log yet.'); return false }
  const h = d.history, checks = h.map((r, i) => [i, r]).filter(([, r]) => r.monitor)
  $('capTag').innerHTML = live(d) ? '<span class="live">● Live</span> · PPO self-play · Full games' : 'PPO self-play · Full games · run finished or paused'
  $('capClock').textContent = 'Iteration ' + d.iteration + ' · ' + (d.seconds / 3600).toFixed(1) + ' h'
  const series = (name, field) => h.map((r, i) => { const near = checks.filter(([k]) => k <= i).at(-1); return near ? near[1].monitor[name][field] / 16 : null })
  $('capCurve').innerHTML = chart(h.map(r => r.iteration), [[series('Vanguard', 'loss'), '#ff9479', 1.6], [series('Vanguard', 'win'), '#7affbd'], [series('Commander', 'win'), '#b7acfc', 1.6], [series('Rusher', 'win'), '#ffd98a', 1.6]], [], 'Share of 16 check games Captain won, by iteration')
  $('capKey').innerHTML = key([['#7affbd', 'Wins vs the evolved rules it was cloned from'], ['#ff9479', 'Losses vs the evolved rules'], ['#b7acfc', 'Wins vs Commander'], ['#ffd98a', 'Wins vs Rusher']]) + '<span>16 greedy games each, every 10 iterations, training seeds</span>'
  const band = (W - left - right) / h.length
  $('capMix').innerHTML = '<svg viewBox="0 0 ' + W + ' 96" role="img" aria-label="Share of decisions given to each skill, by iteration">' + h.map((r, i) => {
    let base = 0
    return r.usage[0].map((v, k) => { const rect = '<rect x="' + (left + i * band).toFixed(1) + '" y="' + (base * 88).toFixed(1) + '" width="' + Math.max(.6, band + .3).toFixed(1) + '" height="' + (v * 88).toFixed(1) + '" fill="' + skillColors[k] + '"/>'; base += v; return rect }).join('')
  }).join('') + '</svg>'
  $('capMixKey').innerHTML = key(skillNames.map((n, k) => [skillColors[k], n + ' ' + Math.round(100 * h.at(-1).usage[0][k]) + '%']))
  $('capFacts').innerHTML = 'Cloned from <b>' + number(d.clone.decisions) + '</b> decisions of the evolved rules with ' + (100 * d.clone.agreement).toFixed(1) + '% agreement, then <b>' + number(d.games) + '</b> full games in ' + (d.seconds / 3600).toFixed(1) + ' hours. Policy entropy ' + h.at(-1).entropy.toFixed(2) + ' of ' + Math.log(5).toFixed(2) + '.'
  return live(d)
}
const [pi, signal, ppo] = await Promise.all([get('gunner-pi'), get('gunner-signal'), get('gunner-log')])
const wld = t => t.win + '–' + t.loss + '–' + t.draw
// Holding a choice made the clone start below the scripted fighter. Say only what the checks show.
const slow = checks => {
  if (checks.length < 2) return '—'
  const net = r => r.monitor.Vanguard.win - r.monitor.Vanguard.loss, late = checks.slice(-3).reduce((t, r) => t + net(r), 0) / Math.min(3, checks.length)
  return 'Started below the scripted fighter. ' + (late > 2 ? 'Its last checks are ahead, by a margin 32 duels cannot confirm' : late > net(checks[0]) + 4 ? 'Drifted back to about level, which 32 duels cannot confirm either way' : 'No clear change')
}
if (pi) {
  const rounds = pi.history, ppoChecks = ppo?.history.filter(r => r.monitor) ?? []
  $('rlTable').innerHTML = header(['Attempt', 'Check duels vs the scripted fighter', 'Outcome']) + [
    ['PPO self-play, a choice every 2 ticks', '9–2–21, then 6–4–22 after 81 iterations', 'No change beyond noise'],
    ['PPO self-play, a choice every 6 ticks', ppoChecks.length ? wld(ppoChecks[0].monitor.Vanguard) + ', then ' + wld(ppoChecks.at(-1).monitor.Vanguard) + ' after ' + ppo.iteration + ' iterations' : '—', slow(ppoChecks)],
    ['Paired rollouts, train toward the measured best', rounds.map(r => wld(r.check.Vanguard)).join(' → '), 'Worse every round']
  ].map(row).join('')
  $('rlVerdict').innerHTML = signal ? '<b>Why.</b> In ' + number(signal.moments) + ' recorded fight moments, each alternative was replayed from the identical state. A network fitted to predict the measured gain of each option correlated ' + signal.correlation.toFixed(2) +
    ' with reality on held-out moments and ordered pairs of options correctly ' + (100 * signal.agreement).toFixed(1) + '% of the time, against 50% for a coin. One choice shifts the next 3.6 seconds by about 0.01 of a health bar while the spread is ' + signal.noise.toFixed(2) +
    '. The scripted aim was the best aim option on average. Gunner is not part of any candidate.' : ''
}
let running = (await Promise.all([evolution(), captain()])).some(Boolean)
$('status').textContent = (running ? '● TRAINING' : '● LOCAL') + '  /  SERIES 05'
setInterval(async () => { if (running) running = (await Promise.all([evolution(), captain()])).some(Boolean) }, 20000)

const stages = { final: await get('series5-final'), verify: await get('series5-verify'), selection: await get('series5-selection'), confirm: await get('series5-confirm'), confirm2: await get('series5-confirm2') }
const interval = s => signed(s.mean) + ' <span style="color:#7b8f8b">[' + signed(s.low) + ', ' + signed(s.high) + ']</span>'
function results() {
  const mode = $('resultMode').value, d = stages[mode]
  $('pairedNote').innerHTML = ''
  if (!d) { $('resultNote').innerHTML = pending('This stage has not been run yet. Candidates are frozen before any of these seeds are played.'); $('resultTable').innerHTML = ''; return }
  const seeds = new Set(d.records.map(r => r.seed)).size
  if (mode === 'selection') {
    $('resultNote').textContent = d.records.length + ' games on ' + seeds + ' selection seeds (95001+), small map, half with lag. Every candidate plays Relay, Sentry, Rusher and Commander from both seats. The top row went forward.'
    $('resultTable').innerHTML = header(['Candidate', 'Wins', 'Losses', 'Draws', 'vs Relay', 'vs Sentry', 'vs Rusher', 'vs Commander', 'Selection score']) + d.ranking.map((r, i) =>
      row([(i ? '' : '<b>') + r.player + (i ? '' : '</b>'), r.win, r.loss, r.draw, ...r.versus.map(v => signed(v)), r.score.toFixed(3)])).join('')
    return
  }
  const labels = { small: 'Small map', full: 'Full map', 'small direct': 'Small · head to head', 'full direct': 'Full · head to head', direct: 'Small · head to head', 'direct full': 'Full · head to head', reference: 'Small · reference', unseen: 'Unseen opponents', siblings: 'Sibling players', 'full farming': 'Full map · farming variant' }
  $('resultNote').textContent = mode === 'final'
    ? d.records.length + ' games on ' + seeds + ' fresh seeds (96001+). ' + d.challenger + ' and ' + d.incumbent + ' each play the same opponents on the same seeds, then each other.'
    : mode === 'confirm' ? d.records.length + ' games on ' + seeds + ' new seeds (99001+). Verification hinted that the learned gate, Captain, was stronger than Vanguard. This stage tested that under a rule written before its seeds were played.'
    : mode === 'confirm2' ? d.records.length + ' games on ' + seeds + ' new seeds (100001+). The first Captain was weaker on the full map, having trained only on the small one. Captain2 was retrained on Vanguard’s own skills with larger maps and judged by the same rule.'
    : d.records.length + ' games on ' + seeds + ' further seeds (97001+) that nothing was chosen on. Charger, Sniper and Hunter are opponents nothing trained against. Learned and LearnedOnPick are the learned gate on two skill sets. Farmer is Vanguard with the faster full-map farming numbers.'
  $('resultTable').innerHTML = header(['Panel', 'Player', 'Opponent', 'W', 'L', 'D', 'Score per seed', 'First to 1k XP', 'XP margin', 'Penta Shot', 'Time limits']) +
    d.summary.map(s => row([labels[s.panel] ?? s.panel, '<b style="color:' + (['Commander', 'Relay'].includes(s.player) ? '#aa4429' : '#057257') + '">' + s.player + '</b>', s.opponent, s.win, s.loss, s.draw,
      interval(s.score), s.first1000 + '/' + s.games, signed(s.margin, 0), s.penta + '/' + s.games, s.timeout + '/' + s.games])).join('')
  if (mode === 'final' || mode.startsWith('confirm')) $('pairedNote').innerHTML = d.paired.map(p => '<b>' + labels[p.panel] + '.</b> ' + d.challenger + ' minus ' + d.incumbent + ' against the same opponents on ' + p.result.seeds + ' seeds · ' + interval(p.result) + ' · head to head ' + interval(p.direct)).join('<br>') +
    '<br><span class="verdict ' + (d.promote ? 'green' : 'bad') + '">' + (d.promote ? d.challenger + ' cleared the bar set beforehand.' : d.challenger + ' did not clear the bar set beforehand. ' + d.incumbent + ' stays the pick.') + '</span> <span style="color:#7b8f8b">Rule · ' + d.rule + '</span>'
}
$('resultMode').onchange = results
results()

const manifest = await get('series5'), final = stages.final, log = await get('vanguard-log')
const direct = final?.summary.find(s => s.panel === 'small direct')
$('stats').innerHTML = [
  [final ? final.challenger + ' vs ' + final.incumbent : 'Head to head', direct ? direct.win + '–' + direct.loss + '–' + direct.draw : '—', direct ? 'Small map · ' + direct.games + ' final games · W–L–D' : 'Final comparison pending'],
  ['Paired gain', final ? signed(final.paired[0].result.mean) : '—', final ? 'Score per seed vs same opponents · small map' : 'Needs the final panel'],
  ['Overnight games', manifest ? number(manifest.games) : log ? number(log.games) + '+' : '—', manifest ? number(manifest.ticks / 1e6) + ' million ticks simulated' : 'Still running'],
  ['Verdict', final ? (final.promote ? 'Promoted' : 'Not promoted') : 'Pending', manifest?.verdict ?? 'Decided on fresh seeds only']
].map(([k, v, s]) => '<div><small>' + k + '</small><b>' + v + '</b><p>' + s + '</p></div>').join('')
if (manifest?.film) { $('filmMeta').textContent = manifest.film.meta; $('filmNote').textContent = manifest.film.note }
$('story').innerHTML = (manifest?.story ?? ['The overnight runs are still going. This page updates as they write their logs.']).map(t => '<li>' + t + '</li>').join('')
$('caveats').innerHTML = (manifest?.caveats ?? ['Nothing on this page is a result until the fresh-seed stages have run.']).map(t => '<li>' + t + '</li>').join('')
