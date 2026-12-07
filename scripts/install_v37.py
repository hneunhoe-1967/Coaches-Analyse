#!/usr/bin/env python3
"""Install or update read-only Coaches advanced statistics v3.7, without touching saved data."""
from pathlib import Path
root=Path(__file__).resolve().parents[1]
index=root/'docs/index.html'
source=root/'docs/advanced-kpis-v37.js'
css=root/'docs/advanced-kpis-v37.css'
assert index.is_file() and source.is_file() and css.is_file(), 'Expected docs/index.html and the v3.7 assets'
s=index.read_text(encoding='utf-8')
if 'id="analysis"' not in s or 'id="compare"' not in s or '</body>' not in s:
    raise SystemExit('Abbruch: Unbekannte App-Struktur in docs/index.html')
# Installed source code is loaded after core render pipeline.
s=s.replace('</body>','<link rel="stylesheet" href="advanced-kpis-v37.css?v=37">\n<script src="advanced-kpis-v37.js?v=37"></script>\n</body>') if 'advanced-kpis-v37.js' not in s else s
s=s.replace('Datenverwaltung · Version 3.6','Datenverwaltung · Version 3.7')
s=s.replace('Datenverwaltung · Version 3.1','Datenverwaltung · Version 3.7')
index.write_text(s,encoding='utf-8')
for path in [root/'docs/data-audit-v36.js',root/'docs/ux-v3511.js']:
    if path.exists():
        txt=path.read_text(encoding='utf-8').replace('Datenprüfung · Version 3.6','Datenprüfung · Version 3.7').replace('Report · Version 3.6','Report · Version 3.7')
        path.write_text(txt,encoding='utf-8')
print('Coaches-Analyse 3.7: Advanced-KPIs installiert, Datenbestand unverändert. Backup lokal erstellen.')
