"""Optional full-file validation. Run with the source shader and generated pack."""
import json
from pathlib import Path
import re
import struct
import sys
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'research'))
from build_lab import GAME_PATH, read, require, replacement, choices, coverage
from dxbc import checksum
from probe import instructions, locate


def split(data):
    require(len(data) == read(data, 12), 'Package length')
    start = read(data, 16)
    end = read(data, 20)
    blocks = {}
    for index, m in enumerate(re.finditer(b'DXBC', data)):
        pos = m.start()
        length = read(data, pos+24)
        part = data[pos:pos+length]
        require(part[4:20] == checksum(part), f'Checksum {index}')
        if index >= 72:
            pair = struct.pack('<II', pos-start, length)
            require(data[:start].count(pair) == 1, f'Package directory {index}')
        offsets = struct.unpack_from('<5I', part, 32)
        chunks = {}
        for a, b in zip(offsets, offsets[1:] + (length,)):
            require(a+8+read(part, a+4) == b, f'Chunk bounds {index}')
            chunks[part[a:a+4]] = part[a+8:b]
        blocks[index] = chunks
    require(len(blocks)==168 and pos+length == end, 'Package layout')
    return blocks


def verify(source, pack):
    original = split(source)
    with zipfile.ZipFile(pack) as z:
        require(z.testzip() is None, 'Archive CRC')
        group = json.loads(z.read('group_001_lab.json'))
        base = json.loads(z.read('default_mod.json'))
        require(not base['Files'] and group['DefaultSettings']==0 and
                not group['Options'][0]['Files'], 'Default should pass through')
        meta = json.loads(z.read('meta.json'))
        custom = meta['Name'].split(' #')[1] if ' #' in meta['Name'] else None
        studio = meta['Version']=='0.7.0-alpha.1'
        dual = studio or meta['Version']=='0.6.0-alpha.3'
        if dual:
            from dual import PRESETS
            presets = PRESETS
            if len(group['Options'])==2:
                path = group['Options'][1]['Files'][GAME_PATH]
                a,i,b,s = Path(path).stem.split('_')
                presets = [(f'{a} {i}% / {b} {s}%',a,int(i),b,int(s))]
            modes = [(label,(a,i,b,s),a,True) for label,a,i,b,s in presets]
        else:
            modes = list(choices(custom))[1:]
        require(group['Type']=='Single', 'Choose a single shader')
        for option, (name, mode, color, iris) in zip(group['Options'][1:], modes, strict=True):
            require(option['Name']==name, 'Preset label')
            extra = 1 if mode=='signal' else 4 if mode=='radiant' else 5
            extra += int(iris)
            if dual:
                extra = 6
                path = 'shaders/'+'_'.join(map(str,mode))+'.shpk'
            else:
                path = f'shaders/{color}_{mode}_{int(iris)}.shpk'
            require(option['Files'][GAME_PATH]==path, 'Preset order')
            require(list(option['Files']) == [GAME_PATH], 'Redirects')
            data = z.read(option['Files'][GAME_PATH])
            require(data[read(data,20):] == source[read(source,20):], 'String table')
            blocks = split(data)
            changed = 0
            for k, chunks in original.items():
                other = blocks[k]
                if chunks == other:
                    continue
                require(k>=72, 'Changed vertex shader')
                for tag in (b'RDEF',b'ISGN',b'OSGN'):
                    require(chunks[tag]==other[tag], 'Resource or signature change')
                before = list(instructions(chunks[b'SHEX']))
                after = list(instructions(other[b'SHEX']))
                [(_, j, *_)] = list(locate(before))
                [d] = [n for n, op in enumerate(before) if op[0]==0x02000068]
                require(after[d][1]==before[d][1]+(2 if dual else 1), 'Scratch register')
                if iris:
                    at, expected_mask = coverage(before, before[d][1])
                    require(after.pop(at)==expected_mask, 'Radius capture')
                require(before[:d]==after[:d] and before[d+1:j]==after[d+1:j]
                        and before[j+1:]==after[j+1+extra:], 'Unrelated instruction change')
                require(after[j+extra][1:3]==before[j][1:3], 'Destination')
                expected = replacement(before[j],before[d][1],mode,color,iris)
                if studio and group['Description']=='Fixed':
                    row = list(expected[1])
                    row[-3] = 0
                    expected[1] = tuple(row)
                require(after[j:j+extra+1]==expected,
                        'Incorrect preset instructions')
                if extra>=4:
                    require(after[j+extra][5:]==before[j][5:], 'Tint or addend')
                changed+=1
            require(changed==64, 'Unexpected number of changes')
            print(option['Name'], changed, 'changed,', len(blocks)-changed, 'unchanged')


if __name__ == '__main__':
    verify(Path(sys.argv[1]).read_bytes(), sys.argv[2])
