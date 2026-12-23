/* Coaches Analyse 4.8 — Spielerprofile. Read-only and local-first.
   Works with the existing 3.7 advanced calculations and IndexedDB data loaded by the app.
   No changes to imported players, team stats, team roles or user settings. */
(function(root){
'use strict';
const safe=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&b>0?a/b:null;
const r40=(v,mins)=>safe(40*v,mins);
const decimal=(v,d=1)=>v==null||!Number.isFinite(v)?'–':new Intl.NumberFormat('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d}).format(v);
const percentage=v=>v==null||!Number.isFinite(v)?'–':decimal(v*100)+' %';
const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const name=p=>String(p[1]||'Unbekannt').replace('|',' ');
const minuteTotal=(p,imported)=>{
 const m=String(p[4]||'').match(/^(\d+):(\d{2})$/);
 if(!m||Number(m[2])>=60||Number(p[3])<=0)return null;
 const n=Number(m[1])+Number(m[2])/60;
 return imported?n*Number(p[3]):n;
};
function profile(p,s,o,imported){
 if(!Array.isArray(p)||p.length<22||!Number.isInteger(p[3])||p[3]<=0)return null;
 const g=p[3],mins=minuteTotal(p,imported),fga=p[6]+p[8],fgm=p[5]+p[7];
 const actions=fga+.44*p[10]+p[19],teamActions=s?(s[2]+s[4]+.44*s[6]+s[15])/s[0]:null;
 const possibleReb=s&&o?(s[11]+o[11])/s[0]:null;
 const perGame=mins===null?null:mins/g;
 const result={
  p, games:g, mins, mpg:perGame, pts:p[11], ppm:safe(p[11],g),
  pts40:r40(p[11],mins), ast40:r40(p[12],mins), to40:r40(p[19],mins),
  reb40:r40(p[15],mins), eff40:r40(p[20],mins), pf40:r40(p[16],mins),
  steals40:r40(p[18],mins), blocks40:r40(p[17],mins),
  efg:safe(fgm+.5*p[7],fga), ts:safe(p[11],2*(fga+.44*p[10])),
  threeRate:safe(p[8],fga), ftr:safe(p[10],fga), twoPct:safe(p[5],p[6]),
  astto:safe(p[12],p[19]), tov:safe(p[19],actions),
  usage:s&&mins&&teamActions!==null?safe(40*actions,mins*teamActions/g):null,
  astPct:s&&mins? safe(p[12]/g,(perGame/40)*(s[1]+s[3])/s[0]-(p[5]+p[7])/g):null,
  trb:s&&o&&mins&&possibleReb?safe(40*p[15],mins*possibleReb):null,
  orb:s&&o&&mins?safe(40*p[13],mins*(s[9]+o[10])/s[0]):null,
  drb:s&&o&&mins?safe(40*p[14],mins*(s[10]+o[9])/s[0]):null,
  stl:s&&o&&mins?safe(40*p[18],mins*((o[2]+o[4]-o[9]+o[15]+.44*o[6])/o[0])):null,
  blk:s&&o&&mins?safe(40*p[17],mins*(o[2]/o[0])):null
 };
 return result;
}
function validTeam(d,id){
 const s=d?.teamstat?.[id],o=d?.teamstatGegner?.[id],players=d?.spieler?.[id],row=d?.ligen?.probs?.table?.find(r=>String(r[0])===String(id));
 if(!s||!row||!Array.isArray(players)||!players.length)return {ok:false,reason:'Keine vollständigen Mannschafts- und Spielerdaten'};
 if(s[0]!==row[1]||s[7]!==row[5])return {ok:false,reason:'Teamstatistik und Tabelle weichen bei Spielen oder Punkten ab'};
 if(players.some(p=>Number(p[3])>s[0]))return {ok:false,reason:'Spieler hat mehr Einsätze als die Mannschaft Spiele'};
 if(players.reduce((n,p)=>n+(Number(p[11])||0),0)!==s[7])return {ok:false,reason:'Summe der Spielerpunkte stimmt nicht mit Mannschaftspunkten überein'};
 const hasOpp=Array.isArray(o)&&o[0]===row[1]&&o[7]===row[6];
 return {ok:true,s,o:hasOpp?o:null,players,warning:hasOpp?'':'Gegnerdaten fehlen oder sind veraltet; gegnerabhängige Raten entfallen'};
}
const metrics={
 pts40:['Punkte / 40','number'],ast40:['Assists / 40','number'],to40:['Ballverluste / 40','number'],reb40:['Rebounds / 40','number'],
 eff40:['Effizienz / 40','number'],pf40:['Fouls / 40','number'],steals40:['Steals / 40','number'],blocks40:['Blocks / 40','number'],
 ts:['TS%','percent'],efg:['eFG%','percent'],threeRate:['3PAr','percent'],ftr:['FTr','number'],twoPct:['2P%','percent'],
 astto:['AST/TO','number'],tov:['TOV%','percent'],usage:['USG%¹','percent'],astPct:['AST%¹','percent'],
 orb:['ORB%²','percent'],drb:['DRB%²','percent'],trb:['TRB%²','percent'],stl:['STL%¹','percent'],blk:['BLK%¹','percent']
};
const roleMetrics={
 guards:['astto','astPct','to40','usage','ts','pts40','stl'],
 wings:['ts','threeRate','pts40','stl','drb','ftr','pf40'],
 bigs:['orb','drb','twoPct','blk','reb40','pf40','eff40']
};
const format=(key,val)=>metrics[key]?.[1]==='percent'?percentage(val):decimal(val);
const exported={safe,r40,minuteTotal,profile,validTeam,metrics,roleMetrics,format};
if(typeof module!=='undefined'&&module.exports)module.exports=exported;
if(!root||!root.document)return;
root.CoachesPlayersV48=exported;
const doc=root.document,$=id=>doc.getElementById(id);
let selected='',busy=false;
const getData=()=>typeof DATA==='undefined'?null:DATA;
function teamsFor(d){return d?.ligen?.probs?.table?.map(x=>String(x[0]))||[];}
function activeTeam(d){const v=$('v48-team')?.value;return teamsFor(d).includes(v)?v:String(typeof state==='undefined'? '':(state.opp||state.own||''));}
function getProfiles(d,id){
 const check=validTeam(d,id);if(!check.ok)return {check,rs:[]};
 const imported=String(d.teams[id]?.importQuelle||'').startsWith('Manueller CSV-Export:');
 const rs=check.players.map(p=>profile(p,check.s,check.o,imported)).filter(Boolean);
 return {check,rs};
}
function cohort(d,minGames,minMinutes){
 const result=[];
 for(const id of teamsFor(d)){
  const {check,rs}=getProfiles(d,id);
  if(check.ok)for(const p of rs)if(p.games>=minGames&&p.mpg!==null&&p.mpg>=minMinutes&&p.usage!==null&&p.ts!==null)result.push(p);
 }
 return result;
}
function valueLegend(k,v){return '<div class="v48-stat"><span>'+escapeHTML(metrics[k][0])+'</span><strong>'+format(k,v)+'</strong></div>';}
function drawChart(items,ref,focus){
 const ok=items.filter(x=>x.ts!==null&&x.usage!==null&&Number.isFinite(x.ts)&&Number.isFinite(x.usage));
 if(!ok.length)return '<p class="v48-note">Für die gewählte Filterung sind keine TS%-/Usage-Daten verfügbar.</p>';
 const all=ok.concat(ref);
 const bounds=(key,lo,hi,margin)=>{
  const a=all.map(v=>v[key]).filter(Number.isFinite);let min=Math.min(lo,...a),max=Math.max(hi,...a);const pad=(max-min)*margin;
  return [Math.max(0,min-pad),Math.min(1,max+pad)];
 };
 const [xmin,xmax]=bounds('usage',.10,.35,.08),[ymin,ymax]=bounds('ts',.35,.7,.08);
 const px=v=>60+560*(v-xmin)/(xmax-xmin),py=v=>255-212*(v-ymin)/(ymax-ymin);
 const avg=(k)=>{const a=ref.map(x=>x[k]).filter(Number.isFinite);return a.length?a.reduce((s,n)=>s+n,0)/a.length:null};
 const mu=avg('usage'),mt=avg('ts');
 let out='<svg class="v48-chart" viewBox="0 0 680 300" role="img" aria-label="Streudiagramm Usage Rate waagrecht und True Shooting senkrecht. Referenzlinien: Mittelwerte der ligaweit berücksichtigten Spieler.">';
 for(let t=0;t<=4;t++){let y=43+t*53,x=60+t*140;
  out+='<line x1="60" y1="'+y+'" x2="620" y2="'+y+'" class="v48-grid"/><line x1="'+x+'" y1="43" x2="'+x+'" y2="255" class="v48-grid"/>';
  out+='<text x="52" y="'+(y+4)+'" text-anchor="end" class="v48-label">'+Math.round((ymax-(ymax-ymin)*t/4)*100)+'%</text>';
  out+='<text x="'+x+'" y="273" text-anchor="middle" class="v48-label">'+Math.round((xmin+(xmax-xmin)*t/4)*100)+'%</text>';
 }
 if(mu!==null&&mt!==null){out+='<line x1="'+px(mu)+'" x2="'+px(mu)+'" y1="43" y2="255" class="v48-average"/><line x1="60" x2="620" y1="'+py(mt)+'" y2="'+py(mt)+'" class="v48-average"/>'}
 for(const x of ok){const id=String(x.p[0])+'|'+x.p[1];const active=id===focus;
  out+='<circle cx="'+px(x.usage).toFixed(2)+'" cy="'+py(x.ts).toFixed(2)+'" r="'+(active?9:6)+'" class="'+(active?'v48-point-selected':'v48-point')+'"><title>'+escapeHTML(name(x.p))+': TS '+percentage(x.ts)+', Usage '+percentage(x.usage)+'</title></circle>';
 }
 out+='<text x="340" y="298" text-anchor="middle" class="v48-label">Usage Rate →</text><text x="12" y="155" text-anchor="middle" transform="rotate(-90 12 155)" class="v48-label">True Shooting %</text></svg>';
 return out;
}
function render(){
 if(busy)return;busy=true;
 try{
 const host=$('player-profiles-v48'),d=getData();if(!host||!d||typeof state==='undefined')return;
 if(state.league!=='probs'||!state.own||!state.opp){host.hidden=true;return;}host.hidden=false;
 const teamSelect=$('v48-team'),choices=teamsFor(d);const preferred=activeTeam(d);
 if(!choices.includes(teamSelect.value)||teamSelect.options.length!==choices.length){
  const prev=choices.includes(teamSelect.value)?teamSelect.value:preferred;
  teamSelect.innerHTML=choices.map(id=>'<option value="'+id+'">'+escapeHTML(d.teams[id]?.n||id)+'</option>').join('');
  teamSelect.value=prev;
 }
 const id=teamSelect.value,{check,rs}=getProfiles(d,id),status=$('v48-status');
 if(!check.ok){status.textContent=(d.teams[id]?.n||id)+': '+check.reason; $('v48-table').innerHTML='';$('v48-detail').innerHTML='';$('v48-plot').innerHTML='';return;}
 const minGames=Number($('v48-games').value),minMinutes=Number($('v48-minutes').value);
 const sort=$('v48-sort').value,asc=sort==='to40'||sort==='pf40'||sort==='tov';
 const filtered=rs.filter(p=>p.games>=minGames&&p.mpg!==null&&p.mpg>=minMinutes);
 filtered.sort((a,b)=>{const va=a[sort],vb=b[sort];if(va===null)return 1;if(vb===null)return -1;return (asc?va-vb:vb-va)||name(a.p).localeCompare(name(b.p),'de')});
 const ref=cohort(d,minGames,minMinutes);
 status.textContent=filtered.length+' von '+rs.length+' Spielern im Filter; '+ref.length+' ligaweite Vergleichsspieler. '+check.warning;
 const tbody=filtered.map(p=>{
  const key=String(p.p[0])+'|'+p.p[1],active=selected===key;
  return '<tr class="'+(active?'v48-active':'')+'"><td><button type="button" class="v48-player" data-player="'+escapeHTML(key)+'">'+escapeHTML(name(p.p))+'</button></td><td>'+p.games+'</td><td>'+decimal(p.mpg)+'</td><td>'+format(sort,p[sort])+'</td><td>'+percentage(p.ts)+'</td><td>'+percentage(p.usage)+'</td><td>'+decimal(p.pts40)+'</td><td>'+decimal(p.astto)+'</td></tr>';
 }).join('');
 $('v48-table').innerHTML='<div class="v48-scroll"><table><thead><tr><th>Spieler</th><th>Sp.</th><th>Min/Sp.</th><th>'+escapeHTML(metrics[sort][0])+' ↕</th><th>TS%</th><th>USG%</th><th>Pkt/40</th><th>AST/TO</th></tr></thead><tbody>'+tbody+'</tbody></table></div>';
 const selectedProfile=filtered.find(p=>String(p.p[0])+'|'+p.p[1]===selected)||filtered[0];
 if(selectedProfile)selected=String(selectedProfile.p[0])+'|'+selectedProfile.p[1];
 const role=$('v48-role').value;
 $('v48-detail').innerHTML=selectedProfile?'<h4>'+escapeHTML(name(selectedProfile.p))+' · '+escapeHTML(d.teams[id]?.n||id)+'</h4><p class="v48-note">Rollenansicht: '+({guards:'Guards',wings:'Forwards / Wings',bigs:'Center / Bigs'}[role])+' – als Analyseperspektive gewählt, keine automatische Positionsbestimmung.</p><div class="v48-stats">'+roleMetrics[role].map(k=>valueLegend(k,selectedProfile[k])).join('')+'</div>':'<p class="v48-note">Keine Spieler erfüllen die Filterbedingungen.</p>';
 $('v48-plot').innerHTML=drawChart(filtered,ref,selected);
 $('v48-source-note').textContent='TS%, eFG%, 3PAr, FTr und pro-40-Werte: aus Spieler-Boxscores. ¹ USG%, AST%, STL%, BLK%: geschätzt mit Team-/Gegnerwerten und 40-Minuten-Annahme. ² Reboundraten: geschätzt, Team-Rebounds können fehlen. Plus/Minus aus fehlenden Spielen wird bewusst nicht hochgerechnet. Referenzlinien sind arithmetische Mittel der gefilterten Ligaspieler ohne Positionsannahme.';
 }finally{busy=false;}
}
function init(){
 const base=$('advanced-v37');if(!base||$('player-profiles-v48'))return;
 const host=doc.createElement('section');host.id='player-profiles-v48';host.className='v48-panel';host.hidden=true;
 host.innerHTML='<h2>Spielerprofile · Version 4.11</h2><p class="v48-note">Spielerentwicklung, Scouting und individuell sortierbare ProB-Süd-Rangliste</p>'+
 '<div class="v48-controls"><label>Mannschaft <select id="v48-team"></select></label><label>Sortieren nach <select id="v48-sort">'+Object.entries(metrics).map(([k,v])=>'<option value="'+k+'"'+(k==='ts'?' selected':'')+'>'+escapeHTML(v[0])+'</option>').join('')+'</select></label><label>Mindestens Spiele <select id="v48-games"><option value="1">1</option><option value="3">3</option><option value="5" selected>5</option><option value="8">8</option></select></label><label>Mindestens Minuten/Sp. <select id="v48-minutes"><option value="0">0</option><option value="10" selected>10</option><option value="15">15</option><option value="20">20</option></select></label></div>'+
 '<p id="v48-status" role="status" class="v48-note"></p><div id="v48-table"></div>'+
 '<details open><summary>Spielerprofil nach Aufgabenbereich</summary><div class="v48-controls"><label>Rollenansicht <select id="v48-role"><option value="guards">Guards</option><option value="wings">Forwards / Wings</option><option value="bigs">Center / Bigs</option></select></label></div><div id="v48-detail"></div></details>'+
 '<details open><summary>Scoring-Diagramm: TS% und Usage Rate</summary><div id="v48-plot"></div><p class="v48-note">Jeder Punkt steht für einen Spieler der gewählten Mannschaft. Gestrichelte Linien markieren den Durchschnitt der verfügbaren, ausreichend eingesetzten Ligaspieler.</p></details>'+
 '<p id="v48-source-note" class="v48-note"></p>';
 base.insertAdjacentElement('afterend',host);
 for(const id of ['v48-team','v48-sort','v48-games','v48-minutes','v48-role'])$(id).addEventListener('change',()=>{if(id==='v48-team')selected='';render();});
 $('v48-table').addEventListener('click',e=>{const b=e.target.closest('button[data-player]');if(!b)return;selected=b.dataset.player;render();});
 // The existing 3.7 module already updates its compare table when the selection or local dataset changes.
 const compare=$('v37-compare');if(compare)new MutationObserver(()=>root.requestAnimationFrame(render)).observe(compare,{childList:true});
 for(const id of ['league','own','opp'])$(id)?.addEventListener('change',()=>root.requestAnimationFrame(render));
 root.requestAnimationFrame(render);
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init);else init();
})(typeof window!=='undefined'?window:null);
