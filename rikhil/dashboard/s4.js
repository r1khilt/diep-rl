// Series 04 viewer. Reads saved JSON only. Sections whose data is not written
// yet say so instead of failing, so the page works while training is running.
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
const clock = t => [Math.floor(t / 1500), Math.floor(t / 25) % 60].map(n => String(n).padStart(2, '0')).join(':')
const signed = (n, d = 2) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(d)
const row = cells => '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>'
const header = cells => '<thead><tr>' + cells.map(c => '<th>' + c + '</th>').join('') + '</tr></thead>'
const colors = { Relay: '#ff9479', Sentry: '#7affbd', Commander: '#b7acfc', Legacy: '#9fb8c4', Opening: '#ffd98a', Brawler: '#f4b6e2' }
const skillColors = ['#7affbd', '#9fb8c4', '#ffd98a', '#ff9479', '#f4b6e2']
const pending = text => '<p class="pending">' + text + '</p>'
const key = items => items.map(([color, label]) => '<span><i style="background:' + color + '"></i>' + label + '</span>').join('')

// ---- Training ---------------------------------------------------------------
let live = false
async function training() {
  const d = await get('commander')
  if (!d || !d.history.length) { $('curve').innerHTML = pending('Training has not written a log yet.'); return }
  live = Date.now() - d.modified < 180000
  $('liveTag').innerHTML = live ? '<span class="live">● Live</span> · League self-play' : 'League self-play · run finished or paused'
  $('status').textContent = (live ? '● TRAINING' : '● LOCAL') + '  /  SERIES 04'
  $('clock').textContent = 'Iteration ' + d.iteration + ' · ' + (d.seconds / 3600).toFixed(1) + ' h'
  const h = d.history, fixed = d.opponents
  const sum = (rows, ids, field) => rows.reduce((s, r) => s + ids.reduce((t, id) => t + (r.tally[id]?.[field] ?? 0), 0), 0)
  const rolling = (ids, field) => h.map((_, i) => {
    const rows = h.slice(Math.max(0, i - 9), i + 1)
    const games = sum(rows, ids, 'win') + sum(rows, ids, 'loss') + sum(rows, ids, 'draw')
    return games ? sum(rows, ids, field) / games : null
  })
  const W = 720, H = 250, left = 44, right = 14, top = 12, bottom = 30
  const x = i => left + (W - left - right) * (h.length > 1 ? i / (h.length - 1) : .5)
  const y = v => top + (H - top - bottom) * (1 - v)
  const line = (values, color, width = 2.2) => {
    const points = values.map((v, i) => v === null ? null : x(i).toFixed(1) + ',' + y(v).toFixed(1)).filter(Boolean)
    return '<polyline points="' + points.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="' + width + '" stroke-linejoin="round"/>'
  }
  const dots = (name, color) => h.map((r, i) => {
    const m = r.monitor?.[name]
    return m ? '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(m.win / (m.win + m.loss + m.draw)).toFixed(1) + '" r="4" fill="' + color + '" stroke="#0f292f" stroke-width="1.5"><title>Greedy play vs ' + name + ' at iteration ' + r.iteration + ': ' + m.win + ' wins, ' + m.loss + ' losses, ' + m.draw + ' draws</title></circle>' : ''
  }).join('')
  const ticks = [0, .25, .5, .75, 1].map(v => '<line x1="' + left + '" x2="' + (W - right) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#1f3f46"/><text x="' + (left - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(100 * v) + '%</text>').join('')
  const marks = [...new Set([0, Math.floor((h.length - 1) / 2), h.length - 1])].map(i => '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + h[i].iteration + '</text>').join('')
  $('curve').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Share of training games won and lost against the fixed players, by iteration" font-size="12" fill="#8fa9a3" font-family="ui-monospace,Menlo,monospace">' +
    ticks + marks + line(rolling(fixed, 'loss'), '#ff9479') + line(rolling(fixed, 'win'), '#7affbd') + line(rolling(['Sentry'], 'win'), '#b7acfc', 1.6) +
    dots('Relay', '#ffffff') + dots('Sentry', '#ffd98a') + '</svg>'
  $('curveKey').innerHTML = key([['#7affbd', 'Wins vs fixed players'], ['#ff9479', 'Losses vs fixed players'], ['#b7acfc', 'Wins vs rule-based Sentry'],
    ['#ffffff', 'Greedy check vs Relay'], ['#ffd98a', 'Greedy check vs Sentry']]) + '<span>10-iteration average · sampled play · x axis is the iteration</span>'
  const MH = 96, band = (W - left - right) / h.length
  $('mix').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + MH + '" role="img" aria-label="Share of decisions given to each skill, by iteration">' + h.map((r, i) => {
    let base = 0
    return r.skills.map((share, k) => {
      const rect = '<rect x="' + (left + i * band).toFixed(1) + '" y="' + (base * (MH - 8)).toFixed(1) + '" width="' + Math.max(.6, band + .3).toFixed(1) + '" height="' + (share * (MH - 8)).toFixed(1) + '" fill="' + skillColors[k] + '"/>'
      base += share
      return rect
    }).join('')
  }).join('') + '</svg>'
  const latest = h.at(-1)
  $('mixKey').innerHTML = key(d.skills.map((s, k) => [skillColors[k], s + ' ' + Math.round(100 * latest.skills[k]) + '%']))
  $('trainFacts').innerHTML = '<b>' + number(d.games) + '</b> training games · <b>' + number(d.ticks) + '</b> ticks · <b>' + (d.seconds / 3600).toFixed(1) +
    '</b> hours on 4 workers · ' + d.snapshots.length + ' frozen snapshots in the league. Policy entropy ' + latest.entropy.toFixed(2) + ' of ' + Math.log(d.skills.length).toFixed(2) + '.'
  const recent = h.slice(-20)
  const ids = [...fixed, 'self']
  $('trainTable').innerHTML = header(['Last ' + recent.length + ' iterations', 'Wins', 'Losses', 'Draws']) + ids.map(id =>
    row([id === 'self' ? 'Itself' : id === 'Sentry' ? 'Sentry (rules)' : id, sum(recent, [id], 'win'), sum(recent, [id], 'loss'), sum(recent, [id], 'draw')])).join('') +
    row(['Past snapshots', ...['win', 'loss', 'draw'].map(f => recent.reduce((s, r) => s + Object.entries(r.tally).filter(([id]) => id.startsWith('snapshot')).reduce((t, [, v]) => t + v[f], 0), 0))])
}
await training()
setInterval(() => { if (live) training() }, 20000)

// ---- Duel lab ---------------------------------------------------------------
const labs = { mirror: await get('lab-mirror'), fine: await get('lab-fine') }
function lab() {
  const d = labs[$('labMode').value]
  if (!d) { $('heat').innerHTML = pending('Duel lab tables are not published yet.'); return }
  const games = d.table.reduce((s, c) => s + c.n, 0)
  $('labNote').textContent = number(games) + ' duels on training seeds. Both tanks start at the chosen levels in a small empty arena, spend their points on the normal build and fight for up to a minute. Cells show row wins–losses.'
  const cell = new Map(d.table.map(c => [c.mine + ':' + c.theirs, c]))
  $('heat').style.gridTemplateColumns = '34px repeat(' + d.levels.length + ',1fr)'
  $('heat').innerHTML = '<span>↘</span>' + d.levels.map(l => '<span>' + l + '</span>').join('') + d.levels.map(mine =>
    '<span>' + mine + '</span>' + d.levels.map(theirs => {
      const c = cell.get(mine + ':' + theirs)
      if (!c) return '<div class="none"></div>'
      const score = .5 + (c.win - c.loss) / (2 * c.n)
      const background = score > .5 ? 'hsl(157 55% ' + (90 - 116 * (score - .5)) + '%)' : score === .5 ? '#e8f0ea' : 'hsl(13 88% ' + (94 - 100 * (.5 - score)) + '%)'
      return '<div style="background:' + background + ';color:' + (score > .85 ? '#fff' : '#12302f') + '" title="Level ' + mine + ' vs level ' + theirs + ': ' + c.win + ' wins, ' + c.loss + ' losses, ' + (c.n - c.win - c.loss) + ' time limits">' + c.win + '–' + c.loss + '</div>'
    }).join('')).join('')
}
$('labMode').onchange = lab
lab()
const skillLab = await get('lab-skills')
$('skillNote').textContent = skillLab ? (() => {
  const even = skillLab.table.filter(c => c.mine === c.theirs), s = f => even.reduce((t, c) => t + c[f], 0)
  return 'Sentry’s fighting skill uses Relay’s aim and adds a movement planner that tracks incoming bullets. At equal levels it won ' + s('win') + ' and lost ' + s('loss') + ' of ' + s('n') + ' duels against Relay. The rest reached the time limit.'
})() : 'Even-level duel results are not published yet.'

// ---- Decision comparison ------------------------------------------------------
const bank = await get('bank')
if (!bank) {
  $('field').innerHTML = pending('The replay bank has not been built yet.')
} else {
  const reasons = { contact: 'Just before first sight', fire: 'A second before first fire', dry: 'After 90 ticks without XP' }
  const names = bank.names
  const all = bank.summary.filter(s => s.opponent === 'all')
  const total = all.reduce((s, r) => s + r.prefixes, 0)
  $('bankNote').textContent = total + ' recorded moments from Relay’s games on ' + bank.seeds + ' training seeds. Each cell is wins–losses–draws for the controller that continued from that moment.'
  $('bankTable').innerHTML = header(['Moment', 'Forks', ...names]) + all.map(r =>
    row([reasons[r.reason], r.prefixes, ...names.map(n => r.arms[n].win + '–' + r.arms[n].loss + '–' + r.arms[n].draw)])).join('')
  const forks = bank.entries.filter(e => e.arms.Relay.trace)
  forks.forEach((e, i) => $('fork').add(new Option('Seed ' + e.seed + ' vs ' + e.opponent + ' · ' + reasons[e.reason].toLowerCase(), i)))
  let playing = false, started, frame
  const slider = $('scrub')
  function draw() {
    const e = forks[$('fork').selectedIndex]
    if (!e) return
    const span = Math.max(...names.map(n => e.arms[n].ticks)) - e.pivot
    const tick = e.pivot + span * slider.value / 100
    $('forkClock').textContent = '+' + clock(tick - e.pivot) + ' / ' + clock(span)
    const px = u => 123 + u * 222 / 7000
    const side = (r, seat) => r.slice(1 + 6 * seat, 7 + 6 * seat)
    $('field').innerHTML = '<svg viewBox="0 0 ' + names.length * 248 + ' 300" fill="#e0ebea" font-size="16" role="img" aria-label="Paths of both players after the fork, one panel per controller">' + names.map((name, i) => {
      const arm = e.arms[name], rows = arm.trace.filter(r => r[0] <= tick)
      const path = seat => rows.map(r => px(side(r, seat)[0]).toFixed(1) + ',' + (px(side(r, seat)[1]) + 28).toFixed(1)).join(' ')
      const before = seat => arm.trace.filter(r => r[0] <= e.pivot).map(r => px(side(r, seat)[0]).toFixed(1) + ',' + (px(side(r, seat)[1]) + 28).toFixed(1)).join(' ')
      const last = rows.at(-1) ?? arm.trace[0], me = side(last, e.seat), other = side(last, 1 - e.seat)
      const done = tick >= arm.ticks
      const label = done ? (arm.result > 0 ? 'Win' : arm.result < 0 ? 'Loss' : 'Draw') + ' · ' + clock(arm.ticks) : 'Lv ' + me[3] + ' v ' + other[3]
      const dot = (p, color) => '<circle cx="' + px(p[0]) + '" cy="' + (px(p[1]) + 28) + '" r="4" fill="' + color + '" stroke="white"/>'
      return '<g transform="translate(' + i * 248 + ',0)"><text x="10" y="22" font-weight="bold" fill="' + colors[name] + '">' + name + '</text><text x="236" y="22" text-anchor="end" font-size="14" fill="white">' + label + '</text>' +
        '<rect x="8" y="36" width="230" height="230" rx="8" fill="#081e24" stroke="#315058"/>' +
        '<polyline points="' + before(1 - e.seat) + '" fill="none" stroke="#5d7a82" stroke-width="1" opacity=".6"/><polyline points="' + before(e.seat) + '" fill="none" stroke="#ffffff" stroke-width="1" opacity=".45"/>' +
        '<polyline points="' + path(1 - e.seat) + '" fill="none" stroke="#9fb8c4" stroke-width="1.4" opacity=".8"/><polyline points="' + path(e.seat) + '" fill="none" stroke="' + colors[name] + '" stroke-width="1.6"/>' +
        dot(other, '#9fb8c4') + dot(me, colors[name]) +
        '<text x="10" y="290" font-family="monospace" font-size="14">' + number(me[4]) + ' XP</text><text x="236" y="290" text-anchor="end" font-size="14" fill="#9fb8c4">' + e.opponent + ' ' + number(other[4]) + '</text></g>'
    }).join('') + '</svg>'
    $('forkInfo').textContent = 'Training seed ' + e.seed + ' · fork at ' + clock(e.pivot) + ' · ' + reasons[e.reason] + '. At the fork the controlled tank was level ' + e.state.level[0] + ' and ' + e.opponent + ' was level ' + e.state.level[1] + '. Faint lines show the shared past. Grey is the live opponent.'
  }
  const pause = () => { playing = false; cancelAnimationFrame(frame); $('play').textContent = +slider.value >= 100 ? '↺ Replay' : '▶ Play' }
  const advance = () => {
    if (!playing) return
    slider.value = Math.min(100, (performance.now() - started) / 80)
    draw()
    if (+slider.value >= 100) pause(); else frame = requestAnimationFrame(advance)
  }
  $('play').onclick = () => {
    if (playing) return pause()
    if (+slider.value >= 100) slider.value = 0
    playing = true
    $('play').textContent = 'Ⅱ Pause'
    started = performance.now() - slider.value * 80
    advance()
  }
  slider.oninput = () => { pause(); draw() }
  $('fork').onchange = () => { slider.value = 100; pause(); draw() }
  pause(); draw()
}

// ---- Evaluation ----------------------------------------------------------------
const stages = { final: await get('series4-final'), verify: await get('series4-verify'), selection: await get('series4-selection') }
const interval = s => signed(s.mean) + ' <span style="color:#7b8f8b">[' + signed(s.low) + ', ' + signed(s.high) + ']</span>'
function results() {
  const mode = $('resultMode').value, d = stages[mode]
  $('conditionTable').innerHTML = ''
  $('pairedNote').innerHTML = ''
  if (!d) {
    $('resultNote').innerHTML = pending('This stage has not been run yet. Candidates are frozen before any of these seeds are played.')
    $('resultTable').innerHTML = ''
    return
  }
  const seeds = new Set(d.records.map(r => r.seed)).size
  if (mode === 'selection') {
    $('resultNote').textContent = d.records.length + ' games on ' + seeds + ' selection seeds (92001+), small map, half with lag. Every candidate plays Relay, Legacy and rule-based Sentry from both seats. The top row went forward as the challenger.'
    $('resultTable').innerHTML = header(['Candidate', 'Wins', 'Losses', 'Draws', 'vs Relay', 'vs Legacy', 'vs Sentry', 'Selection score']) + d.ranking.map((r, i) =>
      row([(i ? '' : '<b>') + r.player + (i ? '' : '</b>'), r.win, r.loss, r.draw, ...r.versus.map(v => signed(v)), r.score.toFixed(3)])).join('')
    return
  }
  const labels = { small: 'Small map', full: 'Full map', 'head-to-head': 'Small map', 'head-to-head full': 'Full map', unseen: 'Unseen opponents', siblings: 'Sibling players' }
  $('resultNote').textContent = mode === 'final'
    ? d.records.length + ' games on ' + seeds + ' fresh seeds (93001+). ' + d.challenger + ' and Relay each play the same opponents on the same seeds from both seats.'
    : d.records.length + ' games on ' + seeds + ' further seeds (94001+) that nothing was chosen on. Rusher and Farmer are opponents no player trained against.'
  $('resultTable').innerHTML = header(['Panel', 'Player', 'Opponent', 'W', 'L', 'D', 'Score per seed', 'First to 1k XP', 'More shape XP', 'XP margin', 'Penta Shot', 'Time limits']) +
    d.summary.map(s => row([labels[s.panel] ?? s.panel, '<b style="color:' + (s.player === 'Relay' ? '#aa4429' : '#057257') + '">' + s.player + '</b>', s.opponent, s.win, s.loss, s.draw,
      interval(s.score), s.first1000 + '/' + s.games, s.moreXP + '/' + s.games, signed(s.margin, 0), s.penta + '/' + s.games, s.timeout + '/' + s.games])).join('')
  if (mode === 'final') {
    $('pairedNote').innerHTML = d.paired.map(p => '<b>' + labels[p.panel] + '.</b> ' + d.challenger + ' minus Relay against the same opponents on ' + p.result.seeds + ' seeds · score ' + interval(p.result) + ' · shape XP margin ' + interval({ mean: p.margin.mean, low: p.margin.low, high: p.margin.high }).replace(/\.\d\d/g, '')).join('<br>') +
      '<br><span class="verdict ' + (d.promote ? 'green' : 'bad') + '">' + (d.promote ? d.challenger + ' cleared the bar on both maps. The lower end of each interval is above zero.' : 'The challenger did not clear the bar on both maps. Relay stays the default.') + '</span>'
    const small = d.paired.find(p => p.panel === 'small')
    $('conditionTable').innerHTML = header(['Small map condition', 'Seeds', d.challenger + ' minus Relay']) + small.conditions.map(c =>
      row([{ standard: 'Standard', lag: 'Delay and jitter', physics: 'Physics ±5%' }[c.condition], c.result.seeds, interval(c.result)])).join('')
  }
}
$('resultMode').onchange = results
results()

// ---- Headline and notes --------------------------------------------------------
const manifest = await get('series4')
const final = stages.final
const direct = final?.summary.find(s => s.panel === 'small' && s.player === final.challenger && s.opponent === 'Relay')
const log = await get('commander')
$('stats').innerHTML = [
  [final ? final.challenger + ' vs Relay' : 'Head-to-head', direct ? direct.win + '–' + direct.loss + '–' + direct.draw : '—', direct ? 'Small map · ' + direct.games + ' final games · W–L–D' : 'Final comparison pending'],
  ['Paired gain', final ? signed(final.paired[0].result.mean) : '—', final ? 'Score per seed vs same opponents · small map' : 'Needs the final panel'],
  ['Self-play', log ? number(log.games) : '—', log ? 'Training games · ' + log.iteration + ' PPO iterations' : 'Not started'],
  ['Verdict', final ? (final.promote ? 'Promoted' : 'Relay stays') : 'Pending', manifest?.verdict ?? 'Decided on fresh seeds only']
].map(([k, v, s]) => '<div><small>' + k + '</small><b>' + v + '</b><p>' + s + '</p></div>').join('')
if (manifest?.film) {
  $('filmMeta').textContent = manifest.film.meta
  $('filmTitle').textContent = manifest.film.title
  $('filmNote').textContent = manifest.film.note
}
$('caveats').innerHTML = (manifest?.caveats ?? [
  'Results are still being produced. Nothing on this page is a final claim yet.',
  'All games run in the local simulator. There is no measured link to live play.'
]).map(text => '<li>' + text + '</li>').join('')
