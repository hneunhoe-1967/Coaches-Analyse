/* Coaches-Analyse 4.10. Current-season league comparison, read-only calculations.
   Master-data import changes only a dedicated field after explicit confirmation. */
(function(root){
'use strict';
const VERSION='4.10', SEASON='2026/27', FIELD='spielerStammdatenV410';
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const ratio=(a,b)=>finite(a)&&finite(b)&&b>0?a/b:null;
const sum=a=>a.reduce((x,y)=>x+y,0);
const norm=x=>String(x??'').normalize('NFC').replace(/\|/g,' ').replace(/\s+/g,' ').trim().toLocaleLowerCase('de');
const key=(id,name)=>String(id)+'|'+norm(name);
const day=x=>{const s=String(x??'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const t=Date.parse(s+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?s:null;};
const age=(birth,ref)=>{
 const a=day(birth),b=day(ref);if(!a||!b||b<a)return null;
 const [y,m,d]=a.split('-').map(Number),year=Number(b.slice(0,4)),now=Date.parse(b);
 const birthday=yr=>Date.UTC(yr,m-1,Math.min(d,new Date(Date.UTC(yr,m,0)).getUTCDate()));
 let last=year;if(now<birthday(last))last--;
 return last-y+(now-birthday(last))/(birthday(last+1)-birthday(last));
};
const validHeight=x=>finite(x)&&x>=140&&x<=250;
const validAge=x=>finite(x)&&x>=13&&x<=65;
const METRICS=[
 ['p2','Zweipunktquote','%',1,'Treffer 2P / Versuche 2P'],
 ['p3','Dreipunktquote','%',1,'Treffer 3P / Versuche 3P'],
 ['fg','Gesamtwurfquote','%',1,'(2P + 3P Treffer) / (2P + 3P Versuche)'],
 ['ft','Freiwurfquote','%',1,'FT Treffer / FT Versuche'],
 ['efg','Effektive Wurfquote (eFG%)','%',1,'(2P Treffer + 1,5 × 3P Treffer) / Feldwurfversuche'],
 ['ts','True Shooting Percentage (TS%)','%',1,'Punkte / [2 × (Feldwurfversuche + 0,44 × FT Versuche)]; Näherung'],
 ['astto','Assists / Turnover','',1,'Assists / Turnover; bei 0 TO nicht definiert'],
 ['tov','Turnover-Rate','%',-1,'TO / (Feldwurfversuche + 0,44 × FT Versuche + TO); Näherung'],
 ['bd','Brettvorteil Verteidigung','',1,'Eigene Defensivrebounds / gegnerische Offensivrebounds'],
 ['bo','Brettvorteil Angriff','',1,'Eigene Offensivrebounds / gegnerische Defensivrebounds'],
 ['drb','Defensive Reboundquote','%',1,'Eigene DR / (eigene DR + gegnerische OR)'],
 ['orb','Offensive Reboundquote','%',1,'Eigene OR / (eigene OR + gegnerische DR)'],
 ['age','Gewichtetes Durchschnittsalter','Jahre',0,'Σ(Alter am Tabellenstichtag × Saisonminuten) / Σ(Saisonminuten)'],
 ['height','Gewichtete Durchschnittsgröße','cm',0,'Σ(Körpergröße × Saisonminuten) / Σ(Saisonminuten)'],
 ['top5','Einsatzzeitanteil Top 5','%',0,'Σ Minuten der 5 meist eingesetzten Spieler / Gesamtminuten'],
 ['top8','Einsatzzeitanteil Top 8','%',0,'Σ Minuten der 8 meist eingesetzten Spieler / Gesamtminuten'],
 ['regular','Regelmäßig eingesetzte Spieler','Spieler',0,'Anzahl Spieler mit mindestens 10 Minuten je absolviertem Mannschaftsspiel (inkl. Nichteinsätzen)']
];
const AGE=[['u22','Unter 22'],['a22','22 bis unter 25'],['a25','Ab 25']];
const HEIGHT=[['h205','Ab 205 cm'],['h200','200 bis unter 205 cm'],['h195','195 bis unter 200 cm'],['h190','190 bis unter 195 cm'],['h0','Unter 190 cm']];
const ageClass=x=>x<22?'u22':x<25?'a22':'a25';
const heightClass=x=>x>=205?'h205':x>=200?'h200':x>=195?'h195':x>=190?'h190':'h0';
function validStat(s){
 return Array.isArray(s)&&s.length>=17&&s.slice(0,16).every(x=>Number.isSafeInteger(x)&&x>=0)&&s[0]>0&&s[1]<=s[2]&&s[3]<=s[4]&&s[5]<=s[6]&&2*s[1]+3*s[3]+s[5]===s[7]&&s[9]+s[10]===s[11];
}
function sport(s,o,row){
 const v={}, issues=[];
 if(!validStat(s)||s[0]!==row[1]||s[7]!==row[5])return {v,issues:['Teamstatistik fehlt oder Spielanzahl/Punkte weichen von Tabelle ab']};
 Object.assign(v,{p2:ratio(s[1],s[2]),p3:ratio(s[3],s[4]),fg:ratio(s[1]+s[3],s[2]+s[4]),ft:ratio(s[5],s[6]),efg:ratio(s[1]+1.5*s[3],s[2]+s[4]),ts:ratio(s[7],2*(s[2]+s[4]+.44*s[6])),astto:ratio(s[8],s[15]),tov:ratio(s[15],s[2]+s[4]+.44*s[6]+s[15])});
 if(validStat(o)&&o[0]===row[1]&&o[7]===row[6]){
  Object.assign(v,{bd:ratio(s[10],o[9]),bo:ratio(s[9],o[10]),drb:ratio(s[10],s[10]+o[9]),orb:ratio(s[9],s[9]+o[10])});
 }else issues.push('Gegnerstatistik fehlt oder stimmt nicht mit Tabelle überein');
 return {v,issues};
}
function minutes(p,imported){
 const m=String(p?.[4]??'').match(/^(\d+):([0-5]\d)$/);
 if(!m||!Number.isSafeInteger(p[3])||p[3]<0)return null;
 const n=Number(m[1])+Number(m[2])/60;
 return (imported?n*p[3]:n);
}
function structure(d,id,row,ref){
 const t=d.teams[id]||{},p=d.spieler?.[id]||[],s=d.teamstat?.[id],v={},issues=[];
 const out={v,issues,coverage:{age:null,height:null},mins:null};
 if(!p.length||t.synthetic===true||!validStat(s)||s[0]!==row[1]||s[7]!==row[5]||p.some(x=>!Number.isSafeInteger(x[11])||x[11]<0)||sum(p.map(x=>x[11]))!==s[7]){
  issues.push('Spieler-/Teamwerte fehlen oder stimmen nicht überein');return out;
 }
 const imported=String(t.importQuelle??'').startsWith('Manueller CSV-Export:');
 const names=p.map(x=>norm(x[1]));
 const m=p.map(x=>minutes(x,imported));
 if(new Set(names).size!==names.length||m.some((x,i)=>!finite(x)||p[i][3]>row[1]||x<0||(!p[i][3]&&x>0))){issues.push('Spielerminuten oder Spieleridentität ungültig');return out;}
 const total=sum(m);out.mins=total;
 // 5 players × 40 minutes, each overtime adds 25 team minutes. Permit 3 minutes
 // max source/rounding deviation, but suppress materially incomplete rotation data.
 const overtime=Math.max(0,Math.round((total-200*row[1])/25));
 const delta=total-200*row[1]-25*overtime;
 if(total<=0||Math.abs(delta)>3){issues.push('Spielzeitlücke: '+delta.toFixed(1)+' Min. gegenüber plausibler Mannschaftssollzeit');return out;}
 if(t.kaderStand&&t.teamstatStand&&day(t.kaderStand)!==day(t.teamstatStand)){
  issues.push('Spieler-/Teamstatistik stammen aus unterschiedlichen Datenständen');return out;
 }
 if(Math.abs(delta)>0.1)issues.push('Spielzeitabweichung '+delta.toFixed(1)+' Min. (Rundung/Quelle; nicht korrigiert)');
 const ordered=m.slice().sort((a,b)=>b-a);
 v.top5=ratio(sum(ordered.slice(0,5)),total);v.top8=ratio(sum(ordered.slice(0,8)),total);
 v.regular=m.filter(x=>x/row[1]>=10).length;
 const masters=d[FIELD]?.saison===SEASON?d[FIELD].players||{}:{};
 const ages=p.map(x=>{const r=masters[key(id,x[1])];const a=age(r?.geburtsdatum,ref);return validAge(a)?a:null;});
 const heights=p.map(x=>{const r=masters[key(id,x[1])];const h=r?.groesseCm;return validHeight(h)?h:null;});
 function weighted(values,kind,classes,classify){
  const known=sum(m.filter((x,i)=>finite(values[i])));
  out.coverage[kind]=ratio(known,total);
  if(m.some((x,i)=>x>0&&!finite(values[i]))){issues.push((kind==='age'?'Geburtsdaten':'Körpergrößen')+' nicht vollständig');return;}
  v[kind]=ratio(sum(m.map((x,i)=>x*(values[i]??0))),total);
  classes.forEach(([k])=>v[k]=ratio(sum(m.filter((x,i)=>finite(values[i])&&classify(values[i])===k)),total));
 }
 weighted(ages,'age',AGE,ageClass);weighted(heights,'height',HEIGHT,heightClass);
 return out;
}
function groups(rows,own,opp){
 const ids=rows.map(r=>String(r[0]));
 return [
 {label:'Platz 1–4',ids:ids.slice(0,4),kind:'group'},
 {label:'Platz 5–9',ids:ids.slice(4,9),kind:'group'},
 {label:'Platz 9–12',ids:ids.slice(8,12),kind:'group'},
 {label:'Platz 13–15',ids:ids.slice(12,15),kind:'group'},
 {label:'Gesamte Liga',ids,kind:'league'},
 {label:'Referenzteam',ids:ids.includes(String(own))?[String(own)]:[],kind:'own'},
 {label:'Gegner',ids:ids.includes(String(opp))?[String(opp)]:[],kind:'opp'}
 ];
}
function average(g,metrics,k){
 const values=g.ids.map(id=>metrics[id]?.v[k]).filter(finite);
 return {value:values.length?sum(values)/values.length:null,n:values.length,total:g.ids.length};
}
function light(value,baseline,direction){
 if(!direction||!finite(value)||!finite(baseline))return null;
 const change=direction*(value-baseline),threshold=Math.max(Math.abs(baseline)*.05,1e-9);
 return change>threshold?'good':change < -threshold?'bad':'neutral';
}
function rank(v,all,direction){
 if(!finite(v)||!direction||!all.length||!all.every(finite))return null;
 return 1+all.filter(x=>direction*(x-v)>1e-9).length;
}
function analyze(d,league,own,opp){
 if(!d||d.saison!==SEASON||league!=='probs')return null;
 const L=d.ligen?.[league],rows=L?.table;
 if(!Array.isArray(rows)||rows.length!==15||new Set(rows.map(r=>String(r[0]))).size!==15)return null;
 const ref=day(L.tableImportStand)||day(L.tableStand)||day(d.stand);
 const metrics=Object.fromEntries(rows.map((row,i)=>{
  const id=String(row[0]),a=d.teams[id]?.synthetic===true?{v:{},issues:['Testdaten werden nicht bewertet']}:sport(d.teamstat?.[id],d.teamstatGegner?.[id],row),b=structure(d,id,row,ref);
  return [id,{row,rank:i+1,v:{...a.v,...b.v},issues:[...a.issues,...b.issues],coverage:b.coverage,mins:b.mins}];
 }));
 return {groups:groups(rows,own,opp),metrics,ref};
}
function template(d,league='probs'){
 const rows=d?.ligen?.[league]?.table||[];
 return {format:'coaches-spielerstammdaten-v410',saison:SEASON,stand:null,quelle:'',spieler:rows.flatMap(r=>(d.spieler?.[r[0]]||[]).map(p=>({teamId:String(r[0]),team:d.teams[r[0]].n,name:String(p[1]).replace('|',' '),geburtsdatum:null,groesseCm:null})))};
}
function validateMaster(p,d){
 if(p?.format!=='coaches-spielerstammdaten-v410'||p.saison!==SEASON||d.saison!==SEASON||!day(p.stand)||typeof p.quelle!=='string'||p.quelle.trim().length<8||!Array.isArray(p.spieler)||!p.spieler.length||p.spieler.length>600)throw Error('Format, Saison, Quellenangabe oder Stichtag fehlen.');
 const validRows=new Map(template(d).spieler.map(x=>[key(x.teamId,x.name),x])),seen=new Set(),result={};
 for(const r of p.spieler){
  const k=key(r.teamId,r.name);if(!validRows.has(k)||seen.has(k)||r.team!==validRows.get(k).team)throw Error('Unbekannte oder doppelte Zuordnung: '+r.team+' / '+r.name);
  seen.add(k);
  if(r.geburtsdatum!=null&&!validAge(age(r.geburtsdatum,p.stand)))throw Error('Ungültiges Geburtsdatum: '+r.name);
  if(r.groesseCm!=null&&!validHeight(r.groesseCm))throw Error('Ungültige Körpergröße: '+r.name);
  if(r.geburtsdatum==null&&r.groesseCm==null)continue;
  result[k]={...(r.geburtsdatum!=null?{geburtsdatum:day(r.geburtsdatum)}:{}),...(r.groesseCm!=null?{groesseCm:r.groesseCm}:{}),stand:day(p.stand),quelle:p.quelle.trim(),...(r.geburtsdatum!=null?{geburtsdatumQuelle:p.quelle.trim(),geburtsdatumStand:day(p.stand)}:{}),...(r.groesseCm!=null?{groesseQuelle:p.quelle.trim(),groesseStand:day(p.stand)}:{})};
 }
 if(!Object.keys(result).length)throw Error('Keine ausgefüllten Stammdaten gefunden.');
 return result;
}
const api={VERSION,METRICS,AGE,HEIGHT,age,ageClass,heightClass,minutes,sport,structure,groups,average,light,rank,analyze,template,validateMaster,FIELD};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(!root?.document)return;
root.CoachesLeagueV410=api;
const doc=root.document,$=id=>doc.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(x,n=1)=>finite(x)?new Intl.NumberFormat('de-DE',{minimumFractionDigits:n,maximumFractionDigits:n}).format(x):'–';
const value=(x,unit)=>finite(x)?fmt(unit==='%'?100*x:x,unit===''?2:unit==='Spieler'?1:1)+(unit?' '+unit:''):'–';
let selected='astto',stage=null;
const gname=(g,d)=>g.kind==='own'||g.kind==='opp'?g.label+': '+(d.teams[g.ids[0]]?.n||'nicht gewählt'):g.label;
const labelFor=k=>METRICS.find(x=>x[0]===k)||[k,[...AGE,...HEIGHT].find(x=>x[0]===k)?.[1]||k,'%',0,'Anteil der dokumentierten Saison-Einsatzzeit in dieser Klasse'];
function comparison(x,d){
 const metric=labelFor(selected),[k,name,unit,dir,formula]=metric;
 const vals=x.groups.map(g=>average(g,x.metrics,k)),base=vals[4];
 const full=base.n===base.total&&base.n>0;
 const all=x.groups[4].ids.map(id=>x.metrics[id].v[k]);
 const max=Math.max(...vals.map(v=>finite(v.value)?v.value:0),.000001);
 const chart=vals.map((a,i)=>{
  const g=x.groups[i],l=dir&&full&&i>=5?light(a.value,base.value,dir):null;
  const r=i>=5?rank(a.value,all,dir):null;
  return '<div class="v410-bar-row '+g.kind+'"><div class="v410-label">'+esc(gname(g,d))+'<small>'+a.n+'/'+a.total+' gültig'+(r!==null?' · Rang '+r+'/'+all.length:'')+'</small></div><div class="v410-track" aria-hidden="true"><div class="v410-fill" style="width:'+((a.value===null?0:a.value)/max*100)+'%"></div></div><div class="v410-value">'+value(a.value,unit)+(l?'<small class="v410-light '+l+'">'+(l==='good'?'● Günstig':l==='bad'?'● Ungünstig':'● Nahe Ligamittel')+'</small>':'')+'</div></div>';
 }).join('');
 const diff=(a,b)=>finite(a)&&finite(b)?(a-b>0?'+':'')+fmt((a-b)*(unit==='%'?100:1),unit===''?2:1)+(unit==='%'?' PP':unit?' '+unit:''):'–';
 $('v410-chart').innerHTML='<h3>'+esc(name)+'</h3><div class="v410-bars">'+chart+'</div><p class="v410-method"><b>Berechnung:</b> '+esc(formula)+'.</p><p class="v410-method">Referenzteam − Gegner: <b>'+diff(vals[5].value,vals[6].value)+'</b> · − Liga: <b>'+diff(vals[5].value,base.value)+'</b> · − Top 4: <b>'+diff(vals[5].value,vals[0].value)+'</b>'+(full?'':' (Ligamittel teilweise)')+'</p>'+
 (dir&&!full?'<p class="v410-warn">Ampel und Rang ausgesetzt: Ligadaten für diesen KPI nicht vollständig.</p>':'');
}
function table(x,d,defs,title){
 const rows=defs.map(([k,name,unit,dir,formula])=>{
  const vals=x.groups.map(g=>average(g,x.metrics,k)),base=vals[4],full=base.n===base.total&&base.n>0;
  return '<tr><th scope="row"><button type="button" class="v410-metric" data-metric="'+k+'" title="'+esc(formula)+'">'+esc(name)+' ⓘ</button></th>'+vals.map((a,i)=>{
   const l=dir&&full&&i>=5?light(a.value,base.value,dir):null;
   return '<td class="'+x.groups[i].kind+'"><span'+(l?' class="v410-light '+l+'" title="'+(l==='good'?'Günstig':l==='bad'?'Ungünstig':'Nahe Ligamittel')+'"':'')+'>'+(l?'● ':'')+value(a.value,unit)+'</span><small>'+a.n+'/'+a.total+' gültig</small></td>';
  }).join('')+'</tr>';
 }).join('');
 return '<details open><summary>'+title+'</summary><div class="v410-scroll"><table><thead><tr><th>KPI</th>'+x.groups.map(g=>'<th class="'+g.kind+'">'+esc(gname(g,d))+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div></details>';
}
function distribution(x,d,defs,title){
 const colors=['#527eae','#75a8c6','#789d87','#d8a65d','#d48056'];
 const rows=x.groups.map(g=>{
  const vs=defs.map(([k])=>average(g,x.metrics,k)),a=vs[0];
  return '<div class="v410-stack-row"><div>'+esc(gname(g,d))+' <small>'+a.n+'/'+a.total+' gültig</small></div><div class="v410-stack">'+(a.n?vs.map((v,i)=>'<div style="width:'+100*v.value+'%;background:'+colors[i]+'" title="'+esc(defs[i][1])+' '+value(v.value,'%')+'">'+(v.value>=.08?fmt(v.value*100,0)+'%':'')+'</div>').join(''):'<span>Keine vollständigen Stammdaten</span>')+'</div></div>';
 }).join('');
 return '<details open><summary>'+title+'</summary><div class="v410-legend">'+defs.map((a,i)=>'<span><i style="background:'+colors[i]+'"></i>'+esc(a[1])+'</span>').join('')+'</div>'+rows+table(x,d,defs.map(([k,l])=>[k,l,'%',0,'Anteil an den dokumentierten Saisonminuten']), 'Werte je Klasse')+'</details>';
}
function render(){
 if(doc.body.dataset.h35Tab!=='ligavergleich')return;
 const d=typeof DATA==='undefined'?null:DATA, st=typeof state==='undefined'?{}:state;
 const out=$('v410-content');
 if(!out)return;
 const x=analyze(d,st.league,st.own,st.opp);
 if(!x){out.innerHTML='<p class="v410-warn">'+(!st.league?'Bitte im Reiter „Spiel“ die Liga auswählen.':'Für Version 4.10 ist der Ligavergleich zunächst ausschließlich für ProB Süd mit 15 Teams und Saison 2026/27 freigegeben.')+'</p>';return;}
 out.innerHTML='<div class="v410-context"><div><small>Saison / Liga</small><strong>2026/27 · ProB Süd</strong></div><div><small>Referenzteam</small><strong>'+esc(d.teams[st.own]?.n||'Nicht gewählt')+'</strong></div><div><small>Gegner</small><strong>'+esc(d.teams[st.opp]?.n||'Nicht gewählt')+'</strong></div></div>'+
 '<p class="v410-method">Tabellen-/Importstichtag: '+esc(x.ref||'nicht dokumentiert')+' · Offizieller Stichtag nicht separat verifiziert. Gruppen nach aktueller Tabelle. Platz 9 zählt bewusst sowohl zu 5–9 als auch 9–12. Jede gültige Mannschaft zählt innerhalb einer Gruppe gleich. Ligamittel enthält jedes Team genau einmal. Teilwerte sind mit n/gesamt gekennzeichnet; fehlend ≠ 0.</p>'+
 '<div class="v410-filter"><label for="v410-select">Kennzahl grafisch vergleichen</label><select id="v410-select">'+METRICS.concat([...AGE,...HEIGHT].map(([k,l])=>[k,l,'%',0])).map(([k,l])=>'<option value="'+k+'"'+(k===selected?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></div><div id="v410-chart"></div>'+
 '<p class="v410-legend"><span class="v410-light good">● Günstig</span><span class="v410-light neutral">● Nahe Ligamittel</span><span class="v410-light bad">● Ungünstig</span> – nur Leistungs-KPIs, Vergleich mit vollständigem Ligamittel: ±5 % relative Toleranz; niedrigere Turnover-Rate ist günstiger. Struktur ohne Ampel.</p>'+
 table(x,d,METRICS.slice(0,12),'A · Sportliche Leistungsfähigkeit')+
 table(x,d,METRICS.slice(12),'B · Mannschaftsstruktur')+
 distribution(x,d,AGE,'Spielzeit nach Altersklassen')+distribution(x,d,HEIGHT,'Spielzeit nach Größenklassen')+
 '<details><summary>Datenqualität und Datenstände</summary><p class="v410-method">Für Alter/Größe werden 100 % der dokumentierten Einsatzminuten mit verifizierten Stammdaten benötigt. Spielzeiten aus CSV sind durchschnittlich je Einsatz und werden mit Einsätzen multipliziert. Bis 3 Minuten Abweichung zur plausiblen Mannschaftssollzeit inkl. Verlängerungen werden transparent toleriert. Alter am Tabellen-/Importstichtag (Dezimaljahre). Keine historische Erfahrung oder Positionen.</p><div class="v410-scroll"><table><thead><tr><th>Team</th><th>Sp.</th><th>Teamstand</th><th>Spielerstand</th><th>Minuten</th><th>Alter abgedeckt</th><th>Größe abgedeckt</th><th>Prüfung</th></tr></thead><tbody>'+Object.entries(x.metrics).sort((a,b)=>a[1].rank-b[1].rank).map(([id,m])=>'<tr><th>'+esc(d.teams[id]?.n||id)+'</th><td>'+m.row[1]+'</td><td>'+esc(d.teams[id]?.teamstatStand||'Basis / offen')+'</td><td>'+esc(d.teams[id]?.kaderStand||'Basis / offen')+'</td><td>'+fmt(m.mins)+'</td><td>'+value(m.coverage.age,'%')+'</td><td>'+value(m.coverage.height,'%')+'</td><td>'+esc(m.issues.join('; ')||'OK')+'</td></tr>').join('')+'</tbody></table></div></details>';
 comparison(x,d);
 $('v410-select').addEventListener('change',e=>{selected=e.target.value;comparison(x,d);});
 out.querySelectorAll('[data-metric]').forEach(b=>b.addEventListener('click',()=>{selected=b.dataset.metric;$('v410-select').value=selected;comparison(x,d);$('v410-chart').scrollIntoView({block:'start'});}));
}
function downloadTemplate(){
 if(typeof DATA==='undefined'||!DATA)return;
 const data=template(DATA);const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=doc.createElement('a');a.href=url;a.download='ProB-Sued-Spielerstammdaten-4.10-Vorlage.json';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function setupImport(){
 const admin=$('data-admin');if(!admin)return;
 const host=doc.createElement('section');host.id='v410-master-import';host.className='v410-panel';
 host.innerHTML='<h3>Spielerstammdaten · Version 4.10</h3><p>Die offiziellen Statistik-CSV enthalten keine Körpergrößen und Geburtsdaten. Lade eine Vorlage mit den lokal vorhandenen ProB-Süd-Spielern herunter, ergänze die offiziell überprüften Werte und die Quelle sowie den Stichtag (JJJJ-MM-TT) und importiere sie hier. Leere Angaben werden nicht als 0 gewertet. Bestehende Team- und Spielerstatistiken bleiben unverändert.</p><button id="v410-template" type="button">JSON-Vorlage herunterladen</button><label>Stammdaten-JSON <input id="v410-file" type="file" accept=".json,application/json"></label><button id="v410-check" type="button">Stammdaten prüfen</button><label><input id="v410-agree" type="checkbox"> Ich habe Spieler, Saison, Quelle und Daten geprüft.</label><button id="v410-save" type="button" disabled>Geprüfte Stammdaten lokal speichern</button><p id="v410-import-status" role="status"></p><div id="v410-preview"></div>';
 admin.append(host);
 const status=$('v410-import-status'),agree=$('v410-agree'),save=$('v410-save');
 function reset(){stage=null;agree.checked=false;save.disabled=true;$('v410-preview').replaceChildren();}
 $('v410-file').addEventListener('change',reset);agree.addEventListener('change',()=>save.disabled=!(stage&&agree.checked));
 $('v410-template').addEventListener('click',downloadTemplate);
 $('v410-check').addEventListener('click',async()=>{reset();try{
  const f=$('v410-file').files?.[0];if(!f||f.size>500000)throw Error('Bitte gültige JSON-Datei unter 500 KB wählen.');
  const p=JSON.parse(await f.text()),d=await localGet('dataset'),v=validateMaster(p,d);
  stage=p;status.textContent=Object.keys(v).length+' Spieler geprüft. Noch nichts gespeichert. Vorhandene nicht-leere Werte werden für diese Spieler nach Bestätigung aktualisiert.';
  $('v410-preview').innerHTML='<details><summary>Geprüfte Zuordnungen anzeigen</summary><div class="v410-scroll"><table><thead><tr><th>Team-ID / Name</th><th>Geburtsdatum</th><th>Größe</th></tr></thead><tbody>'+Object.entries(v).map(([k,r])=>'<tr><td>'+esc(k)+'</td><td>'+esc(r.geburtsdatum||'–')+'</td><td>'+esc(r.groesseCm??'–')+'</td></tr>').join('')+'</tbody></table></div></details>';
 }catch(e){status.textContent='Prüfung fehlgeschlagen: '+e.message;}});
 save.addEventListener('click',async()=>{if(!stage||!agree.checked)return;save.disabled=true;try{
  const d=await localGet('dataset'),v=validateMaster(stage,d),copy=structuredClone(d);
  const old=copy[FIELD]?.saison===SEASON?copy[FIELD].players||{}:{};
  const merged={...old};for(const [k,r] of Object.entries(v))merged[k]={...old[k],...r};
  copy[FIELD]={saison:SEASON,players:merged};validateDataset(copy);await localPut('dataset',copy);uebernehmen(copy);renderAdmin();reset();status.textContent=Object.keys(v).length+' Stammdatensätze gespeichert. Statistiken unverändert. Bitte Daten exportieren.';
 }catch(e){status.textContent='Speichern abgelehnt: '+e.message;save.disabled=false;}});
}
function init(){
 setupImport();
 doc.addEventListener('coach-league-v410-render',render);
 render();
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init);else init();
})(typeof window!=='undefined'?window:null);
