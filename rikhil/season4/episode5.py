"""Episodes 05 and later. A whole-map replay of one recorded game, drawn from
simulator telemetry sampled every 4 ticks. One throttled, single-threaded encoder.
python3 season4/episode5.py runs/s4/episode5.json Sentry Relay [number=5] [title]"""
import json, os, subprocess, sys, time
sys.path.insert(0, 'duel')
from PIL import Image, ImageDraw
from export import folder, font, sound, mint, ink, gray, red, navy
os.nice(15)
source, first, second, number, title = (sys.argv[1:] + ['runs/s4/episode5.json', 'Sentry', 'Relay', '5', 'Pick your fights'][len(sys.argv) - 1:])[:5]
slug = '%02d' % int(number)
data = json.load(open(source))
frames, side = data['frames'], data['side']
names, tint = [first, second], [mint, red]
shape = {8: '#f2d96b', 9: '#f08a7d', 10: '#8ea2ff', 11: '#e58ad6', 7: '#9df29a'}
tail = 65
count = len(frames) + tail
sound(int(number), frames, count / 25)
proc = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-filter_threads', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
    '-s', '1280x720', '-r', '25', '-i', '-', '-i', 'runs/score.wav', '-c:v', 'libx264', '-threads', '1', '-preset', 'veryfast',
    '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', str(folder / (slug + '.mp4'))], stdin=subprocess.PIPE)

