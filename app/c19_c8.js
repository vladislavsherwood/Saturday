/* c19: combo8 с покупкой в момент каскада ликвидаций (pol.bpx в c19_px.js / c19_port.js). Поправки цены — cache/c19/ratios.json (c19_alt.py).
   bpx(base, key, { th, mode }) — политика: в день покупки, если страх накануне (X.ind.fng[j]) < th и был каскад BTC (вариант key), цена покупки = закрытие × поправка;
   mode 'rule' — только дни правил покупки (act > 1), 'all' — любые дни покупки (и обычный взнос). Остальное — как combo8. */
const Mod = require('module'), path = require('path');
function sub(name, target) { const pth = require.resolve(name); const m = new Mod(pth, module); m.filename = pth; m.loaded = true; m.exports = require(target); require.cache[pth] = m; }
sub('./panicx_sim.js', './c19_px.js'); sub('./c11_px.js', './c19_px.js'); sub('./c11_port.js', './c19_port.js');
const B = require('./c11_lib.js');
const fs = require('fs');
const RAT = JSON.parse(fs.readFileSync(path.join(__dirname, 'cache/c19/ratios.json')));
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c19/';
function tee(name) { const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
const stat = { n: 0, sum: 0 };
function bpx(base, key, { th = 10, mode = 'rule', worse = false } = {}) {
  const R = RAT[key]; if (!R) throw new Error('нет поправок ' + key);
  return { ...base, bpx: ({ X, i, j, a }) => {
    if (!(a > 0) || (mode === 'rule' && !(a > 1))) return 1;
    const f = X.ind.fng[j]; if (!(f < th)) return 1;
    const r = R[X.name]; const v = r ? r[X.t[i]] : undefined; if (!v) return 1;
    return worse ? Math.max(1, v) : v;
  } };
}
module.exports = { B, RAT, bpx, tee, LOG };
