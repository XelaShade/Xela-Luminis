"""Build a local Penumbra diagnostic from a matching, unmodified iris.shpk."""
import argparse
import hashlib
import json
import re
import struct
import zipfile
from pathlib import Path

from dxbc import checksum
from probe import WEIGHTS, instructions, locate, pixels, XYZ

REFERENCE = "ea385c20a5868019c1389a14b1588f2fafa0d8848575b2a3df7bc2d51116ef13"
GAME_PATH = "shader/sm5/shpk/iris.shpk"


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read(data, offset):
    return struct.unpack_from('<I', data, offset)[0]


def put(data, offset, number):
    struct.pack_into('<I', data, offset, number)


def literal(value):
    return (0x4001, read(struct.pack('<f', value), 0))


def vector(value):
    return (0x4002,) + (literal(value)[1],)*4


def instruction(code, *args):
    return ((len(args)+1) << 24 | code, *args)


STRENGTH = {"natural": .35, "subtle": .60, "balanced": .80, "radiant": 1.0}


def replacement(original, temp, mode):
    # Operate at the RGB MAD so the original tint, lighting and addend
    # are still live. Recompute luminance before the native floor of 1.
    light = original[3:5]
    scratch = (0x100072, temp)
    w = (0x100082, temp)
    scalar = (0x10003A, temp)
    broadcast = (0x100FF6, temp)
    rgb = (XYZ, temp)
    rows = [instruction(16, *w, *light, *WEIGHTS)]
    if mode == 'signal':
        # Output half luminance in RGB at this stage. Downstream effects remain.
        return rows + [instruction(56, *original[1:3], *broadcast, *vector(.5))]
    require(mode in STRENGTH, 'Unknown mode')
    # t = saturate(0.45 - 0.30*L)
    # light' = (1-light)*t + light
    rows.append(instruction(50 | 0x2000, *w, *scalar, *literal(-.30), *literal(.45)))
    # Scale after saturation. Keep the original Radiant instruction stream.
    if STRENGTH[mode] != 1:
        rows.append(instruction(56, *w, *scalar, *literal(STRENGTH[mode])))
    rows.extend([
        instruction(50, *scratch, *light, *vector(-1), *vector(1)),
        instruction(50, *scratch, *rgb, *broadcast, *light),
        instruction(50, *original[1:3], *rgb, *original[5:]),
    ])
    return rows


def rewrite(container, mode):
    require(checksum(container) == container[4:20], 'Original DXBC checksum mismatch')
    offsets = struct.unpack_from('<5I', container, 32)
    require(read(container, 28) == 5 and [container[i:i+4] for i in offsets] ==
            [b'RDEF', b'ISGN', b'OSGN', b'SHEX', b'STAT'], 'Unexpected sections')
    code, stats = offsets[-2:]
    require(code + 8 + read(container, code+4) == stats, 'Unexpected code section')
    chunk = container[code+8:stats]
    ops = list(instructions(chunk))
    [(i, j, *_)] = list(locate(ops))
    [declaration] = [k for k, op in enumerate(ops) if op[0] == 0x02000068]
    temp = ops[declaration][1]
    require(temp == read(container, stats+12) and temp < 32 and declaration < i,
            'Unexpected temporary registers')
    ops[declaration] = (0x02000068, temp+1)
    inserted = replacement(ops[j], temp, mode)
    ops[j:j+1] = inserted
    words = [word for op in ops for word in op]
    body = struct.pack(f'<{len(words)+2}I', read(chunk, 0), len(words)+2, *words)
    require(list(instructions(body)) == ops, 'Instruction length mismatch')
    out = bytearray(container[:code+8] + body + container[stats:])
    stats += len(body)-len(chunk)
    put(out, 24, len(out))
    put(out, 48, stats)
    put(out, code+4, len(body))
    for field, change in ((0,len(inserted)-1), (1,1), (4,len(inserted)-1)):
        at = stats + 8 + 4*field
        put(out, at, read(out, at)+change)
    out[4:20] = checksum(out)
    return bytes(out)


def build(data, mode):
    require(hashlib.sha256(data).hexdigest() == REFERENCE,
            'Unknown iris.shpk revision. Use probe.py to review it separately.')
    code, strings = struct.unpack_from('<II', data, 16)
    programs = list(pixels(data))
    hits = {index for index, ops in programs if list(locate(ops))}
    require(len(programs) == 96 and len(hits) == 64, 'Unexpected program inventory')
    starts = [m.start() for m in re.finditer(b'DXBC', data)]
    out = bytearray(data[:starts[72]])
    for index, ops in programs:
        pos = starts[index]
        size = read(data, pos+24)
        require(pos+size == (starts[index+1] if index < 167 else strings),
                'Non-contiguous pixel shaders')
        pair = struct.pack('<II', pos-code, size)
        [ref] = [m.start() for m in re.finditer(re.escape(pair), data[:code])]
        part = data[pos:pos+size]
        if index in hits:
            part = rewrite(part, mode)
        struct.pack_into('<II', out, ref, len(out)-code, len(part))
        out.extend(part)
    put(out, 20, len(out))
    out.extend(data[strings:])
    put(out, 12, len(out))
    require(len(list(pixels(out))) == 96, 'Rebuilt program count changed')
    return bytes(out)


def package(source, destination):
    data = source.read_bytes()
    modes = [('Original - pass through', None), ('Lighting signal - grayscale', 'signal'),
             *((f'{key.title()} - {scale:.0%}', key) for key, scale in STRENGTH.items())]
    base = dict(Name='', Description='', Priority=0, Files={}, FileSwaps={}, Manipulations=[])
    group = dict(Version=0, Name='Iris lab', Description='Use a separate test collection.',
                 Priority=0, Type='Single', DefaultSettings=0, Options=[])
    meta = dict(FileVersion=3, Name='Xela Luminis - Adaptive Lab v0.5b', Author='Xela Shade',
                Version='0.5.0-alpha.2', Website='', ModTags=[],
                Description='Experimental global iris shader for one version. Test alone. No texture or material edits.')
    variants = {m:build(data,m) for _,m in modes if m}
    with zipfile.ZipFile(destination, 'x', zipfile.ZIP_DEFLATED) as archive:
        for name, mode in modes:
            files = {}
            if mode:
                path = f'shaders/{mode}.shpk'
                archive.writestr(path, variants[mode])
                files[GAME_PATH] = path
            group['Options'].append(dict(base, Name=name, Files=files))
        for filename, value in [('meta',meta),('default_mod',base),('group_001_lab',group)]:
            archive.writestr(filename+'.json', json.dumps(value, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('shader', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    package(args.shader, args.output)
