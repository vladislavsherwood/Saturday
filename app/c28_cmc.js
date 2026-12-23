/* c28: честная вселенная с умершими монетами на стенде c28 — c10d_lib.js (в памяти: пути кэша → scratchpad/c28/cmc, последний день — конец рядов c22), строгая чистка CLEAN2 + NOLOW.
   port(t0, p) → портфель: BTC, ETH + 6 случайных из первых 100 на дату старта, каждый год + 2 новые случайные из первых 100 на ту дату (from — день добавления). */
process.env.CLEAN2 = '1'; process.env.NOLOW = '1';
const C = require('./c28_caps.js'); const fs = require('fs'), Mod = require('module'), path = require('path');
{ const p = require.resolve('./c10d_lib.js'), m = new Mod(p, module); m.filename = p; m.paths = Mod._nodeModulePaths(path.dirname(p)); let s = fs.readFileSync(p, 'utf8'); const a = "const CACHE = __dirname + '/cache/';"; if (!s.includes(a)) throw new Error('c10d_lib изменился'); s = s.replace(a, `const CACHE = '${C.D}cmc/';`); m._compile(s, p); m.loaded = true; require.cache[p] = m; }
const Z = require('./c10d_lib.js'); const { coin, topAt } = Z; const { rng, T } = C;
const PO = new Map(); const pool = (t) => { let v = PO.get(t); if (!v) PO.set(t, (v = topAt(t, 100).filter((id) => id !== 1 && id !== 1027 && (() => { const X = coin(id); return X && X.t[0] <= t && X.t[X.n - 1] >= t + 7; })()))); return v; };
function port(t0, p) { const r = rng(9000 + p * 131 + t0), have = new Set([1, 1027]), out = [{ X: coin(1), w: 2, from: t0 }, { X: coin(1027), w: 2, from: t0 }]; const add = (t, n) => { const ids = pool(t).filter((x) => !have.has(x)); for (let k = 0; k < n && ids.length; k++) { const i = Math.floor(r() * ids.length), id = ids.splice(i, 1)[0]; have.add(id); out.push({ X: coin(id), w: 2, from: t }); } }; add(t0, 6); for (let t = t0 + 365; t < T('2026-09-01'); t += 365) add(t, 2); return out; }
module.exports = { ...C, Z, port, pool, coin };
