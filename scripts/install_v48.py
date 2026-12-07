#!/usr/bin/env python3
"""Idempotent installer for Coaches-Analyse 4.8 player-profile enhancement.
Only edits public frontend files; never reads/writes local browser data.
Requires that the 3.7 advanced KPI module was installed first.
"""
from pathlib import Path
root=Path(__file__).resolve().parents[1]
idx=root/'docs/index.html'
js=root/'docs/player-profiles-v48.js'
css=root/'docs/player-profiles-v48.css'
assert idx.is_file() and js.is_file() and css.is_file(),'Fehlende App- oder v4.8-Dateien.'
s=idx.read_text(encoding='utf-8')
if 'advanced-kpis-v37.js' not in s or 'id="analysis"' not in s:
    raise SystemExit('Abbruch: Zuerst Version 3.7 installieren; Advanced-KPIs-Modul nicht gefunden.')
if '</body>' not in s:raise SystemExit('Abbruch: Unbekannte HTML-Struktur.')
if 'player-profiles-v48.js' not in s:
    s=s.replace('</body>','<link rel="stylesheet" href="player-profiles-v48.css?v=48">\n<script src="player-profiles-v48.js?v=48"></script>\n</body>')
# Avoid stale version labels in the administrative area; do not rename historical JS assets.
import re
s=re.sub(r'Datenverwaltung · Version 3\.(?:1|6|7)', 'Datenverwaltung · Version 4.8',s)
idx.write_text(s,encoding='utf-8')
for fn in ['data-audit-v36.js','advanced-kpis-v37.js','ux-v3511.js']:
    p=root/'docs'/fn
    if not p.exists():continue
    t=p.read_text(encoding='utf-8')
    t=re.sub(r'Datenprüfung · Version 3\.(?:6|7)', 'Datenprüfung · Version 4.8',t)
    t=re.sub(r'Advanced KPIs · Version 3\.7', 'Advanced KPIs · Version 4.8',t)
    t=re.sub(r'Report · Version 3\.(?:6|7)', 'Report · Version 4.8',t)
    p.write_text(t,encoding='utf-8')
print('Coaches-Analyse 4.8 installiert: Spielerprofile, Sortierung, TS/USG-Diagramm. IndexedDB unverändert.')
