from pathlib import Path
root=Path(__file__).resolve().parent
(root/'Xela-Luminis-Inspector-v0.9.4a.html').write_text((root/'index.template').read_text(encoding='utf8').replace('/*CORE*/',(root/'audit.js').read_text(encoding='utf8')),encoding='utf8')