box, size = (28, 28), 664
unit = size / side
# Tanks may drift a little past the arena edge. Keep their marks inside the frame.
def at(x, y): return (min(box[0] + size - 2, max(box[0] + 2, box[0] + size / 2 + x * unit)), min(box[1] + size - 2, max(box[1] + 2, box[1] + size / 2 + y * unit)))
clock = lambda tick: '%02d:%02d' % (tick // 1500, tick // 25 % 60)

# Captions follow what the first player is doing right now. A new caption needs
# the skill to hold for 0.8 seconds, so brief switches do not flicker.
skill = [f['skills'][0] for f in frames]
lead = [f['players'][0][4] - f['players'][1][4] for f in frames]
group = lambda name: 'away' if name in ('avoid', 'kite') else 'attack' if name in ('fight', 'rush', 'hunt') else 'farm'
def describe(kind, gap, health):
    if kind == 'farm': return 'Farming. The rival is out of reach or too weak to matter.'
    if kind == 'away':
        why = 'Hurt' if health < .45 else 'Level with the rival' if gap == 0 else '%d level%s behind' % (-gap, '' if gap == -1 else 's') if gap < 0 else 'Only %d ahead' % gap
        return why + '. It keeps its distance and keeps farming.'
    return ('%d level%s ahead. It attacks.' % (gap, '' if gap == 1 else 's')) if gap > 0 else 'It judges this fight worth taking.'
captions, shown, strike = [], 'Both tanks start at level 1 on one small map and share its shapes.', None
current = 'farm'
for i, name in enumerate(skill):
    kind = group(name)
    if kind != current and all(group(k) == kind for k in skill[i:i + 20]) and len(skill) - i >= 20:
        current = kind
        shown = describe(kind, lead[i], frames[i]['players'][0][3])
        if kind == 'attack' and strike is None: strike = i
    captions.append(shown)
alive = data['alive']
ending = ('%s wins by knockout at %s.' % (names[0 if alive[0] else 1], clock(data['ticks'])) if alive[0] != alive[1]
    else 'Time limit at %s. Nobody was knocked out.' % clock(data['ticks']))

bg = Image.new('RGB', (1280, 720), navy)
pen = ImageDraw.Draw(bg)
def t(x, y, text, size=20, c=ink, face=1, anchor='la'): pen.text((x, y), text, font=font(size, face), fill=c, anchor=anchor)
pen.rounded_rectangle((box[0], box[1], box[0] + size, box[1] + size), 10, fill='#071c23', outline='#294550', width=2)
for gx in range(box[0] + 24, box[0] + size, 32):
    for gy in range(box[1] + 24, box[1] + size, 32): pen.point((gx, gy), fill='#24424b')
t(736, 34, 'PENTA LAB   /   FIELD NOTES    +    EP. ' + slug, 20, mint, 2)
t(736, 66, title, 54, ink, 3)
t(1250, 128, 'SEED %d    /    1v1    /    4x' % data['seed'], 17, gray, 2, 'ra')
for j, name in enumerate(names):
    y = 190 + 150 * j
    pen.rounded_rectangle((736, y, 1250, y + 128), 10, fill='#0f2c35', outline='#294550')
    t(756, y + 16, name.upper(), 24, tint[j], 2)
    t(756, y + 96, 'HEALTH', 13, gray, 2)
    pen.rounded_rectangle((830, y + 98, 1230, y + 108), 4, fill='#294550')
t(736, 520, 'LEVEL LEAD', 14, gray, 2)

def wrap(text, width=44):
    lines, line = [], ''
    for word in text.split():
        if len(line) + len(word) + 1 > width: lines.append(line); line = word
        else: line = (line + ' ' + word).strip()
    return lines + [line]

trails = [[], []]
for i in range(count):
    f = frames[min(i, len(frames) - 1)]
    im = bg.copy()
    pen = ImageDraw.Draw(im)
    for x, y, kind, radius in f['objects']:
        px, py = at(x, y)
        if not (box[0] < px < box[0] + size and box[1] < py < box[1] + size): continue
        if kind in (0, 1):
            pen.ellipse((px - 2, py - 2, px + 2, py + 2), fill=tint[kind])
        else:
            r = max(3, radius * unit)
            if kind == 8: pen.rectangle((px - r, py - r, px + r, py + r), fill=shape[8])
            else: pen.regular_polygon((px, py, r + 1), 5 if kind == 10 else 3, fill=shape.get(kind, '#9df29a'))
    for j, p in enumerate(f['players']):
        if i < len(frames): trails[j].append(at(p[0], p[1]))
        if len(trails[j]) > 1: pen.line(trails[j][-140:], fill=tint[j], width=1)
    for j, p in enumerate(f['players']):
        gone = i >= len(frames) - 1 and not alive[j]
        px, py = at(p[0], p[1])
        if gone:
            pen.line((px - 8, py - 8, px + 8, py + 8), fill=tint[j], width=3); pen.line((px - 8, py + 8, px + 8, py - 8), fill=tint[j], width=3)
        else:
            pen.ellipse((px - 15, py - 15, px + 15, py + 15), outline=tint[j], width=1)
            pen.ellipse((px - 7, py - 7, px + 7, py + 7), fill=tint[j], outline=ink, width=2)
        y = 190 + 150 * j
        t(1230, y + 16, 'LV %d' % p[4], 24, ink, 2, 'ra')
        t(756, y + 54, '{:,} XP'.format(p[5]), 20, gray, 2)
        tag = f['skills'][j]
        if tag and not gone: t(1230, y + 54, tag.upper(), 20, tint[j], 2, 'ra')
        pen.rounded_rectangle((830, y + 98, 830 + 400 * max(0, 0 if gone else p[3]), y + 108), 4, fill=tint[j])
    t(1250, 66, clock(f['tick']), 34, ink, 2, 'ra')
    gap = f['players'][0][4] - f['players'][1][4]
    pen.rounded_rectangle((736, 546, 1250, 556), 4, fill='#294550')
    pen.line((993, 540, 993, 562), fill=gray, width=2)
    pen.rounded_rectangle((min(993, 993 + gap * 20), 546, max(993, 993 + gap * 20), 556), 4, fill=tint[0] if gap >= 0 else tint[1])
    t(1250, 518, ('%s +%d' % (names[0], gap)) if gap > 0 else ('%s +%d' % (names[1], -gap)) if gap < 0 else 'Level', 17, ink, 2, 'ra')
    note = ending if i >= len(frames) - 1 else captions[i]
    for k, line in enumerate(wrap(note)): t(736, 590 + 30 * k, line, 23)
    if i == min(len(frames) - 1, (strike or len(frames) // 2) + 30): im.save(folder / (slug + '.jpg'), quality=94)
    proc.stdin.write(im.tobytes())
    time.sleep(.012)
proc.stdin.close()
if proc.wait(): raise RuntimeError('encoding failed')
print('wrote', folder / (slug + '.mp4'), 'frames', count, 'seconds', count / 25)
