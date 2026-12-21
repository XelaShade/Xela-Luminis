"""Python 3.10+. Optional arguments are a local source material and test pack."""
import io, json, struct, sys
from pathlib import Path
from zipfile import ZipFile
from build import package, offsets, RING, POWER, RATE

def verify(data, blob):
    pos = offsets(data)
    with ZipFile(io.BytesIO(blob)) as z:
        assert z.testzip() is None and len(z.namelist()) == 8
        assert not json.loads(z.read('default_mod.json'))['Files']
        g = json.loads(z.read('group_001_iris.json'))
        assert g['DefaultSettings']==0 and len(g['Options'])==5
        paths=set()
        for letter,opt,targets in zip('ABCDE',g['Options'],[(),(0,),(1,),(0,1,0),(0,1,1)]):
            [(game,member)] = opt['Files'].items()
            paths.add(game)
            assert game.endswith('.mtrl') and member=='materials/'+letter+'.mtrl'
            expected = bytearray(data)
            for key,value in zip((RING,RATE,POWER),targets):
                struct.pack_into('<f',expected,pos[key],value)
            assert z.read(member)==expected
        assert len(paths)==1

sample=bytearray(74)
struct.pack_into('<IHxxH',sample,0,0x01030000,len(sample),10)
sample[16:26]=b'iris.shpk\0'
struct.pack_into('<4H',sample,26,12,0,3,0)
for i,key in enumerate((POWER,RING,RATE)):
    struct.pack_into('<IHH',sample,38+8*i,key,i*4,4)
struct.pack_into('<3f',sample,62,1,-2,0)
verify(sample,package(sample,'chara/test/iri.mtrl'))
for at,value in [(16,120),(42,12),(50,0),(44,0),(46,0)]:
    broken=sample.copy()
    broken[at]=value
    try: offsets(broken)
    except ValueError: continue
    raise AssertionError('Accepted bad input')
if len(sys.argv)>1:
    verify(*[Path(f).read_bytes() for f in sys.argv[1:]])
print('Iris controls checks passed')
