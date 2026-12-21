"""Generate a read-only-source, material-only iris comparison pack."""
import argparse
import io
import json
import math
from pathlib import Path
import re
import struct
from zipfile import ZipFile, ZIP_DEFLATED

RING = 0x7DABA471
RATE = 0x8EA14846
POWER = 0x7918D232
OPTIONS = [
    ('A - Source', {}, 'Exact source material.'),
    ('B - Ring zero', {RING: 0}, 'Zero ring emission intensity.'),
    ('C - Ring one', {RING: 1}, 'Compare B and C for the ring contribution.'),
    ('D - Option zero', {RING: 0, RATE: 1, POWER: 0}, 'Full option emission blend, zero option intensity.'),
    ('E - Option one', {RING: 0, RATE: 1, POWER: 1}, 'Compare D and E for the option contribution.'),
]

def require(ok, reason):
    if not ok:
        raise ValueError(reason)

def offsets(data):
    require(len(data) >= 16, 'Truncated MTRL')
    version, length, dataset, strings, shader = struct.unpack_from('<I4H', data)
    require(version == 0x01030000 and length == len(data), 'Unsupported MTRL size or version')
    start = 16 + 4 * sum(data[12:15])
    end = start + strings
    require(shader < strings and data[start+shader:end].split(b'\0')[0] == b'iris.shpk'
            and b'\0' in data[start+shader:end], 'Expected iris.shpk material')
    p = end + data[15] + dataset
    require(p+12 <= length, 'Missing material header')
    size, keys, count, textures = struct.unpack_from('<4H', data, p)
    p += 12 + 8 * keys
    base = length - size
    require(p + 8 * count + 12 * textures == base, 'Unexpected material layout')
    found, used = {}, set()
    for i in range(count):
        key, off, n = struct.unpack_from('<IHH', data, p + 8*i)
        require(off+n <= size and off%4 == n%4 == 0, 'Invalid constant bounds')
        span = set(range(off, off+n))
        require(used.isdisjoint(span), 'Overlapping constants')
        used.update(span)
        if key in (RING, RATE, POWER):
            require(n == 4 and key not in found, 'Invalid or duplicate test constant')
            found[key] = base + off
            require(math.isfinite(struct.unpack_from('<f',data,base+off)[0]), 'Nonfinite test value')
    require(len(found) == 3, 'Requires ring intensity, option emission rate and option intensity')
    return found

def payload(name='', files=None, desc=''):
    return dict(Name=name, Files=files or {}, Description=desc, Priority=0,
                FileSwaps={}, Manipulations=[])

def package(data, path):
    require(re.fullmatch(r'chara/(?:[a-z0-9_]+/)+[a-z0-9_]+\.mtrl',path), 'Expected lowercase game material path')
    pos = offsets(data)
    meta = dict(FileVersion=3, Name='Xela Luminis - Iris Controls v0.9.5',
                Author='Xela Shade', Version='0.9.5', Website='', ModTags=[],
                Description='Material experiment. Keep source textures active. Compare B/C and D/E under fixed lighting. Disable other test shaders.')
    group = dict(Version=0, Name='Iris test', Description='A is unchanged. Compare B/C and D/E.',
                 Type='Single', Priority=0, DefaultSettings=0, Options=[])
    out = io.BytesIO()
    with ZipFile(out,'w',ZIP_DEFLATED) as z:
        for title, changes, note in OPTIONS:
            material = bytearray(data)
            for k, value in changes.items():
                struct.pack_into('<f',material,pos[k],value)
            dest = 'materials/'+title[0]+'.mtrl'
            z.writestr(dest,material)
            group['Options'].append(payload(title,{path:dest},note))
        for file, item in [('meta',meta),('default_mod',payload()),('group_001_iris',group)]:
            z.writestr(file+'.json',json.dumps(item,indent=2))
    return out.getvalue()

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('material',type=Path)
    parser.add_argument('game_path')
    parser.add_argument('output',type=Path)
    args = parser.parse_args()
    require(args.output.suffix.lower()=='.pmp','Use a new .pmp filename')
    blob = package(args.material.read_bytes(),args.game_path)
    with args.output.open('xb') as f:
        f.write(blob)
