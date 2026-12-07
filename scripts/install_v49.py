#!/usr/bin/env python3
"""Install Coaches-Analyse 4.9 contextual KPI descriptions, idempotently.
Does not access user browser storage or change existing KPI formulas.
"""
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
index=root/'docs/index.html'
for p in (index,root/'docs/advanced-kpis-v37.js',root/'docs/player-profiles-v48.js',root/'docs/kpi-help-v49.js',root/'docs/kpi-help-v49.css'):
    if not p.is_file():raise SystemExit('Abbruch: Fehlende Datei: '+str(p))
s=index.read_text(encoding='utf-8')
if '</body>' not in s:raise SystemExit('Abbruch: HTML-Seite unerwartet.')
if 'kpi-help-v49.js' not in s:
    s=s.replace('</body>','<link rel="stylesheet" href="kpi-help-v49.css?v=49">\n<script src="kpi-help-v49.js?v=49"></script>\n</body>')
s=re.sub(r'Datenverwaltung · Version (?:3\.[0-9]+|4\.8)', 'Datenverwaltung · Version 4.9', s)
index.write_text(s,encoding='utf-8')
print('Version 4.9 installiert: KPI-Info-Popups. Kein Import und keine Änderung der lokalen Daten.')
