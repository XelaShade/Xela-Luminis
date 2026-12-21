from pathlib import Path
import base64,hashlib,zipfile
root=Path('builder')
scripts=('texture','engine','guide','align','preview','convert')
s=(root/'index.html').read_text()
tags=[]
for n in scripts:
 js=(root/(n+".js")).read_text()
 tags.append("'sha256-"+base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()+"'")
 s=s.replace('<script src="'+n+'.js"></script>','<script>'+js+'</script>')
s=s.replace("script-src 'self'",'script-src '+' '.join(tags))
assert 'script src' not in s and s.count('</script>')==6
p='Xela-Luminis-Eye-Studio-v1.1.0'
s=s.replace('<!doctype html>', '<!doctype html>\n<!--\n'+Path('LICENSE').read_text()+'-->\n')
Path('index.html').write_bytes(s.encode('utf8'))
with zipfile.ZipFile(p+'-source.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in [Path('LICENSE'),Path('RELEASE.md'),Path('EYE-STUDIO.md'),Path('build.py'),*(root/(n+'.js') for n in scripts),root/'index.html',*Path('tests').glob('*.cjs')]:
  z.write(f)
with zipfile.ZipFile(p+'-source.zip') as z:assert z.testzip() is None
