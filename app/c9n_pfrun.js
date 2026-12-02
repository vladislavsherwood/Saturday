/* c9n: прогон набора механизмов на портфелях (шард): node c9n_pfrun.js <имя набора> <шард> <шардов> <портфелей> [step]
   Пишет scratchpad/c9n/pf_<набор>_<шард>.json: { variant: [ { p: номер, base: summ, var: summ } ] } (p = −1 — портфель пользователя). */
const fs = require('fs');
const F = require('./c9n_pf.js'); const { M } = F;
const [set, sh, nsh, np, stp] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5], +(process.argv[6] || 30)];
const SETS = require('./c9n_sets.js')(M);
const V = SETS[set]; if (!V) throw new Error('нет набора ' + set);
const ports = [F.USER, ...F.randPorts(np, 9, /c$/.test(set))]; // набор с именем на «c» — чистая выборка
const out = { base: {}, v: {} };
for (let p = 0; p < ports.length; p++) { if (p % nsh !== sh) continue; const pid = p - 1;
  const b = F.summ(F.evalPort(ports[p], null, { step: stp })); out.base[pid] = b;
  for (const nm in V) { (out.v[nm] = out.v[nm] || {})[pid] = F.summ(F.evalPort(ports[p], V[nm], { step: stp })); }
  if (p % 10 === sh) process.stderr.write(`${set} шард ${sh}: портфель ${p}\n`);
}
fs.writeFileSync(F.N.LOG + `pf_${set}_${sh}.json`, JSON.stringify(out));
