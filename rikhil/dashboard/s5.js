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
    row([s.path.replace('vanguard.', '').replace('tiers.0.', 'Basic · ').replace('tiers.1.', 'Twin · ').replace('farm.', 'farm · '), (+s.from.toPrecision(3)), (+s.to.toPrecision(3)),
      '<span class="bar" style="width:' + Math.round(120 * Math.abs(s.shift)) + 'px;background:' + (s.shift > 0 ? '#308463' : '#d9694a') + '"></span> ' + signed(100 * s.shift, 0) + '%'])).join('') : ''
  return live(d)
}
async function gunner() {
  const d = await get('gunner-log')
  if (!d?.history.length) { $('gunCurve').innerHTML = pending('Gunner has not written a log yet.'); return false }
  const h = d.history, checks = h.map((r, i) => [i, r]).filter(([, r]) => r.monitor)
  $('gunTag').innerHTML = live(d) ? '<span class="live">● Live</span> · PPO self-play · Lab duels' : 'PPO self-play · Lab duels · run finished or paused'
  $('gunClock').textContent = 'Iteration ' + d.iteration + ' · ' + (d.seconds / 3600).toFixed(1) + ' h'
  const series = (name, field) => h.map((r, i) => { const near = checks.filter(([k]) => k <= i).at(-1); return near ? near[1].monitor[name][field] / 32 : null })
  $('gunCurve').innerHTML = chart(h.map(r => r.iteration), [[series('Vanguard', 'loss'), '#ff9479', 1.6], [series('Vanguard', 'win'), '#7affbd'], [series('Relay', 'win'), '#b7acfc', 1.6]], [], 'Share of 32 even-level check duels Gunner won and lost, by iteration')
  $('gunKey').innerHTML = key([['#7affbd', 'Wins vs the scripted fighter it was cloned from'], ['#ff9479', 'Losses vs the scripted fighter'], ['#b7acfc', 'Wins vs Relay']]) + '<span>32 greedy duels at levels 8, 16, 25 and 37, every 10 iterations</span>'
  const names = ['scripted aim', 'straight at rival', 'lead 35%', 'lead 70%', 'full lead', 'at a bullet'], colors = ['#7affbd', '#9fb8c4', '#ffd98a', '#ff9479', '#f4b6e2', '#b7acfc']
  const band = (W - left - right) / h.length
  $('aimMix').innerHTML = '<svg viewBox="0 0 ' + W + ' 96" role="img" aria-label="Share of decisions given to each aim choice, by iteration">' + h.map((r, i) => {
    let base = 0
    return (r.aims ?? r.usage[1]).map((v, k) => { const rect = '<rect x="' + (left + i * band).toFixed(1) + '" y="' + (base * 88).toFixed(1) + '" width="' + Math.max(.6, band + .3).toFixed(1) + '" height="' + (v * 88).toFixed(1) + '" fill="' + colors[k] + '"/>'; base += v; return rect }).join('')
  }).join('') + '</svg>'
  $('aimKey').innerHTML = key(names.map((n, k) => [colors[k], n + ' ' + Math.round(100 * (h.at(-1).aims ?? h.at(-1).usage[1])[k]) + '%']))
  $('gunFacts').innerHTML = 'Cloned from <b>' + number(d.clone.decisions) + '</b> scripted decisions with ' + (100 * d.clone.agreement).toFixed(1) + '% agreement, then <b>' + number(d.games) + '</b> duels and <b>' + number(h.reduce((s, r) => s + r.samples, 0)) + '</b> learner decisions in ' + (d.seconds / 3600).toFixed(1) + ' hours.'
  const recent = h.slice(-30), sum = (id, f) => recent.reduce((s, r) => s + (r.tally[id]?.[f] ?? 0), 0)
  $('gunTable').innerHTML = header(['Last ' + recent.length + ' iterations, sampled play', 'Wins', 'Losses', 'Draws']) + [...d.opponents, 'self'].map(id =>
    row([id === 'self' ? 'Itself' : id === 'Vanguard' ? 'Scripted fighter' : id, sum(id, 'win'), sum(id, 'loss'), sum(id, 'draw')])).join('')
  return live(d)
}
let running = (await Promise.all([evolution(), gunner()])).some(Boolean)
$('status').textContent = (running ? '● TRAINING' : '● LOCAL') + '  /  SERIES 05'
setInterval(async () => { if (running) running = (await Promise.all([evolution(), gunner()])).some(Boolean) }, 20000)

const stages = { final: await get('series5-final'), verify: await get('series5-verify'), selection: await get('series5-selection') }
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
  const labels = { small: 'Small map', full: 'Full map', 'small direct': 'Small · head to head', 'full direct': 'Full · head to head', direct: 'Small · head to head', 'direct full': 'Full · head to head', reference: 'Small · reference', unseen: 'Unseen opponents', siblings: 'Sibling players' }
  $('resultNote').textContent = mode === 'final'
    ? d.records.length + ' games on ' + seeds + ' fresh seeds (96001+). ' + d.challenger + ' and ' + d.incumbent + ' each play the same opponents on the same seeds, then each other.'
    : d.records.length + ' games on ' + seeds + ' further seeds (97001+) that nothing was chosen on. Charger, Sniper and Hunter are opponents nothing trained against.'
  $('resultTable').innerHTML = header(['Panel', 'Player', 'Opponent', 'W', 'L', 'D', 'Score per seed', 'First to 1k XP', 'XP margin', 'Penta Shot', 'Time limits']) +
    d.summary.map(s => row([labels[s.panel] ?? s.panel, '<b style="color:' + (['Commander', 'Relay'].includes(s.player) ? '#aa4429' : '#057257') + '">' + s.player + '</b>', s.opponent, s.win, s.loss, s.draw,
      interval(s.score), s.first1000 + '/' + s.games, signed(s.margin, 0), s.penta + '/' + s.games, s.timeout + '/' + s.games])).join('')
  if (mode === 'final') $('pairedNote').innerHTML = d.paired.map(p => '<b>' + labels[p.panel] + '.</b> ' + d.challenger + ' minus ' + d.incumbent + ' against the same opponents on ' + p.result.seeds + ' seeds · ' + interval(p.result) + ' · head to head ' + interval(p.direct)).join('<br>') +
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
$('story').innerHTML = (manifest?.story ?? ['The overnight runs are still going. This page updates as they write their logs.']).map(t => '<li>' + t + '</li>').join('')
$('caveats').innerHTML = (manifest?.caveats ?? ['Nothing on this page is a result until the fresh-seed stages have run.']).map(t => '<li>' + t + '</li>').join('')
if (manifest?.gunner) $('gunVerdict').innerHTML = manifest.gunner
