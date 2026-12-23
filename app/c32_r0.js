/* c32 круг 0: проверка чужих данных (честная вселенная c28) и воспроизведение базы. Никаких связей «мера → доход» здесь нет. */
const C = require('./c28_cmc.js'); const { Z, T, coin, evalCap, USER, UNIQ, pc, SF } = C; const fs = require('fs'); const D = C.D.replace('c28', 'c32'); fs.mkdirSync(D, { recursive: true });
const out = []; const lg = (...a) => { console.log(...a); out.push(a.join(' ')); };
const d = (t) => new Date(t * 864e5).toISOString().slice(0, 10);
{ const b = evalCap(USER, null); lg(`база: медиана ${b.med.toFixed(4)} p10 ${b.p10.toFixed(4)} просадка ${pc(b.dd)}`); }
// покрытие вселенной по датам снимков: из первых 100 (без стейблов) — есть ряд / запасной ряд из снимков / нет ничего; живы ли к концу
const yr = {}; const all = new Set(), nul = new Map(), stepId = new Set(), dead = new Set();
for (const k of Z.SD) { const t = T(k); if (t < T('2018-01-01')) continue; const y = k.slice(0, 4), o = (yr[y] = yr[y] || { n: 0, ok: 0, step: 0, nul: 0, gone: 0, dead: 0, short: 0 });
  for (const id of Z.topAt(t, 100)) { o.n++; all.add(id); const X = coin(id); if (!X) { o.nul++; nul.set(id, Z.symOf(id)); continue; } if (Z.FB.has(id)) { o.step++; stepId.add(id); } if (X.t[X.n - 1] < t - 1 || X.t[0] > t) { o.gone++; continue; } o.ok++; if (X.t[X.n - 1] < T('2026-11-01')) { o.dead++; dead.add(id); } if (t - X.t[0] < 180) o.short++; } }
lg('год | мест | есть ряд | из них ступенчатый | нет ряда | ряд не на дату | потом оборвался | моложе 180 дн'); for (const y in yr) { const o = yr[y]; lg(y, o.n, pc(o.ok / o.n, 0), pc(o.step / o.n, 0), pc(o.nul / o.n, 0), pc(o.gone / o.n, 0), pc(o.dead / o.n, 0), pc(o.short / o.n, 0)); }
lg('монет всего', all.size, 'без ряда', nul.size, [...nul.values()].slice(0, 40).join(' ')); lg('ступенчатые', stepId.size, [...stepId].map(Z.symOf).join(' ')); lg('оборвались', dead.size, [...dead].map((i) => Z.symOf(i) + ':' + d(coin(i).t[coin(i).n - 1])).slice(0, 60).join(' '));
// сверка цен CMC с биржевыми рядами стенда на монетах пользователя
for (const { X } of USER) { const id = Object.keys(Z.S.meta).map(Number).filter((i) => Z.symOf(i) === X.name && all.has(i))[0]; if (!id) { lg(X.name, 'в вселенной нет'); continue; } const Y = coin(id); if (!Y) continue; let n = 0, s = 0, m = 0, nm = 0; for (let i = 0; i < X.n; i++) { const j = X.t[i] - Y.t[0]; if (j < 0 || j >= Y.n) continue; const e = Math.abs(Math.log(X.c[i] / Y.c[j])); s += e; n++; if (e > 0.05) nm++; m = Math.max(m, e); } lg(X.name, id, 'дней', n, 'среднее расхождение', pc(s / n, 2), 'дней >5%', nm, 'макс', pc(m, 0)); }
for (const s of ['LUNA', 'LUNC', 'FTT', 'BCC', 'BCH', 'XEM', 'DASH', 'EOS', 'TRUMP']) { const ids = [...all].filter((i) => Z.symOf(i) === s); lg(s, ids.map((i) => { const X = coin(i); return X ? `${i} ${d(X.t[0])}…${d(X.t[X.n - 1])} макс ${Math.max(...X.c).toPrecision(4)} конец ${X.c[X.n - 1].toPrecision(3)}` : i + ' нет'; }).join('; ')); }
fs.writeFileSync(D + 'r0.txt', out.join('\n'));
