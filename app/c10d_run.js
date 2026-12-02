/* c10d: прогон набора механизмов на жребиях портфелей «на дату». node app/c10d_run.js <набор> <жребий от> <до> [N=100] → scratchpad/c10d/run_<набор>_<N>_<от>.jsonl */
const PF = require('./c10d_pf.js'); const SETS = require('./c10d_sets.js'); const fs = require('fs');
const [set, a, b, n = '100'] = process.argv.slice(2); const mechs = SETS[set](PF);
const f = PF.Z.LOG + `run_${set}_${n}_${a}.jsonl`; fs.writeFileSync(f, '');
for (let p = +a; p < +b; p++) { const t = Date.now(); const e = PF.evalDraw(p, mechs, { n: isNaN(+n) ? n : +n }); const o = { p }; for (const k in e) o[k] = PF.summ(e[k]); fs.appendFileSync(f, JSON.stringify(o) + '\n'); console.log(p, ((Date.now() - t) / 1000).toFixed(1) + 's'); }
