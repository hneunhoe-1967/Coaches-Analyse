const assert=require('node:assert/strict');
const k=require('../docs/advanced-kpis-v37.js');
// 2026-12-07 BBC Coburg — 12 matches, includes opposite boxscore.
const s=[12,233,467,76,280,150,229,844,151,131,305,436,233,13,86,219,794];
const o=[12,270,504,83,304,161,224,950,195,160,330,490,245,26,111,176,1078];
const close=(v,n)=>assert.ok(Math.abs(v-n)<.00001,`${v} != ${n}`);
close(k.efg(s),(309+38)/747);
close(k.ts(s),844/(2*(747+.44*229)));
close(k.possessions(s),747-131+219+.44*229);
close(k.net(s,o),100*844/k.possessions(s)-100*950/k.possessions(o));
close(k.orb(s,o),131/(131+330));
close(k.astto(s),151/219);
assert.equal(k.safe(4,0),null);
// CSV values are average per game; base data contain total minutes.
const p=[6,'Erik|Neunhoeffer','G',12,'19:45',34,50,2,8,17,25,91,15,17,37,54,27,0,10,16,124,-7];
close(k.playerTotalMinutes(p,true),237);
close(k.playerTs(p),91/(2*(58+.44*25)));
console.log('OK: 10 advanced KPI tests passed');
