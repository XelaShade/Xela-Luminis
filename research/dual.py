"""Build a compact two-zone eye shader pack from a clean local shader."""
import argparse
import json
import zipfile
from pathlib import Path
from build_lab import build, parse_color, GAME_PATH, WINDEA, require

RUBY = 'FF2040'
BLACK = '000000'
PRESETS = [
    ('Windea / Original', WINDEA, 100, BLACK, 0),
    ('Windea / Black', WINDEA, 100, BLACK, 100),
    ('Ruby / Black', RUBY, 100, BLACK, 100),
    ('Windea / Ruby 35%', WINDEA, 100, RUBY, 35),
    ('Windea / Ruby 100%', WINDEA, 100, RUBY, 100),
    ('Ruby / Windea', RUBY, 100, WINDEA, 100),
    ('Violet / Blue', 'B040FF', 100, '245AFF', 80),
    ('Silver / Black', 'FFFFFF', 100, BLACK, 100),
    ('Original / Ruby', WINDEA, 0, RUBY, 100),
]


def pack(source, destination, presets=PRESETS):
    data = Path(source).read_bytes()
    base = dict(Name='', Description='', Priority=0, Files={}, FileSwaps={}, Manipulations=[])
    options = [dict(base, Name='Original - pass through')]
    meta = dict(FileVersion=3, Name='Xela Luminis - Dual Lab v0.6b', Author='Xela Shade',
                Version='0.6.0-alpha.3', Website='', ModTags=[],
                Description='Shared experimental shader. Disable other iris shaders. Iris / sclera.')
    if len(presets)==1:
        meta['Name'] += ' ' + presets[0][0]
    group = dict(Version=0, Name='Iris / Sclera', Description='Black reduces lighting. Zero preserves it.',
                 Priority=0, Type='Single', DefaultSettings=0, Options=options)
    require(1 <= len(presets) <= 31, 'Unsupported preset count')
    with zipfile.ZipFile(destination, 'x', zipfile.ZIP_DEFLATED) as archive:
        for label, a, i, b, s in presets:
            a,b = parse_color(a),parse_color(b)
            require(all(type(x) is int and 0 <= x <= 100 for x in (i,s)), 'Use 0 to 100')
            path = f'shaders/{a}_{i}_{b}_{s}.shpk'
            require(path not in archive.namelist(), 'Duplicate preset')
            archive.writestr(path,build(data,(a,i,b,s),a,True))
            options.append(dict(base,Name=label, Files={GAME_PATH:path},
                Description=f'Iris #{a} at {i}% / sclera #{b} at {s}%'))
        for key, item in [('meta',meta),('default_mod',base),('group_001_lab',group)]:
            archive.writestr(key+'.json',json.dumps(item,indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('shader')
    parser.add_argument('output')
    parser.add_argument('--pair', nargs=4, metavar=('IRIS','POWER','SCLERA','POWER'))
    args = parser.parse_args()
    presets = PRESETS
    if args.pair:
        a,i,b,s = args.pair
        a,b = parse_color(a),parse_color(b)
        i,s = int(i),int(s)
        if not (0 <= i <= 100 and 0 <= s <= 100):
            parser.error('Use integer strengths from 0 to 100')
        presets = [(f'{a} {i}% / {b} {s}%',a,i,b,s)]
    pack(args.shader,args.output,presets)
