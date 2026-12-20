"""DXBC container checksum for shader file serialization. No external packages."""
import math
import struct

MASK = 0xffffffff
K = tuple(int(abs(math.sin(i + 1)) * 2**32) for i in range(64))
S = (7,12,17,22)*4 + (5,9,14,20)*4 + (4,11,16,23)*4 + (6,10,15,21)*4


def checksum(container):
    data = container[20:]
    bits = len(data) * 8
    # DXBC uses MD5 rounds with its own final block layout.
    n = len(data) // 64 * 64
    prefix = data[:n]
    tail = data[n:] + b'\x80'
    if len(tail) > 56:
        prefix += tail.ljust(64, b'\0')
        tail = b''
    blocks = prefix + struct.pack('<I', bits) + tail.ljust(56,b'\0') + struct.pack('<I', (bits >> 2) | 1)
    state = (0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476)
    for words in struct.iter_unpack('<16I', blocks):
        a,b,c,d = state
        for i in range(64):
            if i < 16:
                f, j = (b & c) | (~b & d), i
            elif i < 32:
                f, j = (d & b) | (~d & c), (5*i+1)%16
            elif i < 48:
                f, j = b ^ c ^ d, (3*i+5)%16
            else:
                f, j = c ^ (b | ~d), (7*i)%16
            v = (a + f + K[i] + words[j]) & MASK
            a,b,c,d = d,(b + ((v << S[i]) | (v >> (32-S[i])))) & MASK,b,c
        state = tuple((x+y) & MASK for x,y in zip(state,(a,b,c,d)))
    return struct.pack('<4I', *state)
