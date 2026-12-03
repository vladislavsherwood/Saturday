/* c11: что сейчас — лесенки F75p у монет пользователя на последний день данных стенда и исполнения доп. лесенок за последние 90 дней (stand, сдвиг 0). */
const B = require('./c11_lib.js'); B.tee('now');
const CA = require('./c11_cands.js'); const W0 = B.W0; const day = (t) => new Date(t * 864e5).toISOString().slice(0, 10);
for (const X of B.MINEX()) {
  const n = X.n, j = n - 1, I = X.ind; // заявки на день n (завтра) по закрытию дня j и раньше
  const lad = [{ nm: 'основная (combo8)', ph: 0, f: 1 }, { nm: 'доп. ф1', ph: 1, f: 0.75 }, { nm: 'доп. ф2', ph: 2, f: 0.75 }].map((L) => { const jj = j - ((I.t[j] + L.ph) % 3); return `${L.nm}: от ${day(I.t[jj])} (${X.c[jj].toPrecision(4)}) → ${W0.lv.map(([k, f]) => `${(X.c[jj] * (1 - k)).toPrecision(4)}:${(f * L.f * 100).toFixed(2)}%`).join(' / ')}`; });
  const lg = []; const p = B.pv({ wickX: CA.X3(0.75, { log: lg }) }); B.P.edge(X, B.C.mini, 0, 'full', false, p);
  const lgM = []; B.P.edge(X, B.C.mini, 0, 'full', false, B.pv({ wick: { log: lgM } }));
  const rec = (L) => L.filter(([, i]) => I.t[i] > I.t[j] - 90).map(([, i, k]) => `${day(I.t[i])} −${Math.round(k * 100)}%`).join(', ') || '—';
  console.log(`${X.name} (данные по ${day(I.t[j])}): ${lad.join(' | ')}\n   за 90 дн исполнено: основная ${rec(lgM)}; доп. ${rec(lg)}`);
}
