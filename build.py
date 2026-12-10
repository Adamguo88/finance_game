from pathlib import Path
r=Path(__file__).resolve().parent
s=r/'src'
t=(s/'template.html').read_text()
t=t.replace('/* CSS */','\n'.join((s/f).read_text() for f in ('style.css','minimap.css','item-grid.css','week.css','receipts.css','cars.css','planner.css'))).replace('/* SOURCE */','\n;\n'.join((s/f).read_text() for f in ('tenancy.js','district.js','corporate.js','equipment.js','estate.js','shop.js','week.js','pulse.js','supply.js','fleet.js','cars.js','workshop.js','haul.js','capacity.js','depot.js','auction.js','coop.js','relay.js','store.js','menu-season.js','menu-counter.js','baylet.js','goal.js','pair.js','manager.js','growth.js','pledge.js','recovery.js','cashwave.js','bridge.js','crew.js','street.js','engine.js','map.js','guide.js','inventory-ui.js','item-grid.js','minimap.js','movement.js','week-ui.js','receipts-ui.js','cars-ui.js','fleet-ui.js','pulse-ui.js','supply-ui.js','tenancy-ui.js','district-ui.js','corporate-ui.js','equipment-ui.js','workshop-ui.js','haul-ui.js','capacity-ui.js','depot-ui.js','auction-ui.js','coop-ui.js','relay-ui.js','store-ui.js','menu-season-ui.js','menu-counter-ui.js','baylet-ui.js','goal-ui.js','pair-ui.js','manager-ui.js','growth-ui.js','pledge-ui.js','recovery-ui.js','cashwave-ui.js','bridge-ui.js','crew-ui.js','street-ui.js','planner.js','planner-ui.js','ui.js')))
out=r/'dist'
out.mkdir(exist_ok=True)
data=t.encode('utf-8')
for name in ('index.html','溪谷小鎮-這餐怎麼配-離線試玩.html'):
    (out/name).write_bytes(data)
