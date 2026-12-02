/* c10d круг 6: цена ложных выходов по монетам. Для каждой монеты, бывшей в первых 100 (без стейблов), — первое срабатывание правила te (с 2018-06);
   субсчёт монеты: взнос с te − 365 дн (позиция и резерв к моменту выхода уже есть), combo8 до конца данных; основа против «продать → BTC (и взнос → BTC)».
   Δ = лог(стоимость с выходом / без), вложено одинаково. Ложный выход — через 2 года после te монета к BTC ≥ ×2 или в пути ≥ ×3. node app/c10d_fx.js */
const PF = require('./c10d_pf.js'); const SETS = require('./c10d_sets.js'); const Z = PF.Z; const { T, D, coin, RK, STAB } = Z;
Z.tee('fx' + (process.env.CLEAN2 ? '_c2' : '') + (process.env.NOLOW ? '_nolow' : ''));
const R = SETS.R(PF);
const ids = require('fs').readdirSync(__dirname + '/cache/c10d_d').map((f) => +f.replace('.json', '')).filter((id) => !STAB[id] && RK[id] && Math.min(...RK[id]) <= 110);
const rules = { 'падение 200': R.drop(200), 'вне 300 (была в 100 за 2 г.)': R.deep(300), 'rel365 < −50 и объём < 25%': R.lagliq(50), 'к BTC < −95% от макс. + минимум': R.ddlow(95) };
const s3 = (x) => (x >= 0 ? '+' : '') + x.toFixed(2);
for (const nm in rules) { const f = rules[nm], ev = [];
  for (const id of ids) { const X = coin(id); if (!X || X.name === 'BTC') continue; let te = -1; for (let i = 0; i < X.n; i++) if (X.t[i] >= T('2018-06-01') && f(X, i)) { te = i; break; } if (te < 0 || X.t[te] > T('2026-05-01')) continue;
    const t0 = Math.max(X.t[0], X.t[te] - 365), coins = [{ X, w: 2 }];
    const a = PF.port(coins, Z.C.mini, Z.N.POLU, { t0 }), b = PF.port(coins, Z.C.mini, Z.N.POLU, { t0, mech: PF.exitM(f)() });
    const r0 = X.c[te] / X.ind.btcp[te], j = Math.min(X.n - 1, te + 730); let mx = 0; for (let k = te; k <= j; k++) mx = Math.max(mx, X.c[k] / X.ind.btcp[k] / r0);
    const fw = Math.log(X.c[j] / X.ind.btcp[j] / r0); ev.push({ nm: X.name, t: X.t[te], d: Math.log(b.val / a.val), va: a.val, vb: b.val, inv: a.inv, fals: fw > Math.log(2) || mx >= 3, fw }); }
  const n = ev.length, help = ev.filter((e) => e.d > 0).length, fl = ev.filter((e) => e.fals), sa = ev.reduce((s, e) => s + e.va, 0), sb = ev.reduce((s, e) => s + e.vb, 0);
  const costF = fl.reduce((s, e) => s + (e.vb - e.va), 0), gainT = ev.filter((e) => !e.fals).reduce((s, e) => s + (e.vb - e.va), 0);
  console.log(`\n${nm}: выходов ${n}, выход лучше у ${help} (${(100 * help / n).toFixed(0)}%), медиана Δ ${s3(PF.q(ev.map((e) => e.d), 0.5))}, денежный итог Σ с выходом / Σ без ${(sb / sa).toFixed(3)};` +
    ` ложных ${fl.length} (${(100 * fl.length / n).toFixed(0)}%): их цена ${(costF / sa * 100).toFixed(1)}% суммы без выхода, выигрыш на остальных ${(gainT / sa * 100).toFixed(1)}%`);
  const byY = {}; for (const e of ev) { const y = D(e.t).slice(0, 4); (byY[y] = byY[y] || []).push(e); }
  console.log('  по году выхода (n / лучше / медиана Δ / Σ с выходом ÷ Σ без):', Object.entries(byY).sort().map(([y, A]) => `${y} ${A.length}/${A.filter((e) => e.d > 0).length}/${s3(PF.q(A.map((e) => e.d), 0.5))}/${(A.reduce((s, e) => s + e.vb, 0) / A.reduce((s, e) => s + e.va, 0)).toFixed(2)}`).join(' | '));
  const srt = [...ev].sort((x, y) => (x.vb - x.va) / sa - (y.vb - y.va) / sa);
  console.log('  дороже всего (монета дата: Δ лог, доля суммы):', srt.slice(0, 10).map((e) => `${e.nm} ${D(e.t).slice(0, 7)}: ${s3(e.d)} (${((e.vb - e.va) / sa * 100).toFixed(1)}%)`).join(', '));
  console.log('  полезнее всего:', srt.slice(-6).reverse().map((e) => `${e.nm} ${D(e.t).slice(0, 7)}: ${s3(e.d)} (${((e.vb - e.va) / sa * 100).toFixed(1)}%)`).join(', '));
  const known = ev.filter((e) => ['SOL', 'DOGE', 'XMR', 'ZEC', 'ETH', 'BNB', 'ADA', 'XRP', 'LINK', 'TRX', 'LTC', 'HYPE', 'PEPE', 'ENA'].includes(e.nm));
  if (known.length) console.log('  известные монеты:', known.map((e) => `${e.nm} ${D(e.t).slice(0, 7)} Δ ${s3(e.d)} (к BTC за 2 г. ${s3(e.fw)})`).join(', '));
}
