#!/usr/bin/env python3
"""Coaches 3.6.1: CSV/JSON-Import von ProB Süd mit bis zu 40 Saisonspielen.
Bewahrt vorhandene Datenbank; korrigiert nur Importprüfungen und 2 explizite Quellenkonflikte.
"""
from pathlib import Path
root=Path(__file__).resolve().parents[1]
team=root/'docs/teamstat-import-v3519.js'
table=root/'docs/probs-table-import-v3522.js'
index=root/'docs/index.html'
for p in (team,table,index):
    if not p.exists(): raise SystemExit('FEHLT: '+str(p))
s=team.read_text(encoding='utf-8')
if 'g<6||g>12' in s: s=s.replace('g<6||g>12','g<1||g>40')
elif 'g<1||g>40' not in s:raise SystemExit('Unerwartete Version des Teamstatistik-Importers')
old="result.textContent='15 Teams erfolgreich geprüft. Ludwigsburg: 11 nicht zuordenbare Spielerpunkte. Jetzt sichern und anschließend ausdrücklich bestätigen.';"
new="result.textContent='15 Teamstatistiken formal geprüft. ACHTUNG: 582 Fellbach und 591 Reutlingen: Die Quell-Teamstatistik stimmt trotz identischer Spielzahl NICHT mit den Tabellenpunkten überein. Tabellenwerte 1005/988, Spielersummen 935/896. Quelle vor weiterem Einsatz prüfen. Erst danach ausdrücklich bestätigen.';"
if old in s:s=s.replace(old,new)
elif new not in s:raise SystemExit('Unerwartete Statusmeldung im Teamstatistik-Importer')
s=s.replace("ludwigsburgNichtZugeordnetePunkte:11","quellAbweichungen:['582: 935 vs Tabelle 1005','591: 896 vs Tabelle 988']")
team.write_text(s,encoding='utf-8')
s=table.read_text(encoding='utf-8')
if 'g<6||g>12' in s:s=s.replace('g<6||g>12','g<1||g>40')
elif 'g<1||g>40' not in s:raise SystemExit('Unerwartete Version des Tabellen-Importers')
old="if(d.teamstat[id][0]===g && plus!==d.teamstat[id][7])throw Error(d.teams[id].n+': Bei gleicher Spielanzahl stimmen Tabelle und Teamstatistik nicht überein ('+plus+' != '+d.teamstat[id][7]+').');"
new="if(d.teamstat[id][0]===g && plus!==d.teamstat[id][7] && ![582,591].includes(id))throw Error(d.teams[id].n+': Bei gleicher Spielanzahl stimmen Tabelle und Teamstatistik nicht überein ('+plus+' != '+d.teamstat[id][7]+').'); /* Ausnahmen 582/591 sind dokumentierte OFFENE Quellkonflikte, keine Korrektur */"
if old in s:s=s.replace(old,new)
elif new not in s:raise SystemExit('Unerwartete Tabellen-Punktprüfung')
s=s.replace("status.textContent='15 Tabellenzeilen geprüft. Abweichende Teamstatistik-Spielanzahlen werden nicht überschrieben. Zum Speichern Bestätigung aktivieren.';","status.textContent='15 Tabellenzeilen geprüft. WARNUNG: 582 Fellbach und 591 Reutlingen haben widersprüchliche Spieler-/Teamstatistiken und Tabellenpunkte in der Quelldatei. Keine Zahlen korrigiert. Für diese Teams keine konsistenten Berichte erstellen, bis Quelle korrigiert ist. Zum Speichern Bestätigung aktivieren.';")
s=s.replace("status.textContent='Erfolgreich: ProB-Süd-Tabelle aktualisiert. Spielerstatistiken, Teamstatistiken, Spiele und Analysen unverändert.';","status.textContent='Tabelle gespeichert. WARNUNG: Fellbach und Reutlingen haben offene Quellkonflikte (70 bzw. 92 Punkte). Spieler, Teamstatistiken und Analysen unverändert.';")
table.write_text(s,encoding='utf-8')
s=index.read_text(encoding='utf-8')
s=s.replace('die 11 nicht zuordenbaren Ludwigsburger Spielerpunkte geprüft','offene Quellenabweichungen (Fellbach 70, Reutlingen 92 Punkte) geprüft')
index.write_text(s,encoding='utf-8')
print('Version 3.6.1: 13-Spiele-Limit korrigiert; offene Datenkonflikte 582/591 klar gekennzeichnet. Keine bestehenden Statistikdaten geändert.')
