"""Check instruction patterns against the audited game revision. Never writes a shader."""
import hashlib
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from probe import pixels, locate

raw=Path(sys.argv[1]).read_bytes()
if hashlib.sha256(raw).hexdigest()!='ea385c20a5868019c1389a14b1588f2fafa0d8848575b2a3df7bc2d51116ef13':
    raise SystemExit('Different shader revision. Re-audit before interpreting these patterns.')
patterns=((0x208006,0,13),(0x208006,0,14),(0x208556,0,14))
hits=[]
programs=dict(pixels(raw))
for i,ops in programs.items():
    matches=[[n for n,op in enumerate(ops) if op[0]&2047==50 and
              any(op[j:j+3]==pattern for j in range(len(op)-2))] for pattern in patterns]
    expected=1 if list(locate(ops)) else 0
    if any(len(m)!=expected for m in matches):
        raise SystemExit('Unexpected operand pattern in '+str(i))
    if expected:
        hits.append(i)
    if i==85:
        print('DXBC 85 ring, rate, intensity instruction indices',matches)
print(len(hits),'programs with all three MAD patterns out of',len(programs))
