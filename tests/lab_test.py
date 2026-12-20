"""Evaluate the generated straight-line math with synthetic registers."""
import math
from pathlib import Path
import struct
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'research'))
from build_lab import replacement, XYZ, choices, parse_color, target_rgb
from dxbc import checksum


def execute(rows, regs):
    for row in rows:
        assert row[0] >> 24 == len(row)
        op = row[0] & 2047
        operands = iter(row[3:])
        args = []
        for token in operands:
            if token in (0x4001, 0x4002):
                count = 1 if token == 0x4001 else 4
                vals = [struct.unpack('<f', struct.pack('<I', next(operands)))[0]
                        for _ in range(count)]
                args.append(vals * (4//count))
            else:
                values = regs[next(operands)]
                assert token in (0x10003a, 0x100ff6, XYZ, 0x100796)
                args.append([values[3] if token == 0x10003a else
                             values[(token >> (4+2*k)) & 3] for k in range(4)])
        for k in range(4):
            if row[1] & (16 << k):
                a,b = args[:2]
                if op == 16:
                    value = sum(a[i]*b[i] for i in range(3))
                else:
                    assert op in (50, 56)
                    value = a[k]*b[k] + (args[2][k] if op==50 else 0)
                regs[row[2]][k] = min(1, max(0,value)) if row[0]&8192 else value


cases = 0
assert len(list(choices())) == len(list(choices('#ffffff'))) == 10
assert len(list(choices('FF2040'))) == 14
assert parse_color('#12ff82') == '12FF82'
assert target_rgb('0000FF') == (0,0,1)
for _, mode, color in list(choices('FF2040'))[1:]:
    strength = dict(signal=0,natural=.35,subtle=.60,balanced=.80,radiant=1)[mode]
    target = {'FFFFFF':(1,1,1), '12FF82':(.00604883,1,.22322796),
              'FF2040':(1,.01444384,.05126946)}[color]
    for swizzle in [XYZ,0x100796]:
        for output in range(4):
            original = (0x09000032,0x100072,output,XYZ,0,swizzle,1,XYZ,2)
            for n in range(-60,81):
                cases += 1
                light = [n/20,n/40,n/80,.7]
                pigment = [.8,.25,.5,.1]
                base = [.12,.34,.24,.8]
                regs = [light[:],pigment[:],base[:],[0]*4,[0]*4]
                execute(replacement(original,4,mode,color),regs)
                luma = sum(x*y for x,y in zip(light,[.29891,.58661,.11448]))
                t = strength*min(1,max(0,.45-.3*luma))
                for k in range(3):
                    tint = pigment[k+(swizzle!=XYZ)]
                    expected = luma*.5 if mode=='signal' else (light[k]*(1-t)+t*target[k])*tint+base[k]
                    assert math.isclose(regs[output][k],expected,abs_tol=2e-6)
assert len(checksum(bytes(80))) == 16
print(f'{cases:,} synthetic lab cases passed')
