"""Synthetic SM5 instruction shapes. No game assets required."""
from pathlib import Path
import runpy
import struct

probe = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'research/probe.py'))
locate = probe['locate']
dot = (0x0A000010, 0x100082, 1, 0x100246, 6, *probe['WEIGHTS'])
floor = (0x07000034, 0x100082, 1, 0x10003A, 1, 0x4001, 0x3F800000)
for signature, channels in [(0x100246, 'xyz'), (0x100796, 'yzw')]:
    mad = (0x09000032, 0x100072, 0, 0x100246, 6, signature, 3, 0x100246, 0)
    expected = (0, 2, 6, 3, channels, 0, 0)
    stream = dot + floor + mad
    chunk = struct.pack('<' + 'I' * (len(stream)+2), 0x50, len(stream)+2, *stream)
    assert list(locate(list(probe['instructions'](chunk)))) == [expected]
    assert not list(locate([dot, floor[:-1]+(0,), mad]))
    assert not list(locate([dot, floor, mad[:4]+(8,)+mad[5:]]))
    assert not list(locate([dot, floor, mad[:5]+(0,)+mad[6:]]))
    overwrite = (0x07000038, 0x100072, 6, 0x100246, 2, 0x100246, 3)
    assert not list(locate([dot, floor, overwrite, mad]))
print('Lighting probe tests passed')
