from pathlib import Path
r=Path(__file__).resolve().parent
s=r/'src'
t=(s/'template.html').read_text()
t=t.replace('/* CSS */','\n'.join((s/f).read_text() for f in ('style.css','minimap.css','item-grid.css','week.css','receipts.css','orders.css','cars.css'))).replace('/* SOURCE */','\n;\n'.join((s/f).read_text() for f in ('tenancy.js','corporate.js','equipment.js','estate.js','shop.js','week.js','orders.js','cars.js','workshop.js','haul.js','engine.js','map.js','guide.js','inventory-ui.js','item-grid.js','minimap.js','movement.js','week-ui.js','receipts-ui.js','orders-ui.js','cars-ui.js','tenancy-ui.js','corporate-ui.js','equipment-ui.js','workshop-ui.js','haul-ui.js','ui.js')))
out=r/'dist'
out.mkdir(exist_ok=True)
data=t.encode('utf-8')
for name in ('index.html','溪谷小鎮-市場設備行-離線試玩.html'):
    (out/name).write_bytes(data)
