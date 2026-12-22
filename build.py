from pathlib import Path
import base64,hashlib,zipfile
root=Path('builder')
scripts=('texture','engine','guide','align','preview','convert')
s=(root/'index.html').read_text(encoding="utf8")
tags=[]
for n in scripts:
 js=(root/(n+".js")).read_text(encoding="utf8")
 tags.append("'sha256-"+base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()+"'")
 s=s.replace('<script src="'+n+'.js"></script>','<script>'+js+'</script>')
s=s.replace("script-src 'self'",'script-src '+' '.join(tags))
assert 'script src' not in s and s.count('</script>')==6
s=s.replace('<!doctype html>', '<!doctype html>\n<!--\n'+Path('LICENSE').read_text(encoding="utf8")+'-->\n')
Path('index.html').write_bytes(s.encode('utf8'))
import re
assert re.findall(r'<script>(.*?)</script>',s,re.S)==[(root/(n+'.js')).read_text(encoding='utf8') for n in scripts]
dist=Path('dist')
dist.mkdir(exist_ok=True)
(dist/'Eye-Studio-1.3.html').write_bytes(s.encode())
with zipfile.ZipFile(dist/'Xela-Luminis-Eye-Studio-v1.3.0-source.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in ['LICENSE','README.md','RELEASE.md','EYE-STUDIO.md','build.py','index.html','.gitignore','.gitattributes','.github/workflows/check.yml',*sorted(root.glob('*.js')),root/'index.html',*sorted(Path('tests').glob('*.cjs'))]:
  z.writestr(zipfile.ZipInfo(str(f).replace(chr(92),'/')),Path(f).read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
