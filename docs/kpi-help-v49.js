/* Coaches Analyse 4.9 — contextual KPI help, read-only UI enhancement.
   No storage, network requests or dataset modifications. Works on Safari/iPad. */
(function(root){
'use strict';
const entries={
 'ORtg': ['Offensive Rating','Geschätzte eigene Punkte je 100 Ballbesitze. Höher ist besser.','100 × eigene Punkte ÷ geschätzte eigene Ballbesitze.','Ballbesitze werden aus Würfen, Freiwürfen, Offensivrebounds und Turnovers geschätzt; kein Play-by-play.'],
 'DRtg': ['Defensive Rating','Geschätzte gegnerische Punkte je 100 gegnerische Ballbesitze. Niedriger ist besser.','100 × gegnerische Punkte ÷ geschätzte gegnerische Ballbesitze.','Basiert auf gegnerischen Teamwerten; nur bei vollständigem Datenstand auswertbar.'],
 'Net Rating': ['Net Rating','Unterschied zwischen Offensive Rating und Defensive Rating. Positive Werte sind günstig.','ORtg − DRtg.','Bei unserer App sind beide Ratings Schätzungen; nicht mit einer exakten Ballbesitzanalyse gleichsetzen.'],
 'Pace': ['Pace / Spieltempo','Geschätzte durchschnittliche Ballbesitze pro Mannschaft und Spiel. Höhere Werte bedeuten meist ein schnelleres Spiel.','(geschätzte eigene + gegnerische Ballbesitze) ÷ (2 × Spiele).','Die Liga spielt regulär 40 Minuten; Verlängerungen werden in dieser Version nicht gesondert bereinigt.'],
 'eFG%': ['Effective Field Goal Percentage','Wurfquote, bei der ein Dreier wegen seines höheren Punktewerts stärker zählt. Höher ist besser.','(getroffene Feldwürfe + 0,5 × getroffene Dreier) ÷ Feldwurfversuche.','Freiwürfe sind nicht enthalten.'],
 'TS%': ['True Shooting Percentage','Gesamte Abschlusseffizienz eines Spielers oder Teams einschließlich Freiwerfen. Höher ist besser.','Punkte ÷ [2 × (Feldwurfversuche + 0,44 × Freiwurfversuche)].','Der Faktor 0,44 ist eine übliche statistische Näherung.'],
 'AST/TO': ['Assist/Turnover-Quote','Wie viele Assists kommen auf einen Ballverlust? Höher deutet meist auf sicheren Spielaufbau hin.','Assists ÷ Ballverluste.','Bei null Ballverlusten ist die Quote nicht definiert (–). Nur zusammen mit der offensiven Verantwortung interpretieren.'],
 'TOV%': ['Turnover-Rate','Anteil der offensiven Abschlüsse, die durch einen Ballverlust enden. Niedriger ist besser.','Ballverluste ÷ (Feldwurfversuche + 0,44 × Freiwurfversuche + Ballverluste).','Boxscore-Formel, keine exakt beobachteten individuellen Ballbesitze.'],
 'ORB%': ['Offensive Rebound Rate','Anteil der verfügbaren Offensivrebounds, den das Team oder der Spieler holt. Höher ist besser.','Team: eigene Offensivrebounds ÷ (eigene Offensivrebounds + gegnerische Defensivrebounds).','Spielerwert verwendet Einsatzzeit und Teamdurchschnitt; Team-Rebounds können in der Quelle fehlen.'],
 'DRB%': ['Defensive Rebound Rate','Anteil der verfügbaren Defensivrebounds, den das Team oder der Spieler sichert. Höher ist besser.','Team: eigene Defensivrebounds ÷ (eigene Defensivrebounds + gegnerische Offensivrebounds).','Spielerwert ist aus Einsatzzeit und Teamstatistik geschätzt.'],
 'TRB%': ['Total Rebound Rate','Anteil aller verfügbaren Rebounds, den ein Spieler beziehungsweise Team holt.','Eigene Rebounds ÷ insgesamt verfügbare Rebounds; auf Spielerebene mit Spielzeit-Anteil.','Spielerquote ist eine Näherung; nicht erfasste Team-Rebounds wirken sich aus.'],
 'FTr': ['Free Throw Rate','Wie häufig ein Spieler oder Team im Verhältnis zu Feldwürfen an die Freiwurflinie kommt.','Freiwurfversuche ÷ Feldwurfversuche.','Das ist eine Verhältniszahl, keine klassische Wurfquote: Werte über 100 % sind möglich.'],
 'USG%': ['Usage Rate','Geschätzter Anteil der Teamangriffe, den ein Spieler während seiner Einsatzzeit mit Wurf, Freiwurf oder Ballverlust abschließt.','40 × (FGA + 0,44 × FTA + TO) ÷ [Spielminuten × Teamaktionen je Spiel ÷ Spielereinsätze].','Teamaktionen während der tatsächlichen Einsatzzeit sind nicht bekannt; daher nur eine Näherung.'],
 'AST%': ['Assist Rate','Geschätzter Anteil der erfolgreichen Würfe seiner Mitspieler, die ein Spieler per Assist vorbereitet.','Spielerassists im Verhältnis zu geschätzten Mitspieler-Feldkörben während seiner Einsatzzeit.','Errechnet mit Teamdurchschnitt und Minuten, nicht mit tatsächlichen On-Court-Würfen.'],
 'STL%': ['Steal Rate','Geschätzter Anteil gegnerischer Ballbesitze, bei denen der Spieler einen Steal erzielt.','40 × Steals ÷ (Spielminuten × geschätzte Gegner-Ballbesitze pro Spiel).','Die gegnerischen Ballbesitze während der tatsächlichen Spielerminuten sind unbekannt.'],
 'BLK%': ['Block Rate','Geschätzter Anteil gegnerischer Zweipunktwürfe, die der Spieler blockt.','40 × Blocks ÷ (Spielminuten × gegnerische Zweipunktversuche pro Spiel).','Nicht alle Blocks werden gegen Zweipunktwürfe erzielt; der Standardansatz ist eine Näherung.'],
 '3PAr': ['Three-Point Attempt Rate','Anteil aller Feldwurfversuche, die Dreipunktversuche sind. Zeigt den Wurfstil, nicht die Qualität.','Dreipunktversuche ÷ sämtliche Feldwurfversuche.','Eine hohe Quote ist nicht automatisch besser.'],
 '2P%': ['Zweipunktquote','Wie viele Zweipunktwürfe trifft der Spieler?','Getroffene Zweier ÷ Zweipunktversuche.','Nicht mit Effizienz inklusive Dreier oder Freiwürfen verwechseln.'],
 'Punkte / 40': ['Punkte pro 40 Minuten','Punkte hochgerechnet auf 40 Minuten; macht unterschiedliche Einsatzzeiten besser vergleichbar.','40 × Gesamtpunkte ÷ gesamte Spielminuten.','Hochrechnung, keine Prognose für einen tatsächlichen 40-Minuten-Einsatz.'],
 'Assists / 40': ['Assists pro 40 Minuten','Spielgestaltung, bereinigt um unterschiedliche Einsatzzeit.','40 × Assists ÷ gesamte Spielminuten.','Bei wenigen Minuten kann die Hochrechnung stark schwanken.'],
 'Ballverluste / 40': ['Ballverluste pro 40 Minuten','Ballverluste bei vergleichbarer Einsatzzeit. Niedriger ist meist besser.','40 × Ballverluste ÷ gesamte Spielminuten.','Offensive Verantwortung und Usage mit beachten.'],
 'Rebounds / 40': ['Rebounds pro 40 Minuten','Rebound-Produktivität, bereinigt um Einsatzzeit.','40 × Rebounds ÷ gesamte Spielminuten.','Das Reboundangebot hängt stark vom Spielverlauf ab.'],
 'Effizienz / 40': ['Boxscore-Effizienz pro 40 Minuten','Die in der Datenquelle vorhandene Effizienz, auf 40 Minuten normiert.','40 × kumulierte Effizienz ÷ gesamte Spielminuten.','Kein PER und keine vollständige individuelle Leistungsnote.'],
 'Fouls / 40': ['Fouls pro 40 Minuten','Foulbelastung bei vergleichbarer Einsatzzeit.','40 × persönliche Fouls ÷ gesamte Spielminuten.','Kleine Stichproben beachten; nicht jeder Foulpfiff ist schlechte Defense.'],
 'Steals / 40': ['Steals pro 40 Minuten','Erzielte Ballgewinne, auf 40 Minuten normiert.','40 × Steals ÷ gesamte Spielminuten.','Sagt nichts über alle defensiven Aufgaben aus.'],
 'Blocks / 40': ['Blocks pro 40 Minuten','Geblockte Würfe, auf 40 Minuten normiert.','40 × Blocks ÷ gesamte Spielminuten.','Guter Ringschutz ist auch ohne viele Blocks möglich.'],
 'FG%': ['Feldwurfquote','Anteil getroffener Feldwürfe (Zweier und Dreier).','Getroffene Feldwürfe ÷ Feldwurfversuche.','Dreier zählen nicht stärker; dafür eFG% betrachten.'],
 '3P%': ['Dreipunktquote','Anteil getroffener Dreipunktwürfe.','Getroffene Dreier ÷ Dreipunktversuche.','Bei wenigen Würfen sehr schwankungsanfällig.'],
 'FT%': ['Freiwurfquote','Anteil getroffener Freiwürfe.','Getroffene Freiwürfe ÷ Freiwurfversuche.','Bei wenigen Versuchen eingeschränkt aussagekräftig.'],
 'PTS/Sp.': ['Punkte pro Spiel','Durchschnittlich erzielte Punkte je tatsächlich absolviertem Spiel.','Gesamtpunkte ÷ Einsätze.','Anders als Punkte pro 40 Minuten nicht einsatzzeitbereinigt.'],
 'Min/Sp.': ['Minuten pro Spiel','Durchschnittliche Einsatzzeit des Spielers.','Gesamte Spielminuten ÷ Spiele.','Aus CSV-Importen sind Minuten teilweise bereits als Durchschnitt gespeichert.'],
 'Pkt/40': ['Punkte pro 40 Minuten','Wie viele Punkte erzielt der Spieler auf 40 Minuten hochgerechnet?','40 × Gesamtpunkte ÷ gesamte Spielminuten.','Bei kurzen Einsätzen vorsichtig interpretieren.'],
 'AST': ['Assists','Direkte Vorlagen zu getroffenen Feldkörben.','Summe der offiziell erfassten Assists.','Abhängig von Rolle und Ballbesitzen.'],
 'TO': ['Ballverluste','Verlorene Ballbesitze durch Fehlpässe, Regelverstöße oder Ballverlust.','Summe der offiziell erfassten Turnovers.','Absolute Werte hängen stark von Spielzeit und Verantwortung ab.'],
 'Punkte': ['Punkte','Erzielte Punkte, gegebenenfalls als Durchschnitt pro Spiel.','2 × getroffene Zweier + 3 × getroffene Dreier + getroffene Freiwürfe.','Kein direktes Maß für die Scoring-Effizienz.'],
 'Effizienz': ['Boxscore-Effizienz','Die aus dem offiziellen Boxscore übernommene Effizienzkennzahl.','Abhängig von der zugrunde liegenden Boxscore-Definition.','Nicht mit Player Efficiency Rating (PER) gleichsetzen.'],
 'Punktedifferenz': ['Punktedifferenz','Erzielte abzüglich zugelassener Punkte, in der Vergleichsansicht pro Spiel.','(Teampunkte − gegnerische Punkte) ÷ Spiele.','Nicht tempobereinigt; hierfür geschätztes Net Rating verwenden.'],
 'Zugelassene Punkte': ['Gegnerpunkte','Punkte, die der Gegner erzielt hat, in der Teamvergleichsansicht pro Spiel.','Gegnerpunkte ÷ Spiele.','Ein schnelleres Spiel kann die absoluten Punkte erhöhen.'],
 'Erzielte Punkte': ['Erzielte Punkte','Punkte der eigenen Mannschaft, in der Teamvergleichsansicht pro Spiel.','Teampunkte ÷ Spiele.','Für Temponormalisierung Offensive Rating verwenden.']
};
// Normalise displayed names (footnotes, opponent qualifier, sorting arrows and common abbreviations).
function lookup(label){
 let k=String(label||'').trim().replace(/[↕↑↓]/g,'').trim().replace(/[¹²³]/g,'').trim();
 k=k.replace(/\s+Gegner$/i,'').trim();
 if(entries[k])return {key:k,...asObj(entries[k])};
 const alias={'ORtg':'ORtg','DRtg':'DRtg','Net¹':'Net Rating','Net':'Net Rating','ORtg¹':'ORtg','DRtg¹':'DRtg','Pace¹':'Pace','Net Rating¹':'Net Rating','TOV%²':'TOV%','ORB%³':'ORB%','DRB%³':'DRB%','USG%¹':'USG%','AST%¹':'AST%','STL%¹':'STL%','BLK%¹':'BLK%','ORB%²':'ORB%','DRB%²':'DRB%','TRB%²':'TRB%','Pkt/40':'Punkte / 40','TS':'TS%','Punkte / 40':'Punkte / 40','Assists / 40':'Assists / 40'};
 const target=alias[k];return target&&entries[target]?{key:target,...asObj(entries[target])}:null;
}
function asObj(v){return {title:v[0],meaning:v[1],formula:v[2],caveat:v[3]};}
if(typeof module!=='undefined'&&module.exports)module.exports={entries,lookup};
if(!root||!root.document)return;
root.CoachesKpiHelpV49={lookup};
const d=root.document;
function textEl(tag,content){const e=d.createElement(tag);e.textContent=content;return e;}
let popup,heading,meaning,formula,caveat,previousFocus;
function close(){if(!popup||popup.hidden)return;popup.hidden=true;d.removeEventListener('keydown',keyHandler);if(previousFocus&&typeof previousFocus.focus==='function')previousFocus.focus();}
function keyHandler(e){if(e.key==='Escape'){e.preventDefault();close();}else if(e.key==='Tab'&&!popup.hidden){const buttons=popup.querySelectorAll('button:not([disabled])');if(!buttons.length)return;const first=buttons[0],last=buttons[buttons.length-1];if(e.shiftKey&&d.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&d.activeElement===last){e.preventDefault();first.focus();}}}
function open(label,trigger){const info=lookup(label);if(!info)return;previousFocus=trigger;heading.textContent=info.title;meaning.textContent=info.meaning;formula.textContent=info.formula;caveat.textContent=info.caveat;popup.hidden=false;d.addEventListener('keydown',keyHandler);popup.querySelector('.v49-close').focus();}
function ensurePopup(){if(popup)return;popup=d.createElement('div');popup.id='v49-kpi-popup';popup.className='v49-backdrop';popup.hidden=true;
 const dialog=d.createElement('section');dialog.className='v49-dialog';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','v49-kpi-heading');dialog.setAttribute('aria-describedby','v49-kpi-meaning');
 const top=d.createElement('div');top.className='v49-top';heading=textEl('h3','');heading.id='v49-kpi-heading';const x=d.createElement('button');x.type='button';x.className='v49-close';x.textContent='Schließen ×';x.addEventListener('click',close);top.append(heading,x);
 meaning=textEl('p','');meaning.id='v49-kpi-meaning';const f=textEl('div','');f.className='v49-info-block';f.append(textEl('strong','Berechnung'),formula=textEl('p',''));
 const c=textEl('div','');c.className='v49-info-block';c.append(textEl('strong','Einordnung und Grenzen'),caveat=textEl('p',''));
 dialog.append(top,meaning,f,c);popup.appendChild(dialog);popup.addEventListener('click',e=>{if(e.target===popup)close();});d.body.appendChild(popup);}
// Do not inject a button inside a native select/option or other existing interactive control.
const targets=[
 '#v37-compare th','#v37-ranking th','#v37-players th',
 '#v48-table th','#v48-detail .v48-stat > span',
 '#compare .cmp-label',
 '#v48-plot + .v48-note'
];
function annotate(){if(!d.getElementById('app-shell'))return;for(const selector of targets){d.querySelectorAll(selector).forEach(n=>{
 if(n.querySelector('.v49-info'))return;
 const label=n.textContent.trim();let matched=lookup(label);
 if(!matched&&selector==='#v48-plot + .v48-note')return;
 if(!matched)return;
 const btn=d.createElement('button');btn.type='button';btn.className='v49-info';btn.setAttribute('aria-label','Information zu '+matched.title);btn.setAttribute('title','KPI erklären: '+matched.title);btn.textContent='i';
 btn.dataset.kpi=matched.key;btn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();open(btn.dataset.kpi,btn);});n.appendChild(btn);
 });}}
