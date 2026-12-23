/* Coaches Analyse 3.7 — Advanced KPIs. Local-first, read-only.
   No files are uploaded or saved. Ratings use estimated possessions, not play-by-play. */
(function(root){
'use strict';
const safe=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&b>0?a/b:null;
const calc={
 safe,
 possessions:s=>s? s[2]+s[4]-s[9]+s[15]+.44*s[6]:null,
 efg:s=>s?safe(s[1]+s[3]*1.5,s[2]+s[4]):null,
 ts:s=>s?safe(s[7],2*(s[2]+s[4]+.44*s[6])):null,
 astto:s=>s?safe(s[8],s[15]):null,
 tov:s=>s?safe(s[15],s[2]+s[4]+.44*s[6]+s[15]):null,
 ftr:s=>s?safe(s[6],s[2]+s[4]):null,
 orb:(s,o)=>s&&o?safe(s[9],s[9]+o[10]):null,
 drb:(s,o)=>s&&o?safe(s[10],s[10]+o[9]):null,
 trb:(s,o)=>s&&o?safe(s[11],s[11]+o[11]):null,
 ortg:s=>s?safe(100*s[7],calc.possessions(s)):null,
 drtg:o=>o?safe(100*o[7],calc.possessions(o)):null,
 net:(s,o)=>{const a=calc.ortg(s),b=calc.drtg(o);return a===null||b===null?null:a-b;},
 pace:(s,o)=>{if(!s||!o||s[0]!==o[0])return null;const p=calc.possessions(s),q=calc.possessions(o);return p===null||q===null?null:(p+q)/(2*s[0]);},
 playerEfg:p=>safe(p[5]+1.5*p[7],p[6]+p[8]),
 playerTs:p=>safe(p[11],2*(p[6]+p[8]+.44*p[10])),
 playerAstTo:p=>safe(p[12],p[19]),
 playerTov:p=>safe(p[19],p[6]+p[8]+.44*p[10]+p[19]),
 playerFtr:p=>safe(p[10],p[6]+p[8]),
 // Total minutes in imported CSV are *average* minutes per game; base files store total minutes.
 playerTotalMinutes:(p,imported)=>{
  const m=String(p[4]||'').match(/^(\d+):(\d{2})$/);
  if(!m)return null;
  const minutes=Number(m[1])+Number(m[2])/60;
  return imported?minutes*p[3]:minutes;
 },
 usage:(p,s,minutes)=>{
  if(!s||!minutes||!p[3]||!s[0])return null;
  const teamPerGame=(s[2]+s[4]+.44*s[6]+s[15])/s[0];
  return safe(40*(p[6]+p[8]+.44*p[10]+p[19]),minutes*teamPerGame/p[3]);
 },
 astRate:(p,s,minutes)=>{
  if(!s||!minutes||!p[3]||!s[0])return null;
  const teamFgmPerGame=(s[1]+s[3])/s[0];
  const minPerGame=minutes/p[3];
  return safe(p[12]/p[3],(minPerGame/40)*teamFgmPerGame-(p[5]+p[7])/p[3]);
 },
 playerRebRate:(p,s,o,minutes,field)=>{
  if(!s||!o||!minutes||!p[3]||!s[0])return null;
  const perGame= field==='orb'?(s[9]+o[10])/s[0]:field==='drb'?(s[10]+o[9])/s[0]:(s[11]+o[11])/s[0];
  const value=field==='orb'?p[13]:field==='drb'?p[14]:p[15];
  return safe(40*value,minutes*perGame);
 },
 playerStealRate:(p,o,minutes)=>o&&o[0]&&minutes?safe(40*p[18],minutes*(calc.possessions(o)/o[0])):null,
 playerBlockRate:(p,o,minutes)=>o&&o[0]&&minutes?safe(40*p[17],minutes*(o[2]/o[0])):null,
};
if(typeof module!=='undefined'&&module.exports)module.exports=calc;
if(!root||!root.document)return;
root.CoachesAdvancedV37=calc;
const doc=root.document;
const el=id=>doc.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,n=1)=>v===null||!Number.isFinite(v)?'–':new Intl.NumberFormat('de-DE',{minimumFractionDigits:n,maximumFractionDigits:n}).format(v);
const percent=v=>v===null?'–':fmt(100*v)+' %';
const normal=v=>fmt(v);
const signed=v=>v===null?'–':(v>0?'+':'')+fmt(v);
function available(d,id){
 const s=d.teamstat?.[id],o=d.teamstatGegner?.[id],row=d.ligen?.probs?.table?.find(r=>String(r[0])===String(id));
 const stale=[];
 if(!Array.isArray(s)||s.length<17||!row)return {valid:false,stale:['Teamdaten fehlen']};
 if(!o||o.length<17)stale.push('gegnerische Teamstatistik fehlt');
 if(s[0]!==row[1])stale.push('Teamspiele stimmen nicht mit Tabelle überein');
 if(s[7]!==row[5])stale.push('Teampunkte stimmen nicht mit Tabelle überein');
 if(o&&o[0]!==row[1])stale.push('Gegnerspiele stimmen nicht mit Tabelle überein');
 if(o&&o[7]!==row[6])stale.push('Gegnerpunkte stimmen nicht mit Tabelle überein');
 const players=d.spieler?.[id]||[];
 const sum=players.reduce((a,p)=>a+Number(p[11]||0),0);
 if(players.length&&sum!==s[7])stale.push('Spielerpunkte stimmen nicht mit Team überein');
 return {valid:stale.length===0,s,o,row,stale,players};
}
function metrics(q){const {s,o}=q;return {
 'ORtg¹':calc.ortg(s),'DRtg¹':calc.drtg(o),'Net Rating¹':calc.net(s,o),'Pace¹':calc.pace(s,o),
 'eFG%':calc.efg(s),'TS%':calc.ts(s),'AST/TO':calc.astto(s),
 'TOV%²':calc.tov(s),'ORB%³':calc.orb(s,o),'DRB%³':calc.drb(s,o),
 'FTr':calc.ftr(s),'eFG% Gegner':calc.efg(o),
 'TOV% Gegner²':calc.tov(o),'ORB% Gegner³':calc.orb(o,s),'FTr Gegner':calc.ftr(o)
};}
const order=['ORtg¹','DRtg¹','Net Rating¹','Pace¹','eFG%','TS%','AST/TO','TOV%²','ORB%³','DRB%³','FTr','eFG% Gegner','TOV% Gegner²','ORB% Gegner³','FTr Gegner'];
const pctNames=new Set(['eFG%','TS%','TOV%²','ORB%³','DRB%³','FTr','eFG% Gegner','TOV% Gegner²','ORB% Gegner³','FTr Gegner']);
const renderValue=(k,v)=>pctNames.has(k)?percent(v):k==='Net Rating¹'?signed(v):normal(v);
function name(d,id){return d.teams?.[id]?.n||String(id)}
function doRender(){
 const box=el('advanced-v37');if(!box||typeof DATA==='undefined'||!DATA||typeof state==='undefined')return;
 const id=state.own,opp=state.opp;
 if(state.league!=='probs'||!id||!opp){box.hidden=true;return;}
 box.hidden=false;
 const d=DATA,a=available(d,id),b=available(d,opp),both=a.valid&&b.valid;
 const status=el('v37-status');
 const issues=[...(!a.valid?[name(d,id)+': '+a.stale.join(', ')]:[]),...(!b.valid?[name(d,opp)+': '+b.stale.join(', ')]:[])];
 status.textContent=both?'Die Teamwerte sind mit Tabelle und Spielern abgeglichen. Die mit ¹ und ² bezeichneten Kennzahlen verwenden geschätzte Ballbesitze.':
 'Keine vollständige Advanced-Auswertung: '+issues.join(' | ')+'. Bitte lokale Daten prüfen und fehlende Werte importieren.';
 const table=el('v37-compare');
 if(!both){table.innerHTML='<p class="v37-empty">Die erweiterten Team-KPIs werden erst angezeigt, wenn eigene und gegnerische Statistiken beider Mannschaften zum selben Tabellenstand passen.</p>'}
 else {const am=metrics(a),bm=metrics(b);
 table.innerHTML='<table><thead><tr><th>KPI</th><th>'+esc(name(d,id))+'</th><th>'+esc(name(d,opp))+'</th></tr></thead><tbody>'+order.map(k=>'<tr><th scope="row">'+esc(k)+'</th><td>'+renderValue(k,am[k])+'</td><td>'+renderValue(k,bm[k])+'</td></tr>').join('')+'</tbody></table>';
 }
 const ranking=el('v37-ranking');
 const valid=d.ligen.probs.table.map(r=>({id:String(r[0]),q:available(d,String(r[0]))})).filter(x=>x.q.valid);
 ranking.innerHTML='<p class="v37-help">'+valid.length+' von 15 Teams mit vollständigen, tabellenkonformen Daten. Fehlende Teams werden nicht bewertet.</p>'+
 '<div class="v37-scroll"><table><thead><tr><th>Pl.</th><th>Team</th><th>Net¹</th><th>ORtg¹</th><th>DRtg¹</th><th>TS%</th><th>AST/TO</th></tr></thead><tbody>'+
 valid.map(x=>({id:x.id,m:metrics(x.q)})).sort((x,y)=>(y.m['Net Rating¹']??-Infinity)-(x.m['Net Rating¹']??-Infinity)).map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(name(d,x.id))+'</td><td>'+signed(x.m['Net Rating¹'])+'</td><td>'+normal(x.m['ORtg¹'])+'</td><td>'+normal(x.m['DRtg¹'])+'</td><td>'+percent(x.m['TS%'])+'</td><td>'+normal(x.m['AST/TO'])+'</td></tr>').join('')+'</tbody></table></div>';
 const sel=el('v37-player-team');
 const prior=sel.value;
 sel.innerHTML=[id,opp].map(k=>'<option value="'+esc(k)+'">'+esc(name(d,k))+'</option>').join('');
 sel.value=([String(id),String(opp)].includes(prior)?prior:String(opp));
 renderPlayers();
}
function renderPlayers(){
 const d=typeof DATA==='undefined'?null:DATA,sel=el('v37-player-team'),out=el('v37-players');if(!d||!sel||!out)return;
 const id=sel.value,q=available(d,id);
 if(!q.valid){out.innerHTML='<p class="v37-empty">Keine berechenbaren Spieler-KPIs, solange Team-, Gegner- oder Spielerwerte nicht übereinstimmen.</p>';return;}
 const t=d.teams[id]||{},imported=typeof t.importQuelle==='string'&&t.importQuelle.startsWith('Manueller CSV-Export:');
 const minimum=Number(el('v37-min-games')?.value||0);
 const rs=q.players.filter(p=>p[3]>=minimum&&p[3]>0).map(p=>{
  const minutes=calc.playerTotalMinutes(p,imported),usage=calc.usage(p,q.s,minutes),ast=calc.astRate(p,q.s,minutes),orb=calc.playerRebRate(p,q.s,q.o,minutes,'orb');
  return {p,minutes,usage,ast,orb,ts:calc.playerTs(p),efg:calc.playerEfg(p),astto:calc.playerAstTo(p),tov:calc.playerTov(p),reb:calc.playerRebRate(p,q.s,q.o,minutes,'total')};
 }).sort((a,b)=>b.p[11]-a.p[11]);
 const warnings=["¹ Team-Ballbesitze und Pace sind Boxscore-Schätzungen (0,44 × FTA).", "² TOV% verwendet die Four-Factors-Formel, nicht exakt gezählte Ballbesitze.", "³ Team-Rebounds können je nach Quelle fehlen.","Spieler-USG%, AST% und Reboundrate sind Näherungen: Die Teamwerte während individueller Einsatzminuten sind unbekannt; 40 Minuten je regulärem Spiel werden angenommen."];
 if(['582','591'].includes(id))warnings.push('Bei Reutlingen/Fellbach fehlen aus dem nachgetragenen Spiel exakte Sekunden und Plus/Minus.');
 out.innerHTML='<div class="v37-scroll"><table><thead><tr><th>Spieler</th><th>Sp.</th><th>Min/Sp.</th><th>PTS/Sp.</th><th>eFG%</th><th>TS%</th><th>AST/TO</th><th>TOV%²</th><th>USG%¹</th><th>AST%¹</th><th>TRB%³</th></tr></thead><tbody>'+rs.map(x=>{
 const p=x.p,mins=x.minutes===null?null:x.minutes/p[3];return '<tr><td>'+esc(String(p[1]).replace('|',' '))+'</td><td>'+p[3]+'</td><td>'+normal(mins)+'</td><td>'+normal(p[11]/p[3])+'</td><td>'+percent(x.efg)+'</td><td>'+percent(x.ts)+'</td><td>'+normal(x.astto)+'</td><td>'+percent(x.tov)+'</td><td>'+percent(x.usage)+'</td><td>'+percent(x.ast)+'</td><td>'+percent(x.reb)+'</td></tr>';
 }).join('')+'</tbody></table></div><p class="v37-help">'+warnings.join(' ')+' Bei 0 Ballverlusten bleibt AST/TO undefiniert (–).</p>';
}
function init(){
 const host=el('analysis');if(!host||el('advanced-v37'))return;
 const section=doc.createElement('section');section.id='advanced-v37';section.className='v37-panel';section.hidden=true;
 section.innerHTML='<h2>Advanced KPIs · Version 4.10</h2><p class="v37-sub">Vergleich auf Basis der lokal gespeicherten Saisonwerte · ProB Süd</p><p id="v37-status" role="status" class="v37-status"></p><details open><summary>Teamvergleich und Four Factors</summary><div id="v37-compare" class="v37-scroll"></div></details><details><summary>Ligavergleich: alle 15 Teams</summary><div id="v37-ranking"></div></details><details><summary>Erweiterte Spieleranalyse</summary><div class="v37-controls"><label>Mannschaft <select id="v37-player-team"></select></label><label>Mindestens <select id="v37-min-games"><option value="1">1 Einsatz</option><option value="3">3 Einsätze</option><option value="5" selected>5 Einsätze</option><option value="8">8 Einsätze</option></select></label></div><div id="v37-players"></div></details><p class="v37-help">Nur lesende Berechnungen: keine Änderungen an importierten Daten. Rate-/Rating-Formeln sind Näherungen und keine Play-by-play-basierten Werte.</p>';
 host.appendChild(section);
 el('v37-player-team').addEventListener('change',renderPlayers);
 el('v37-min-games').addEventListener('change',renderPlayers);
 const cmp=el('compare');if(cmp){new MutationObserver(()=>{root.requestAnimationFrame(doRender)}).observe(cmp,{childList:true});}
 // Updates from import renderAdmin() also call uebernehmen() -> render() -> #compare mutation.
 for(const id of ['league','own','opp'])el(id)?.addEventListener('change',()=>root.requestAnimationFrame(doRender));
 root.requestAnimationFrame(doRender);
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init);else init();
})(typeof window!=='undefined'?window:null);
