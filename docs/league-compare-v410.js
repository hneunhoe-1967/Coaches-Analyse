/* Coaches-Analyse 4.11. Current-season league comparison, read-only calculations.
   Master-data import changes only a dedicated field after explicit confirmation. */
(function(root){
'use strict';
const VERSION='4.11', SEASON='2026/27', FIELD='spielerStammdatenV410';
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
const POS=[['pg','Point Guard (1)'],['sg','Shooting Guard (2)'],['sf','Small Forward (3)'],['pf','Power Forward (4)'],['c','Center (5)']];
const POS_A=[['guards','Guards (1–2)'],['forwards','Forwards (3–4)'],['c','Center (5)']];
const POS_B=[['outside','Positionen 1–3'],['big','Big Men (4–5)']];
const POS_CODES=['PG','SG','SF','PF','C'];
const validPos=x=>POS_CODES.includes(x);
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
function structure(d,id,row,ref,mode='official'){
 const t=d.teams[id]||{},p=d.spieler?.[id]||[],s=d.teamstat?.[id],v={},issues=[];
 const out={v,issues,coverage:{age:null,height:null,position:null},mins:null,missing:[],minuteCheck:null};
 if(!p.length||t.synthetic===true||!validStat(s)||s[0]!==row[1]||s[7]!==row[5]||p.some(x=>!Number.isSafeInteger(x[11])||x[11]<0)||sum(p.map(x=>x[11]))!==s[7]){
  issues.push('Spieler-/Teamwerte fehlen oder stimmen nicht überein');return out;
 }
 const imported=String(t.importQuelle??'').startsWith('Manueller CSV-Export:');
 const names=p.map(x=>norm(x[1]));
 const m=p.map(x=>minutes(x,imported));
 if(new Set(names).size!==names.length||m.some((x,i)=>!finite(x)||p[i][3]>row[1]||x<0||(!p[i][3]&&x>0))){issues.push('Spielerminuten oder Spieleridentität ungültig');return out;}
 const total=sum(m);out.mins=total;
 // 5 players × 40 minutes, each overtime adds 25 team minutes. Apply a
 // relative deviation tolerance, with warnings and no imputed minutes.
 const overtime=Math.max(0,Math.round((total-200*row[1])/25));
 const delta=total-200*row[1]-25*overtime;
 const expected=200*row[1]+25*overtime, dev=Math.abs(delta)/expected;
 out.minuteCheck={expected,overtime,delta,dev};
 if(total<=0||dev>.01+1e-10){issues.push('Spielzeitlücke: '+delta.toFixed(1)+' Min. (>1 % der plausiblen Sollzeit)');return out;}
 if(dev>.005+1e-10)issues.push('WARNUNG: Spielzeitabweichung über 0,5 %; Anteile aus dokumentierten Minuten.');
 if(t.kaderStand&&t.teamstatStand&&day(t.kaderStand)!==day(t.teamstatStand)){
  issues.push('Spieler-/Teamstatistik stammen aus unterschiedlichen Datenständen');return out;
 }
 if(Math.abs(delta)>0.1)issues.push('Spielzeitabweichung '+delta.toFixed(1)+' Min. (Ursache nicht verifiziert; nicht korrigiert)');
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
 const positions=p.map(x=>{const r=masters[key(id,x[1])];return mode==='analysis'&&validPos(r?.positionAnalyse)?r.positionAnalyse:validPos(r?.positionOffiziell)?r.positionOffiziell:null;});
 out.coverage.position=ratio(sum(m.filter((x,i)=>validPos(positions[i]))),total);
 p.forEach((r,i)=>{if(m[i]>0){const fields=[!finite(ages[i])?'Geburtsdatum':null,!finite(heights[i])?'Größe':null,!validPos(positions[i])?'Position':null].filter(Boolean);if(fields.length)out.missing.push({name:r[1],minutes:m[i],fields});}});
 if(positions.some((pos,i)=>m[i]>0&&!validPos(pos)))issues.push('Positionen nicht vollständig');
 else {
  POS_CODES.forEach((pos,i)=>v[POS[i][0]]=ratio(sum(m.filter((x,j)=>positions[j]===pos)),total));
  v.guards=v.pg+v.sg;v.forwards=v.sf+v.pf;v.outside=v.pg+v.sg+v.sf;v.big=v.pf+v.c;
 }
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
 if(!direction||!finite(value)||!finite(baseline)||baseline<=0)return null;
 const change=direction*(value-baseline),threshold=Math.max(Math.abs(baseline)*.05,1e-9);
 return change>threshold?'good':change < -threshold?'bad':'neutral';
}
function rank(v,all,direction){
 if(!finite(v)||!direction||!all.length||!all.every(finite))return null;
 return 1+all.filter(x=>direction*(x-v)>1e-9).length;
}
function analyze(d,league,own,opp,mode='official'){
 if(!d||d.saison!==SEASON||league!=='probs')return null;
 const L=d.ligen?.[league],rows=L?.table;
 if(!Array.isArray(rows)||rows.length!==15||new Set(rows.map(r=>String(r[0]))).size!==15)return null;
 const ref=day(L.tableImportStand)||day(L.tableStand)||day(d.stand);
 const metrics=Object.fromEntries(rows.map((row,i)=>{
  const id=String(row[0]),a=d.teams[id]?.synthetic===true?{v:{},issues:['Testdaten werden nicht bewertet']}:sport(d.teamstat?.[id],d.teamstatGegner?.[id],row),b=structure(d,id,row,ref,mode);
  return [id,{row,rank:i+1,v:{...a.v,...b.v},issues:[...a.issues,...b.issues],coverage:b.coverage,mins:b.mins,missing:b.missing,minuteCheck:b.minuteCheck}];
 }));
 return {groups:groups(rows,own,opp),metrics,ref,mode};
}
function template(d,league='probs'){
 const rows=d?.ligen?.[league]?.table||[];
 return {format:'coaches-spielerstammdaten-v411',saison:SEASON,stand:null,quelle:'',spieler:rows.flatMap(r=>(d.spieler?.[r[0]]||[]).map(p=>({teamId:String(r[0]),team:d.teams[r[0]].n,name:String(p[1]).replace('|',' '),geburtsdatum:null,groesseCm:null,positionOffiziell:null})))};
}
function validateMaster(p,d){
 if(!['coaches-spielerstammdaten-v410','coaches-spielerstammdaten-v411'].includes(p?.format)||p.saison!==SEASON||d.saison!==SEASON||!day(p.stand)||typeof p.quelle!=='string'||p.quelle.trim().length<8||!Array.isArray(p.spieler)||!p.spieler.length||p.spieler.length>600)throw Error('Format, Saison, Quellenangabe oder Stichtag fehlen.');
 const validRows=new Map(template(d).spieler.map(x=>[key(x.teamId,x.name),x])),seen=new Set(),result={};
 for(const r of p.spieler){
  const k=key(r.teamId,r.name);if(!validRows.has(k)||seen.has(k)||r.team!==validRows.get(k).team)throw Error('Unbekannte oder doppelte Zuordnung: '+r.team+' / '+r.name);
  seen.add(k);
  if(r.geburtsdatum!=null&&!validAge(age(r.geburtsdatum,p.stand)))throw Error('Ungültiges Geburtsdatum: '+r.name);
  if(r.groesseCm!=null&&!validHeight(r.groesseCm))throw Error('Ungültige Körpergröße: '+r.name);
  if(r.positionOffiziell!=null&&!validPos(r.positionOffiziell))throw Error('Ungültige offizielle Position: '+r.name);
  if(r.positionAnalyse!=null)throw Error('Analytische Position bitte separat in der App bearbeiten.');
  if(r.geburtsdatum==null&&r.groesseCm==null&&r.positionOffiziell==null)continue;
  result[k]={...(r.positionOffiziell!=null?{positionOffiziell:r.positionOffiziell,positionQuelle:p.quelle.trim(),positionStand:day(p.stand)}:{}),...(r.geburtsdatum!=null?{geburtsdatum:day(r.geburtsdatum)}:{}),...(r.groesseCm!=null?{groesseCm:r.groesseCm}:{}),...(r.geburtsdatum!=null||r.groesseCm!=null?{stand:day(p.stand),quelle:p.quelle.trim()}:{}),...(r.geburtsdatum!=null?{geburtsdatumQuelle:p.quelle.trim(),geburtsdatumStand:day(p.stand)}:{}),...(r.groesseCm!=null?{groesseQuelle:p.quelle.trim(),groesseStand:day(p.stand)}:{})};
 }
 if(!Object.keys(result).length)throw Error('Keine ausgefüllten Stammdaten gefunden.');
 return result;
}
const api={VERSION,METRICS,AGE,HEIGHT,POS,POS_A,POS_B,validPos,key,age,ageClass,heightClass,minutes,sport,structure,groups,average,light,rank,analyze,template,validateMaster,FIELD};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(!root?.document)return;
root.CoachesLeagueV410=api;
const doc=root.document,$=id=>doc.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(x,n=1)=>finite(x)?new Intl.NumberFormat('de-DE',{minimumFractionDigits:n,maximumFractionDigits:n}).format(x):'–';
const value=(x,unit)=>finite(x)?fmt(unit==='%'?100*x:x,unit===''?2:unit==='Spieler'?1:1)+(unit?' '+unit:''):'–';
let selected='astto',stage=null,mode='official';
const classes=[...AGE,...HEIGHT,...POS,...POS_A.filter(x=>x[0]!=='c'),...POS_B];
const gname=(g,d)=>g.kind==='own'||g.kind==='opp'?g.label+': '+(d.teams[g.ids[0]]?.n||'nicht gewählt'):g.label;
const labelFor=k=>METRICS.find(x=>x[0]===k)||[k,classes.find(x=>x[0]===k)?.[1]||k,'%',0,'Saisonminuten der Klasse / gesamte dokumentierte Saisonminuten'];
const HELP={
 p2:['Trefferquote bei Zweipunktwürfen.','2P-Treffer und 2P-Versuche','30 / 60 = 50 %','Höher: bessere Verwertung der Zweipunktversuche.','Keine Aussage über Wurfqualität, Distanz, Gegnerdruck oder Volumen.'],
 p3:['Trefferquote bei Dreipunktwürfen.','3P-Treffer und 3P-Versuche','10 / 30 = 33,3 %','Höher: bessere Verwertung der Dreier.','Wurfvolumen und Schwierigkeit bleiben unberücksichtigt.'],
 fg:['Trefferquote aller Feldwürfe.','2P- und 3P-Treffer und -Versuche','(30 + 10) / (60 + 30) = 44,4 %','Höher: mehr Feldwürfe erfolgreich.','Dreier zählen hier nicht stärker als Zweier; Freiwürfe fehlen.'],
 ft:['Trefferquote bei Freiwürfen.','FT-Treffer und FT-Versuche','15 / 20 = 75 %','Höher: mehr Punkte aus Freiwurfchancen.','Misst nicht, wie häufig Freiwürfe erarbeitet werden.'],
 efg:['Feldwurfquote mit höherem Gewicht für Dreier.','2P-/3P-Treffer und Feldwurfversuche','(30 + 1,5 × 10) / 90 = 50 %','Höher: mehr Punkte pro Feldwurfversuch.','Freiwürfe, Ballverluste und Offensivrebounds sind nicht enthalten.'],
 ts:['Wurfeffizienz inklusive Freiwürfen.','Punkte, Feldwurf- und Freiwurfversuche','105 / [2 × (90 + 0,44 × 20)] = 53,1 %','Höher: effizientere Punktausbeute aus Würfen.','0,44 ist eine Näherung für Freiwurfserien; keine Effizienz pro tatsächlichem Ballbesitz.'],
 astto:['Verhältnis von Assists zu Ballverlusten.','Assists und Turnover','18 / 15 = 1,20','Höher: mehr Assists je Ballverlust.','Assists hängen auch von Treffern ab; keine direkte Messung der Passqualität.'],
 tov:['Geschätzter Anteil von Ballverlusten an den berücksichtigten Angriffsabschlüssen.','TO, Feldwurf- und Freiwurfversuche','15 / (70 + 0,44 × 20 + 15) = 16,0 %','Niedriger: weniger Ballverluste relativ zu Würfen und Turnovern.','Näherung, kein exakter Anteil aller Ballbesitze; Offensivrebounds nicht abgezogen.'],
 bd:['Verhältnis eigener Defensivrebounds zu gegnerischen Offensivrebounds.','Eigene DR, gegnerische OR','30 / 12 = 2,50','Höher: mehr gesicherte Defensivrebounds je gegnerischem Offensivrebounds.','Kein Nachweis einer Ursache (Größe, Ausboxen, Taktik); entspricht monoton der defensiven Reboundquote.'],
 bo:['Verhältnis eigener Offensivrebounds zu gegnerischen Defensivrebounds.','Eigene OR, gegnerische DR','12 / 30 = 0,40','Höher: mehr zweite Chancen je gegnerischem Defensivrebounds.','Keine Aussage über erzielte Punkte aus zweiten Chancen; eng mit OR-Quote verbunden.'],
 drb:['Anteil eigener Defensivrebounds an eigenen DR plus gegnerischen OR.','Eigene DR, gegnerische OR','30 / (30 + 12) = 71,4 %','Höher: mehr erfasste Rebounds am eigenen Korb gesichert.','Nicht jede Fehlwurfchance führt zu einem erfassten Spielerrebound; Ursachen nicht ableitbar.'],
 orb:['Anteil eigener Offensivrebounds an eigenen OR plus gegnerischen DR.','Eigene OR, gegnerische DR','12 / (12 + 30) = 28,6 %','Höher: mehr erfasste Rebounds am gegnerischen Korb.','Taktischer Rückzug statt Rebound kann beabsichtigt sein; keine Aussage über Punkte aus zweiten Chancen.'],
 age:['Durchschnittsalter gewichtet nach Saisonminuten.','Geburtsdaten, Stichtag, gesamte Saisonminuten','(20 × 60 + 26 × 40) / 100 = 22,4 Jahre','Beschreibt das tatsächlich eingesetzte Altersprofil.','Alter ist nicht gleich Erfahrung oder Leistung; keine Ampel.'],
 height:['Durchschnittsgröße gewichtet nach Saisonminuten.','Körpergrößen in cm, gesamte Saisonminuten','(185 × 60 + 205 × 40) / 100 = 193 cm','Beschreibt die Größe der eingesetzten Spieler.','Keine gemessene Lineup-Größe oder Erklärung der Reboundleistung; keine Ampel.'],
 top5:['Anteil der fünf saisonweit meist eingesetzten Spieler.','Saisonminuten aller Spieler','600 / 1.000 = 60 %','Höher: Einsatzzeit konzentriert sich stärker auf diese fünf Spieler.','Nicht die Starting Five oder gemeinsame Lineups; keine Wertung.'],
 top8:['Anteil der acht saisonweit meist eingesetzten Spieler.','Saisonminuten aller Spieler','850 / 1.000 = 85 %','Höher: Spielzeit konzentriert sich stärker auf acht Spieler.','Keine Aussage über gemeinsame Lineups, Trainingsbelastung oder Qualität.'],
 regular:['Spieler mit mindestens 10 Minuten je absolviertem Mannschaftsspiel einschließlich Nichteinsätzen.','Saisonminuten je Spieler, Mannschaftsspiele','140 Minuten / 14 Spiele = 10; Spieler zählt mit.','Mehr Spieler: breitere regelmäßig eingesetzte Rotation.','Schwellenwert ist eine gewählte Definition; keine Aussage über einzelne Spiele.']
};
function helpFor(k){
 const [id,name,unit,dir,formula]=labelFor(k);
 const pos=POS.concat(POS_A,POS_B).some(a=>a[0]===k);
 const a=HELP[k]||['Spielzeitanteil der Klasse „'+name+'“ an allen dokumentierten Saisonminuten.',pos?'Saisonminuten und nominelle Positionen (offiziell oder analytisch)':'Saisonminuten und vollständige Geburtsdaten bzw. Körpergrößen','200 / 1.000 = 20 %','Höher: größerer Anteil der Einsatzzeit in dieser Klasse.',pos?'Keine tatsächlich gespielte Position; verschiedene Gruppierungen überlappen und dürfen nicht addiert werden.':'Keine Aussage über einzelne Lineups oder sportlichen Erfolg.'];
 return {name,unit,dir,formula:(unit==='%'?'('+formula.replace('; Näherung','')+') × 100'+(formula.includes('; Näherung')?' (Näherung)':''):formula),definition:a[0],source:a[1],example:a[2],interpretation:a[3],limits:a[4]};
}
function ratingDetails(v,b,dir,full){
 if(!dir||!full||!finite(v)||!finite(b)||b<=0)return null;
 return {low:b*.95,high:b*1.05,delta:v-b,relative:(v-b)/b,light:light(v,b,dir)};
}
function showHelp(k,x,d,which){
 const h=helpFor(k),vals=x.groups.map(g=>average(g,x.metrics,k)),base=vals[4],full=base.n===base.total&&base.n>0;
 const diff=(v,unit)=> (v>0?'+':'')+fmt(v*(unit==='%'?100:1),unit===''?2:1)+(unit==='%'?' PP':unit?' '+unit:'');
 const rating=which==null?'':[which].map(i=>{
 const a=vals[i],r=ratingDetails(a.value,base.value,h.dir,full);
 const rn=rank(a.value,x.groups[4].ids.map(id=>x.metrics[id].v[k]),h.dir);
 if(!r)return '<h4>'+esc(gname(x.groups[i],d))+'</h4><p>Keine Ampel: Strukturkennzahl, fehlender Wert oder Vergleichsbasis nicht vollständig bzw. null.</p>';
 const label=r.light==='good'?'Günstig':r.light==='bad'?'Ungünstig':'Nahe Ligamittel';
 return '<h4>'+esc(gname(x.groups[i],d))+'</h4><div class="v411-rating '+r.light+'"><b>● '+label+'</b><dl><dt>Eigener Wert</dt><dd>'+value(a.value,h.unit)+'</dd><dt>Ligamittel ('+base.n+'/'+base.total+')</dt><dd>'+value(base.value,h.unit)+'</dd><dt>Untere / obere Grenze (±5 % relativ)</dt><dd>'+value(r.low,h.unit)+' / '+value(r.high,h.unit)+'</dd><dt>Absolute Abweichung</dt><dd>'+diff(r.delta,h.unit)+'</dd><dt>Relative Abweichung</dt><dd>'+diff(r.relative,'%').replace(' PP',' %')+'</dd><dt>Rang</dt><dd>'+rn+'/'+base.total+'</dd></dl><p>'+ (r.light==='neutral'?'Wert innerhalb der Toleranz (einschließlich Grenzen).':r.light==='good'?'Wert außerhalb der Toleranz in günstiger Richtung.':'Wert außerhalb der Toleranz in ungünstiger Richtung.')+' '+(h.dir<0?'Niedriger ist günstiger.':'Höher ist günstiger.')+'</p></div>';
 }).join('');
 const q=$('v411-help'); q.querySelector('h3').textContent=h.name;
 q.querySelector('.v411-help-body').innerHTML=rating+'<dl><dt>Definition</dt><dd>'+esc(h.definition)+'</dd><dt>Formel</dt><dd>'+esc(h.formula)+'</dd><dt>Rechenbeispiel (fiktiv)</dt><dd>'+esc(h.example)+'</dd><dt>Datenbasis</dt><dd>'+esc(h.source)+'</dd><dt>Sportliche Einordnung</dt><dd>'+esc(h.interpretation)+'</dd><dt>Aussagegrenzen</dt><dd>'+esc(h.limits)+'</dd></dl><p>Gruppenmittel: arithmetisches Mittel gültiger Mannschaftswerte, jede Mannschaft gleich gewichtet. Platz 9 in beiden vereinbarten Gruppen, in der Liga genau einmal. Fehlend ≠ 0; Nenner 0 ergibt keinen Wert.</p><p>'+ (h.dir?'Ampel: ±5 % relativ zum vollständigen Ligamittel (kein wissenschaftlicher Grenzwert). Relative Abweichung = (Teamwert − Ligamittel) / Ligamittel × 100. Rang = 1 + Anzahl strikt besserer Teams (gleiche Werte teilen Rang). Berechnung ungerundet; angezeigte Grenzwerte gerundet.':'Strukturkennzahlen haben keine Ampel und keinen leistungsbezogenen Rang.')+'</p>';
 if(!q.open)q.showModal();
}
function comparison(x,d){
 const metric=labelFor(selected),[k,name,unit,dir,formula]=metric;
 const vals=x.groups.map(g=>average(g,x.metrics,k)),base=vals[4];
 const full=base.n===base.total&&base.n>0;
 const all=x.groups[4].ids.map(id=>x.metrics[id].v[k]);
 const max=Math.max(...vals.map(v=>finite(v.value)?v.value:0),.000001);
 const chart=vals.map((a,i)=>{
  const g=x.groups[i],l=dir&&full&&i>=5?light(a.value,base.value,dir):null;
  const r=i>=5?rank(a.value,all,dir):null;
  return '<div class="v410-bar-row '+g.kind+'"><div class="v410-label">'+esc(gname(g,d))+'<small>'+a.n+'/'+a.total+' gültig'+(r!==null?' · Rang '+r+'/'+all.length:'')+'</small></div><div class="v410-track" aria-hidden="true"><div class="v410-fill" style="width:'+((a.value===null?0:a.value)/max*100)+'%"></div></div><div class="v410-value">'+value(a.value,unit)+(l?'<button type="button" class="v411-ampel v410-light '+l+'" data-rating="'+k+'" data-group="'+i+'">'+(l==='good'?'● Günstig':l==='bad'?'● Ungünstig':'● Nahe Ligamittel')+' ⓘ</button>':'')+'</div></div>';
 }).join('');
 const diff=(a,b)=>finite(a)&&finite(b)?(a-b>0?'+':'')+fmt((a-b)*(unit==='%'?100:1),unit===''?2:1)+(unit==='%'?' PP':unit?' '+unit:''):'–';
 $('v410-chart').innerHTML='<h3>'+esc(name)+' <button type="button" class="v410-metric" data-metric="'+k+'" aria-label="Kennzahl erklären">ⓘ</button></h3><div class="v410-bars">'+chart+'</div><p class="v410-method"><b>Berechnung:</b> '+esc(helpFor(k).formula)+'.</p><p class="v410-method">Referenzteam − Gegner: <b>'+diff(vals[5].value,vals[6].value)+'</b> · − Liga: <b>'+diff(vals[5].value,base.value)+'</b> · − Top 4: <b>'+diff(vals[5].value,vals[0].value)+'</b>'+(full?'':' (Ligamittel teilweise)')+'</p>'+
 (dir&&!full?'<p class="v410-warn">Ampel und Rang ausgesetzt: Ligadaten für diesen KPI nicht vollständig.</p>':'');
}
function table(x,d,defs,title){
 const rows=defs.map(([k,name,unit,dir,formula])=>{
  const vals=x.groups.map(g=>average(g,x.metrics,k)),base=vals[4],full=base.n===base.total&&base.n>0;
  return '<tr><th scope="row"><button type="button" class="v410-metric" data-metric="'+k+'" title="'+esc(formula)+'">'+esc(name)+' ⓘ</button></th>'+vals.map((a,i)=>{
   const l=dir&&full&&i>=5?light(a.value,base.value,dir):null;
   return '<td class="'+x.groups[i].kind+'">'+(l?'<button type="button" class="v411-ampel v410-light '+l+'" data-rating="'+k+'" data-group="'+i+'" aria-label="'+esc(name+' '+gname(x.groups[i],d)+' – Ampel erklären')+'">● '+value(a.value,unit)+' ⓘ</button>':'<span>'+value(a.value,unit)+'</span>')+'<small>'+a.n+'/'+a.total+' gültig</small></td>';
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
 return '<details open><summary>'+title+'</summary><div class="v410-legend">'+defs.map((a,i)=>'<span><i style="background:'+colors[i]+'"></i>'+esc(a[1])+'</span>').join('')+'</div>'+rows+table(x,d,defs.map(([k,l])=>[k,l,'%',0,'Saisonminuten der Klasse / gesamte dokumentierte Saisonminuten']), 'Werte je Klasse')+'</details>';
}
function masterDates(d,id,field){const rows=Object.entries(d[FIELD]?.players||{}).filter(([k,r])=>k.startsWith(id+'|')&&r[field]);const attr=field==='groesseCm'?'groesseStand':field==='geburtsdatum'?'geburtsdatumStand':'positionStand';const dates=[...new Set(rows.map(([k,r])=>r[attr]||(field!=='positionOffiziell'?r.stand:null)).filter(Boolean))].sort();return dates.length?dates[0]+(dates.length>1?' – '+dates.at(-1):''):'–';}
function render(){
 if(doc.body.dataset.h35Tab!=='ligavergleich')return;
 const d=typeof DATA==='undefined'?null:DATA, st=typeof state==='undefined'?{}:state;
 const out=$('v410-content');
 if(!out)return;
 const x=analyze(d,st.league,st.own,st.opp,mode);
 if(!x){out.innerHTML='<p class="v410-warn">'+(!st.league?'Bitte im Reiter „Spiel“ die Liga auswählen.':'Für Version 4.11 ist der Ligavergleich zunächst ausschließlich für ProB Süd mit 15 Teams und Saison 2026/27 freigegeben.')+'</p>';return;}
 out.innerHTML='<div class="v410-context"><div><small>Saison / Liga</small><strong>2026/27 · ProB Süd</strong></div><div><small>Referenzteam</small><strong>'+esc(d.teams[st.own]?.n||'Nicht gewählt')+'</strong></div><div><small>Gegner</small><strong>'+esc(d.teams[st.opp]?.n||'Nicht gewählt')+'</strong></div></div>'+
 '<p class="v410-method">Tabellen-/Importstichtag: '+esc(x.ref||'nicht dokumentiert')+' · Offizieller Stichtag nicht separat verifiziert. Gruppen nach aktueller Tabelle. Platz 9 zählt bewusst sowohl zu 5–9 als auch 9–12. Jede gültige Mannschaft zählt innerhalb einer Gruppe gleich. Ligamittel enthält jedes Team genau einmal. Teilwerte sind mit n/gesamt gekennzeichnet; fehlend ≠ 0.</p>'+
 '<div class="v410-filter"><label for="v410-select">Kennzahl grafisch vergleichen</label><select id="v410-select">'+METRICS.concat(classes.map(([k,l])=>[k,l,'%',0])).map(([k,l])=>'<option value="'+k+'"'+(k===selected?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></div><div id="v410-chart"></div>'+
 '<p class="v410-legend"><span class="v410-light good">● Günstig</span><span class="v410-light neutral">● Nahe Ligamittel</span><span class="v410-light bad">● Ungünstig</span> <button type="button" class="v410-metric" data-method="1">Ampel und Ligavergleich erklären ⓘ</button> – nur Leistungs-KPIs, Vergleich mit vollständigem Ligamittel: ±5 % relative Toleranz; niedrigere Turnover-Rate ist günstiger. Struktur ohne Ampel.</p>'+
 table(x,d,METRICS.slice(0,12),'A · Sportliche Leistungsfähigkeit')+
 table(x,d,METRICS.slice(12),'B · Mannschaftsstruktur')+
 distribution(x,d,AGE,'Spielzeit nach Altersklassen')+distribution(x,d,HEIGHT,'Spielzeit nach Größenklassen')+
 '<section class="v411-positions"><h3>Nominelle Spielerpositionen</h3><label>Positionsbasis <select id="v411-position-mode"><option value="official"'+(mode==='official'?' selected':'')+'>Offizielle Kaderposition</option><option value="analysis"'+(mode==='analysis'?' selected':'')+'>Analytische Zuordnung (sonst offiziell)</option></select></label><p class="v410-method">Jeder Spieler zählt mit sämtlichen Saisonminuten zu genau einer nominellen Position. Keine Aussage über die tatsächlich im Spiel besetzte Position. Analytische Zuordnungen sind Anwenderannahmen (unter Daten bearbeitbar); Gruppen werden getrennt dargestellt, nicht addiert. Standard nach Neuladen: offiziell.</p>'+
 distribution(x,d,POS,'Einzelpositionen (1–5)')+distribution(x,d,POS_A,'Guards · Forwards · Center (1–2 / 3–4 / 5)')+distribution(x,d,POS_B,'Positionen 1–3 · Big Men (4–5)')+'</section>'+
 '<details><summary>Datenqualität und Datenstände</summary><p class="v410-method">Für Alter/Größe werden 100 % der dokumentierten Einsatzminuten mit verifizierten Stammdaten benötigt. Spielzeiten aus CSV sind durchschnittlich je Einsatz und werden mit Einsätzen multipliziert. Spielzeittoleranz zur plausiblen Sollzeit (Verlängerungen aus Minuten angenähert): bis 0,5 % dokumentiert, über 0,5 bis 1 % Warnhinweis, über 1 % Ausschluss. Keine Minuten ergänzt. Anteile basieren auf dokumentierten Einsatzminuten. Für Positionen ebenfalls 100 % Abdeckung erforderlich. Alter am Tabellen-/Importstichtag (Dezimaljahre).</p><div class="v410-scroll"><table><thead><tr><th>Team</th><th>Sp.</th><th>Teamstand</th><th>Spielerstand</th><th>Stammdatenstand (Alter / Größe / Position)</th><th>Minuten</th><th>Alter abgedeckt</th><th>Größe abgedeckt</th><th>Position abgedeckt</th><th>Minuten-Soll / Abweichung</th><th>Prüfung / fehlende Spielerwerte</th></tr></thead><tbody>'+Object.entries(x.metrics).sort((a,b)=>a[1].rank-b[1].rank).map(([id,m])=>'<tr><th>'+esc(d.teams[id]?.n||id)+'</th><td>'+m.row[1]+'</td><td>'+esc(d.teams[id]?.teamstatStand||'Basis / offen')+'</td><td>'+esc(d.teams[id]?.kaderStand||'Basis / offen')+'</td><td>'+esc(['geburtsdatum','groesseCm','positionOffiziell'].map(f=>masterDates(d,id,f)).join(' / '))+'</td><td>'+fmt(m.mins)+'</td><td>'+value(m.coverage.age,'%')+'</td><td>'+value(m.coverage.height,'%')+'</td><td>'+' '+value(m.coverage.position,'%')+'</td><td>'+(m.minuteCheck?fmt(m.minuteCheck.expected)+' / '+fmt(m.minuteCheck.delta)+' Min. ('+fmt(m.minuteCheck.dev*100,2)+' %)':'–')+'</td><td>'+esc(m.issues.join('; ')||'OK')+(m.missing.length?'<ul>'+m.missing.map(r=>'<li>'+esc(r.name.replace('|',' '))+' · '+fmt(r.minutes)+' Min. · '+esc(r.fields.join(', '))+'</li>').join('')+'</ul>':'')+'</td></tr>').join('')+'</tbody></table></div></details>';
 comparison(x,d);
 out.onclick=e=>{const b=e.target.closest('[data-rating],[data-metric],[data-method]');if(!b)return;if(b.dataset.method){const q=$('v411-help');q.querySelector('h3').textContent='Ampel und Ligavergleich';q.querySelector('.v411-help-body').innerHTML='<p>Jede Mannschaft zählt im Gruppen- und Ligamittel gleich. Platz 9 zählt in beiden Gruppen, in der Liga einmal. Die Ampel vergleicht Referenzteam und Gegner jeweils unabhängig mit dem vollständigen Ligamittel, nicht miteinander.</p><p><b>Günstig:</b> mehr als 5 % relativ besser. <b>Nahe Ligamittel:</b> innerhalb ±5 % einschließlich Grenzen. <b>Ungünstig:</b> mehr als 5 % relativ schlechter. Bei Turnover-Rate ist niedriger besser; sonst höher. Beispiel: Ligamittel 20 %, Grenzen 19–21 %. Bei Turnover-Rate ist unter 19 % günstig, über 21 % ungünstig.</p><p>Rang = 1 + Anzahl strikt besserer Teams. Gleiche Werte teilen Rang. Ampeln und Rang werden ohne Rundung berechnet. Bei fehlender Ligaabdeckung keine Ampel oder Rang. Strukturwerte sind beschreibend und werden nicht bewertet. 5 % sind eine gewählte Orientierung, kein Beweis statistischer Signifikanz. PP = Prozentpunkte.</p>';q.showModal();return;}showHelp(b.dataset.rating||b.dataset.metric,x,d,b.dataset.group===undefined?null:Number(b.dataset.group));};
 $('v411-position-mode').addEventListener('change',e=>{mode=e.target.value;render();});
 $('v410-select').addEventListener('change',e=>{selected=e.target.value;comparison(x,d);});
 
}
function downloadTemplate(){
 if(typeof DATA==='undefined'||!DATA)return;
 const data=template(DATA);const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=doc.createElement('a');a.href=url;a.download='ProB-Sued-Spielerstammdaten-4.11-Vorlage.json';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function setupImport(){
 const admin=$('data-admin');if(!admin)return;
 const host=doc.createElement('section');host.id='v410-master-import';host.className='v410-panel';
 host.innerHTML='<h3>Spielerstammdaten · Version 4.11</h3><p>Die offiziellen Statistik-CSV enthalten keine Körpergrößen, Geburtsdaten oder verlässlichen Positionsangaben. Offizielle Positionen (PG, SG, SF, PF, C) können einzeln oder zusammen mit Alter und Größe importiert werden. Alte 4.10-Dateien bleiben gültig. Lade eine Vorlage mit den lokal vorhandenen ProB-Süd-Spielern herunter, ergänze die offiziell überprüften Werte und die Quelle sowie den Stichtag (JJJJ-MM-TT) und importiere sie hier. Leere Angaben werden nicht als 0 gewertet. Bestehende Team- und Spielerstatistiken bleiben unverändert.</p><button id="v410-template" type="button">JSON-Vorlage herunterladen</button><label>Stammdaten-JSON <input id="v410-file" type="file" accept=".json,application/json"></label><button id="v410-check" type="button">Stammdaten prüfen</button><label><input id="v410-agree" type="checkbox"> Ich habe Spieler, Saison, Quelle und Daten geprüft.</label><button id="v410-save" type="button" disabled>Geprüfte Stammdaten lokal speichern</button><p id="v410-import-status" role="status"></p><div id="v410-preview"></div>';
 admin.append(host);
 const status=$('v410-import-status'),agree=$('v410-agree'),save=$('v410-save');
 function reset(){stage=null;agree.checked=false;save.disabled=true;$('v410-preview').replaceChildren();}
 $('v410-file').addEventListener('change',reset);agree.addEventListener('change',()=>save.disabled=!(stage&&agree.checked));
 $('v410-template').addEventListener('click',downloadTemplate);
 $('v410-check').addEventListener('click',async()=>{reset();try{
  const f=$('v410-file').files?.[0];if(!f||f.size>500000)throw Error('Bitte gültige JSON-Datei unter 500 KB wählen.');
  const p=JSON.parse(await f.text()),d=await localGet('dataset'),v=validateMaster(p,d);
  stage=p;status.textContent=Object.keys(v).length+' Spieler geprüft. Noch nichts gespeichert. Vorhandene nicht-leere Werte werden für diese Spieler nach Bestätigung aktualisiert.';
  $('v410-preview').innerHTML='<details><summary>Geprüfte Zuordnungen anzeigen</summary><div class="v410-scroll"><table><thead><tr><th>Team-ID / Name</th><th>Geburtsdatum</th><th>Größe</th><th>Offizielle Position</th></tr></thead><tbody>'+Object.entries(v).map(([k,r])=>'<tr><td>'+esc(k)+'</td><td>'+esc(r.geburtsdatum||'–')+'</td><td>'+esc(r.groesseCm??'–')+'</td><td>'+esc(r.positionOffiziell??'–')+'</td></tr>').join('')+'</tbody></table></div></details>';
 }catch(e){status.textContent='Prüfung fehlgeschlagen: '+e.message;}});
 save.addEventListener('click',async()=>{if(!stage||!agree.checked)return;save.disabled=true;try{
  const d=await localGet('dataset'),v=validateMaster(stage,d),copy=structuredClone(d);
  const old=copy[FIELD]?.saison===SEASON?copy[FIELD].players||{}:{};
  const merged={...old};for(const [k,r] of Object.entries(v))merged[k]={...old[k],...r};
  copy[FIELD]={saison:SEASON,players:merged};validateDataset(copy);await localPut('dataset',copy);uebernehmen(copy);renderAdmin();reset();status.textContent=Object.keys(v).length+' Stammdatensätze gespeichert. Statistiken unverändert. Bitte Daten exportieren.';
 }catch(e){status.textContent='Speichern abgelehnt: '+e.message;save.disabled=false;}});
}
function setupPositionEdit(){
 const admin=$('data-admin');if(!admin)return;
 const host=doc.createElement('details');host.className='v410-panel v411-edit';
 host.innerHTML='<summary>Analytische Spielerpositionen bearbeiten</summary><p>Offizielle Kaderpositionen bleiben unverändert. Eine abweichende Zuordnung ist eine dokumentierte Anwenderannahme und wirkt nur im analytischen Positionsmodus.</p><label>Mannschaft <select id="v411-edit-team"></select></label><label>Spieler <select id="v411-edit-player"></select></label><p id="v411-edit-current"></p><label>Analytische Position <select id="v411-edit-pos"><option value="">Offizielle Position verwenden</option>'+POS_CODES.map((p,i)=>'<option value="'+p+'">'+POS[i][1]+'</option>').join('')+'</select></label><label>Begründung <input id="v411-edit-reason" maxlength="200"></label><button type="button" id="v411-edit-save">Zuordnung lokal speichern</button><p id="v411-edit-status" role="status"></p>';
 admin.append(host);
 const team=$('v411-edit-team'),player=$('v411-edit-player'),pos=$('v411-edit-pos'),reason=$('v411-edit-reason'),status=$('v411-edit-status');
 const options=(el,items)=>{el.replaceChildren();for(const [v,l] of items){const o=doc.createElement('option');o.value=v;o.textContent=l;el.append(o);}};
 function show(){const r=DATA?.[FIELD]?.players?.[key(team.value,player.value)]||{}; $('v411-edit-current').textContent='Offiziell: '+(r.positionOffiziell||'nicht bekannt')+' · Analytisch: '+(r.positionAnalyse||'keine Abweichung');pos.value=r.positionAnalyse||'';reason.value=r.positionAnalyseGrund||'';}
 function refreshPlayers(){options(player,(DATA?.spieler?.[team.value]||[]).map(p=>[p[1],String(p[1]).replace('|',' ')]));show();}
 host.addEventListener('toggle',()=>{if(host.open){options(team,(DATA?.ligen?.probs?.table||[]).map(r=>[String(r[0]),DATA.teams[r[0]].n]));refreshPlayers();}});
 team.onchange=refreshPlayers;player.onchange=show;
 $('v411-edit-save').onclick=async()=>{try{
 const d=await localGet('dataset'),id=team.value,name=player.value,k=key(id,name),p=pos.value;
 if(!template(d).spieler.some(r=>key(r.teamId,r.name)===k))throw Error('Spieler nicht mehr vorhanden.');
 if(p&&(!validPos(p)||!reason.value.trim()))throw Error('Gültige Position und Begründung erforderlich.');
 const copy=structuredClone(d);if(copy[FIELD]?.saison!==SEASON)copy[FIELD]={saison:SEASON,players:{}};
 const r=copy[FIELD].players[k]||{};if(p){r.positionAnalyse=p;r.positionAnalyseGrund=reason.value.trim();r.positionAnalyseStand=new Date().toISOString().slice(0,10);}else{delete r.positionAnalyse;delete r.positionAnalyseGrund;delete r.positionAnalyseStand;}
 copy[FIELD].players[k]=r;validateDataset(copy);await localPut('dataset',copy);uebernehmen(copy);renderAdmin();show();status.textContent='Zuordnung gespeichert. Bitte Daten exportieren.';
 }catch(e){status.textContent='Speichern abgelehnt: '+e.message;}};
}

function init(){
 const dialog=doc.createElement('dialog');dialog.id='v411-help';dialog.className='v411-dialog';dialog.setAttribute('aria-labelledby','v411-help-title');dialog.innerHTML='<header><h3 id="v411-help-title"></h3><button type="button" aria-label="Schließen">✕</button></header><div class="v411-help-body"></div>';doc.body.append(dialog);dialog.querySelector('button').onclick=()=>dialog.close();
 setupImport();setupPositionEdit();
 doc.addEventListener('coach-league-v410-render',render);
 render();
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init);else init();
})(typeof window!=='undefined'?window:null);