let scheduled=false;
function schedule(){if(scheduled)return;scheduled=true;root.requestAnimationFrame(()=>{scheduled=false;annotate();});}
function init(){ensurePopup();annotate();const observed=['v37-compare','v37-ranking','v37-players','v48-table','v48-detail','compare'];for(const id of observed){const el=d.getElementById(id);if(el)new MutationObserver(schedule).observe(el,{childList:true,subtree:true});}
 // Explain selected sort KPI without changing native select accessibility.
 const select=d.getElementById('v48-sort');if(select&&!d.getElementById('v49-sort-info')){const b=d.createElement('button');b.type='button';b.id='v49-sort-info';b.className='v49-info';b.textContent='i';b.title='Ausgewählte KPI erklären';b.setAttribute('aria-label','Information zur ausgewählten Sortierkennzahl');b.addEventListener('click',()=>open(select.selectedOptions?.[0]?.textContent||'',b));select.insertAdjacentElement('afterend',b);}
 const sc=d.getElementById('v48-plot');if(sc&&!d.getElementById('v49-chart-info')){const b=d.createElement('button');b.type='button';b.id='v49-chart-info';b.className='v49-chart-info';b.textContent='ⓘ TS% und Usage erklären';b.addEventListener('click',()=>open('USG%',b));sc.insertAdjacentElement('beforebegin',b);}
}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init);else init();
})(typeof window!=='undefined'?window:null);
