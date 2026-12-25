/* Run: node tools/validate.js */
const Core = require('../js/core.js'), Gen = require('../js/generator.js'), L = require('../js/levels.js');
let bad = 0; const sigs = new Set(); let total = 0;
for (const set of Object.keys(L)) for (const l of L[set]) {
  total++;
  const e = Core.validate(l), s = Gen.signature(l);
  if (sigs.has(s)) e.push('duplicate layout');
  sigs.add(s);
  if (e.length) { bad++; console.log(l.id, e.join('; ')); }
}
console.log(`classic ${L.classic.length}, challenge ${L.challenge.length}, daily ${L.daily.length}; ${total - bad}/${total} valid`);
const { rate } = require('./difficulty.js');
const R = L.classic.map((l, i) => Object.assign({ planks: l.planks.length, par: l.par }, rate(l, Gen.rng(i + 1))));
const avg = (a, k) => (a.reduce((n, x) => n + x[k], 0) / a.length).toFixed(2);
[[0,2],[2,10],[10,20],[20,35],[35,50],[50,70],[70,90],[90,100]].forEach(([x, y]) => { const a = R.slice(x, y);
  console.log(`levels ${x + 1}-${y}: planks ${avg(a,'planks')}, moves ${avg(a,'par')}, free holes ${avg(a,'spare')}, unplanned-play failure ${avg(a,'fail')}`); });
process.exit(bad ? 1 : 0);
