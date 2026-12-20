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


WINDEA = "12FF82"


def parse_color(value):
    if not re.fullmatch(r'#?[0-9a-fA-F]{6}', value):
        raise argparse.ArgumentTypeError('Use six hex digits, e.g. 12FF82')
    return value.lstrip('#').upper()


def target_rgb(color):
    # Convert the sRGB picker value to a linear shader target.
    def linear(v):
        return v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4
    return tuple(linear(v/255) for v in bytes.fromhex(parse_color(color)))


def coverage(ops, temp):
    # Capture the radius just before the native UV remapping branch.
    [at] = [i for i, row in enumerate(ops) if i >= 3 and row[0] == 0x07000031
            and row[5:] == literal(1) and [v[0]&2047 for v in ops[i-3:i]] == [75,52,14]]
    radius = ops[at][3:5]
    require(radius[0] in (0x10002a, 0x10003a), 'Unknown radius operand')
    # Feather from 0.90 to 1.00. Scratch.x is free until the RGB blend.
    return at, instruction(50 | 8192, 0x100012, temp, *radius, *literal(-10), *literal(10))


def replacement(original, temp, mode, color='FFFFFF', iris=False):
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
    if isinstance(mode, tuple):
        require(iris, 'Dual lighting requires a radius')
        a, i, b, s = mode
        i, s = i/100, s/100
        # Blend the two weighted light deltas using the saved mask in x.
        # y holds the negative mixed strength. Read it before xyz is reused.
        def rgb_const(vals):
            return (0x4002, *(literal(v)[1] for v in vals), 0)
        inner = [i*v for v in target_rgb(a)]
        outer = [s*v for v in target_rgb(b)]
        delta = rgb_const([u-v for u,v in zip(inner,outer)])
        return rows + [
            instruction(50 | 8192, *w, *scalar, *literal(-.30), *literal(.45)),
            instruction(50, 0x100022,temp,0x10000A,temp,*literal(s-i),*literal(-s)),
            instruction(50, 0x100072,temp+1, 0x100006,temp,*delta,*rgb_const(outer)),
            instruction(50, *scratch, *light,0x100556,temp,XYZ,temp+1),
            instruction(50, *scratch, *rgb,*broadcast,*light),
            instruction(50, *original[1:3], *rgb, *original[5:]),
        ]
    require(mode in STRENGTH, 'Unknown mode')
    # t = saturate(0.45 - 0.30*L)
    # light' = (target-light)*t + light
    target = (0x4002, *(literal(v)[1] for v in target_rgb(color)), literal(1)[1])
    rows.append(instruction(50 | 0x2000, *w, *scalar, *literal(-.30), *literal(.45)))
    # Scale after saturation. Keep the original Radiant instruction stream.
    if STRENGTH[mode] != 1:
        rows.append(instruction(56, *w, *scalar, *literal(STRENGTH[mode])))
    if iris:
        rows.append(instruction(56, *w, *scalar, 0x10000A, temp))
    rows.extend([
        instruction(50, *scratch, *light, *vector(-1), *target),
        instruction(50, *scratch, *rgb, *broadcast, *light),
        instruction(50, *original[1:3], *rgb, *original[5:]),
    ])
    return rows


def rewrite(container, mode, color, iris):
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
    count = 2 if isinstance(mode, tuple) else 1
    require(temp+count <= 32, "Register limit")
    ops[declaration] = (0x02000068, temp+count)
    inserted = replacement(ops[j], temp, mode, color, iris)
    ops[j:j+1] = inserted
    if iris:
        at, mask = coverage(ops, temp)
        require(declaration < at < i, 'Radius outside expected range')
        ops.insert(at, mask)
    words = [word for op in ops for word in op]
    body = struct.pack(f'<{len(words)+2}I', read(chunk, 0), len(words)+2, *words)
    require(list(instructions(body)) == ops, 'Instruction length mismatch')
    out = bytearray(container[:code+8] + body + container[stats:])
    stats += len(body)-len(chunk)
    put(out, 24, len(out))
    put(out, 48, stats)
    put(out, code+4, len(body))
    for field, change in ((0,len(inserted)-1+int(iris)), (1,count), (4,len(inserted)-1+int(iris))):
        at = stats + 8 + 4*field
        put(out, at, read(out, at)+change)
    out[4:20] = checksum(out)
    return bytes(out)


def build(data, mode, color, iris=False):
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
            part = rewrite(part, mode, color, iris)
        struct.pack_into('<II', out, ref, len(out)-code, len(part))
        out.extend(part)
    put(out, 20, len(out))
    out.extend(data[strings:])
    put(out, 12, len(out))
    require(len(list(pixels(out))) == 96, 'Rebuilt program count changed')
    return bytes(out)


def choices(custom=None):
    yield 'Original - pass through', None, None, False
    yield 'Lighting signal - grayscale', 'signal', 'FFFFFF', False
    palette = [('Neutral', 'FFFFFF'), ('Windea', WINDEA)]
    if custom and parse_color(custom) not in ('FFFFFF', WINDEA):
        palette.append(('Custom', parse_color(custom)))
    for name, color in palette:
        for mode, scale in STRENGTH.items():
            for iris in (False, True):
                area = 'Iris only' if iris else 'Full eye'
                yield f'{area} | {name} {scale:.0%}', mode, color, iris


def package(source, destination, custom=None):
    data = source.read_bytes()
    modes = list(choices(custom))
    base = dict(Name='', Description='', Priority=0, Files={}, FileSwaps={}, Manipulations=[])
    group = dict(Version=0, Name='Eye glow', Description='Use a separate test collection.',
                 Priority=0, Type='Single', DefaultSettings=0, Options=[])
    meta = dict(FileVersion=3, Name='Xela Luminis - Adaptive Lab v0.6a', Author='Xela Shade',
                Version='0.6.0-alpha.2', Website='', ModTags=[],
                Description='Experimental global iris shader for one version. Test alone. No texture or material edits.')
    if custom:
        meta['Name'] += ' #' + parse_color(custom)
    require(hashlib.sha256(data).hexdigest() == REFERENCE, 'Unknown shader revision')
    with zipfile.ZipFile(destination, 'x', zipfile.ZIP_DEFLATED) as archive:
        for name, mode, color, iris in modes:
            files = {}
            if mode:
                path = f'shaders/{color}_{mode}_{int(iris)}.shpk'
                archive.writestr(path, build(data, mode, color, iris))
                files[GAME_PATH] = path
            group['Options'].append(dict(base, Name=name, Files=files, Description=(f"{mode.title()} / #{color} / " + ("Experimental radius mask" if iris else "Includes sclera") if mode in STRENGTH else "")))
        for filename, value in [('meta',meta),('default_mod',base),('group_001_lab',group)]:
            archive.writestr(filename+'.json', json.dumps(value, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('shader', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--rgb', type=parse_color, help='Additional sRGB hex color, e.g. FF2040')
    args = parser.parse_args()
    package(args.shader, args.output, args.rgb)
