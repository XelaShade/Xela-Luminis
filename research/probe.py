"""Read-only Dawntrail lighting audit. Run against a local iris.shpk."""
import argparse
import csv
import re
import struct
import sys
from pathlib import Path

# Exact SM5 instruction forms observed in the reference. Reject other layouts.
WEIGHTS = (0x4002, 0x3E990ABB, 0x3F162C13, 0x3DEA747E, 0)
XYZ = 0x100246


def instructions(chunk):
    if len(chunk) < 8 or len(chunk) % 4:
        raise ValueError("Invalid SHEX size")
    words = struct.unpack(f"<{len(chunk)//4}I", chunk)
    if words[1] != len(words):
        raise ValueError("SHEX length mismatch")
    i = 2
    while i < len(words):
        size = (words[i] >> 24) & 127
        if words[i] & 2047 == 53 and i + 1 < len(words):
            size = words[i + 1]
        if not size or i + size > len(words):
            raise ValueError("Invalid instruction length")
        yield words[i:i+size]
        i += size


def pixels(data):
    if data[:4] != b'ShPk':
        raise ValueError("Expected a shader package")
    for index, match in enumerate(re.finditer(b'DXBC', data)):
        start = match.start()
        length, count = struct.unpack_from('<II', data, start + 24)
        if start + length > len(data) or length < 32 + count * 4:
            raise ValueError("Invalid DXBC container")
        for offset in struct.unpack_from(f'<{count}I', data, start + 32):
            if offset + 8 > length:
                raise ValueError("Invalid chunk offset")
            pos = start + offset
            tag, size = struct.unpack_from('<4sI', data, pos)
            if size + offset + 8 > length:
                raise ValueError("Truncated chunk")
            if tag == b'SHEX':
                chunk = data[pos+8:pos+8+size]
                if chunk[2:4] == b'\0\0':
                    yield index, list(instructions(chunk))


def locate(ops):
    for i, dot in enumerate(ops[:-1]):
        if dot[0] != 0x0A000010 or dot[3] != XYZ or dot[5:] != WEIGHTS:
            continue
        for component in range(4):
            dst = 0x100002 | (16 << component)
            src = 0x10000A | (component << 4)
            if (dot[2] == dot[4] and component < 3) or dot[1] != dst or ops[i+1] != (
                0x07000034, dst, dot[2], src, dot[2], 0x4001, 0x3F800000
            ):
                continue
            # The same RGB input feeds an adjacent multiply-add. Require
            # straight-line instructions with no intervening RGB overwrite.
            for j in range(i+2, min(i+5, len(ops))):
                op = ops[j]
                if (op[:2] == (0x09000032, 0x100072)
                        and op[3:5] == dot[3:5] and op[5] in (XYZ, 0x100796) and op[7] == XYZ):
                    yield i, j, dot[4], op[6], ("xyz" if op[5] == XYZ else "yzw"), op[8], op[2]
                    break
                if (len(op) < 3 or op[0] & 2047 not in (50, 56)
                        or op[1] != 0x100072 or op[2] == dot[4]):
                    break


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('shader', type=Path)
    args = parser.parse_args()
    result = []
    total = 0
    try:
        for index, ops in pixels(args.shader.read_bytes()):
            total += 1
            for match in locate(ops):
                result.append((index, *match))
    except (OSError, ValueError, struct.error) as exc:
        parser.error(str(exc))
    out = csv.writer(sys.stdout, lineterminator='\n')
    out.writerow('program dp3 mad light_rgb tint_candidate channels addend output'.split())
    out.writerows(result)
    print(f'{len(result)} candidate sites in {total} pixel programs', file=sys.stderr)
    return 0 if result else 1


if __name__ == '__main__':
    sys.exit(main())
