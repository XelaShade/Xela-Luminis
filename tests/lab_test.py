"""Evaluate the generated straight-line math with synthetic registers."""
import math
from pathlib import Path
import struct
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'research'))
from build_lab import coverage, replacement, XYZ, choices, parse_color, target_rgb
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
                assert token in (0x100006, 0x100556, 0x10000a, 0x10002a, 0x10003a, 0x100ff6, XYZ, 0x100796)
                args.append([values[(token >> 4)&3] if token & 15 == 10 else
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
assert len(list(choices())) == len(list(choices('#ffffff'))) == 18
assert len(list(choices('FF2040'))) == 26
assert parse_color('#12ff82') == '12FF82'
assert target_rgb('0000FF') == (0,0,1)
for _, mode, color, iris in list(choices('FF2040'))[1:]:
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
                factor = 1
                if iris:
                    radius = [.2, .90, .95, 1., 1.2][n%5]
                    factor = [1, 1, .5, 0, 0][n%5]
                    regs.append([0,0,radius,0])
                    _, mask = coverage([(75,), (52,), (14,),
                        (0x07000031,0x100082,5,0x10002a,5,0x4001,0x3f800000)],4)
                    execute([mask],regs)
                execute(replacement(original,4,mode,color,iris),regs)
                luma = sum(x*y for x,y in zip(light,[.29891,.58661,.11448]))
                t = factor*strength*min(1,max(0,.45-.3*luma))
                for k in range(3):
                    tint = pigment[k+(swizzle!=XYZ)]
                    expected = luma*.5 if mode=='signal' else (light[k]*(1-t)+t*target[k])*tint+base[k]
                    assert math.isclose(regs[output][k],expected,abs_tol=2e-6)
assert len(checksum(bytes(80))) == 16
print(f'{cases:,} synthetic lab cases passed')

from dual import PRESETS
dual_cases = 0
for _,a,i,b,s in PRESETS + [('test','123456',29,'AABBCC',71),('zero','FFFFFF',0,'FFFFFF',0)]:
    for m in [0,.125,.5,.875,1]:
        for n in [0,.15,.8,1,2,4]:
            light = [n,n*.7,n*.4,.55]
            for swizzle in [XYZ,0x100796]:
                for output in range(4):
                    original = (0x09000032,0x100072,output,XYZ,0,swizzle,1,XYZ,2)
                    regs = [light[:],pigment[:],base[:],[0]*4,[m,0,0,0],[0]*4]
                    alpha = regs[output][3]
                    execute(replacement(original,4,(a,i,b,s),a,True),regs)
                    assert regs[output][3]==alpha
                    luma = sum(x*y for x,y in zip(light,[.29891,.58661,.11448]))
                    response = min(1,max(0,.45-.3*luma))
                    for k,x in enumerate(light[:3]):
                        left = x + (target_rgb(a)[k]-x)*response*i/100
                        right = x + (target_rgb(b)[k]-x)*response*s/100
                        want = (left*m+right*(1-m))*pigment[k+(swizzle!=XYZ)]+base[k]
                        assert math.isclose(regs[output][k],want,abs_tol=2e-6)
                    dual_cases += 1
print(f'{dual_cases:,} dual lighting cases passed')
