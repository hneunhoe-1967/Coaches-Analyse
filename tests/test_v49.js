'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const mod=require(path.join(__dirname,'..','docs','kpi-help-v49.js'));
for(const key of ['ORtg','DRtg','Net Rating','Pace','eFG%','TS%','AST/TO','TOV%','ORB%','DRB%','TRB%','FTr','USG%','AST%','STL%','BLK%','3PAr','2P%','Punkte / 40','Assists / 40','Ballverluste / 40','Rebounds / 40','Effizienz / 40','Fouls / 40','Steals / 40','Blocks / 40']){
 const result=mod.lookup(key);assert.ok(result,key);assert.ok(result.meaning.length>20,key);assert.ok(result.formula.length>10,key);
}
for(const [given,want] of [['USG%¹','USG%'],['TOV%²','TOV%'],['ORB%³','ORB%'],['Punkte / 40 ↕','Punkte / 40'],['Net¹','Net Rating'],['eFG% Gegner','eFG%'],['AST/TO','AST/TO']])assert.equal(mod.lookup(given)?.key,want,given);
assert.equal(mod.lookup('some unexpected KPI'),null);
console.log('OK: 4.9 KPI-Infotexte und Zuordnungen geprüft.');
