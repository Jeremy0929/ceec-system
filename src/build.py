"""組合程式：python3 src/build.py
輸出 release/ceec-system-<版本>.html 與 release/version.json。只用 Python 標準函式庫。"""
import hashlib, json, pathlib, sys
SRC = pathlib.Path(__file__).resolve().parent
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else SRC.parent / 'release'
FILES = ['core.js', 'engine1.js', 'engine2.js', 'cfg.js', 'office.js', 'docs.js', 'steps.js', 'fs.js', 'ver.js', 'prof.js', 'ui.js', 'forms.js', 'demo.js', 'upd.js', 'main.js']
read = lambda f: (SRC / f).read_text(encoding='utf8')
ver = json.loads(read('version.json'))
js = "'use strict';\nconst ZIPTXT=" + json.dumps(read('zip.txt').strip(), ensure_ascii=False) + ';\n' + '\n'.join(read(f) for f in FILES)
bundle = json.dumps({'v': ver['version'], 'date': ver['date'], 'notes': ver['notes'], 'shell': 1, 'css': read('style.css'), 'js': js}, ensure_ascii=False).replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')
csp = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src https://raw.githubusercontent.com/Jeremy0929/ceec-system/; form-action 'none'; base-uri 'none'"
html = f'''<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="{csp}">
<title>企推班務流程系統</title></head><body><header id="hd"></header><main id="main"></main><div id="modal"></div><div id="toast" role="status"></div>
<script type="application/json" id="bundle">{bundle}</script>
<script>
{read('boot.js')}</script></body></html>
'''
data = html.encode('utf8')
OUT.mkdir(parents=True, exist_ok=True)
name = f"ceec-system-{ver['version']}.html"
(OUT / name).write_bytes(data)
info = {'version': ver['version'], 'date': ver['date'], 'notes': ver['notes'], 'file': name, 'size': len(data), 'sha256': hashlib.sha256(data).hexdigest(), 'shell': 1}
(OUT / 'version.json').write_text(json.dumps(info, ensure_ascii=False, indent=1) + '\n', encoding='utf8')
print(name, len(data), info['sha256'])
