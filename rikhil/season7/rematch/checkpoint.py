"""Verify the local actor export in memory. No torch dependency or pickle execution."""
import json
import math
import pickletools
import zipfile
from pathlib import Path

meta = json.loads(Path('runs/s7/final-boost.json').read_text())
blob = Path('runs/s7/final-boost.f32').read_bytes()
with zipfile.ZipFile('../danny/booster/models/final_latest.pt') as z:
    entries = [path for path in z.namelist() if path.endswith('/data.pkl')]
    assert len(entries) == 1
    prefix = entries[0][:-len('data.pkl')]
    assert z.read(prefix+'byteorder') == b'little'
    ops = list(pickletools.genops(z.read(entries[0])))

    def field(name):
        indices = [i for i, (op, value, _) in enumerate(ops)
                   if op.name == 'BINUNICODE' and value == name]
        assert len(indices) == 1, name
        return indices[0]

    def scalar(name):
        return ops[field(name)+2][1]

    update, step = scalar('update'), scalar('global_step')
    assert f'update {update}, {step} steps' in meta['source']
    assert meta['build'] == scalar('agent_build')
    assert meta['frame_skip'] == scalar('frame_skip') == 2
    assert meta['obs_version'] == scalar('obs_version') == 2
    assert meta['mask_class_ids'] == []
    assert ops[field('mask_class_ids')+2][0].name == 'EMPTY_LIST'
    assert ops[field('mask_class_ids')+4][0].name == 'BINUNICODE'
    seen = set()
    cursor = 0
    for name, shape in meta['tensors']:
        idx = field(name)
        # Pinned PyTorch zip schema, one complete contiguous float32
        # storage per exported tensor. Reject aliases or changed schema.
        storage = next(value for op, value, _ in ops[idx+1:idx+17]
                       if op.name == 'BINUNICODE' and value.isdigit())
        assert storage not in seen
        seen.add(storage)
        raw = z.read(prefix+'data/'+storage)
        assert len(raw) == math.prod(shape)*4
        assert blob[cursor:cursor+len(raw)] == raw, name
        cursor += len(raw)
    assert cursor == len(blob) and len(seen) == 30
    print(json.dumps(dict(update=update, steps=step, matchedTensors=len(seen),
                          matchedFloats=cursor//4, frameSkip=meta['frame_skip'])))
