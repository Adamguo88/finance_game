from pathlib import Path
r=Path(__file__).resolve().parent
s=r/'src'
t=(s/'template.html').read_text()
t=t.replace('/* CSS */','\n'.join((s/f).read_text() for f in ('style.css','minimap.css','item-grid.css','week.css','receipts.css'))).replace('/* SOURCE */','\n;\n'.join((s/f).read_text() for f in ('estate.js','shop.js','week.js','engine.js','map.js','guide.js','inventory-ui.js','item-grid.js','minimap.js','movement.js','week-ui.js','receipts-ui.js','ui.js')))
(r/'dist').mkdir(exist_ok=True)
(r/'dist'/'溪谷小鎮-收攤通知與系統試玩-離線試玩.html').write_text(t,encoding='utf-8')
