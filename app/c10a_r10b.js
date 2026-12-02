/* c10a круг 10б: практическая форма для приложения — недельная лесенка (раз в 7 дн транш ρ·7/14 резерва, срок 14 дн) для итогового варианта по всем 7 фазам;
   «сегодня» по живым данным Deribit (2026-12-02): DVOL BTC/ETH (cache/c10a_dvol_live.json) и ATM SOL из снимка книги против истории своей IV стенда. */
const fs = require('fs');
const A = require('./c10a_lib.js'); A.tee('r10b'); require('./c10a_cal_apply.js')(A);
const hi = (p) => (X, j) => X.ind.c10_ivp[j] > p, SL = { sizeLock: 1, unlock: 1 };
const v = [];
for (let ph = 0; ph < 7; ph++) {
  const D = A.delta(A.mkOpt({ idle: { rho: 0.3, m: 0.2, d: 14, every: 7, ladder: 1, phase: ph, protect: 1, when: hi(0.8) }, ...SL }));
  v.push(`${A.f3(A.mean(D))} (B ${A.f3(D.BTC.full)} E ${A.f3(D.ETH.full)} S ${A.f3(D.SOL.full)}; половины min ${A.f3(Math.min(...A.COINS.flatMap((c) => [D[c].h1, D[c].h2])))})`);
}
console.log('недельная лесенка p80 ρ0,3 −20% 14 дн по фазам:', v.join(' | '));
const live = JSON.parse(fs.readFileSync(__dirname + '/cache/c10a_dvol_live.json', 'utf8'));
for (const c of ['BTC', 'ETH']) { const s = live[c].map((x) => x[1]), last = s[s.length - 1], w = s.slice(-365); console.log(`${c} DVOL 2026-12-02 = ${last}: перцентиль за 365 дн ${(w.filter((x) => x <= last).length / w.length).toFixed(2)} (порог p80 = ${w.slice().sort((a, b) => a - b)[Math.floor(0.8 * w.length)]})`); }
const X = A.C.BY.SOL, a = A.ATM().get('SOL'), w = Array.from(a.slice(X.n - 365)), now = 0.6439; // ATM SOL 23 дн из снимка книги Deribit 2026-12-02
console.log(`SOL ATM 2026-12-02 ≈ ${(now * 100).toFixed(1)}% (снимок): перцентиль против своей IV стенда за 365 дн до ${A.day(X.ind.t[X.n - 1])}: ${(w.filter((x) => x <= now).length / w.length).toFixed(2)} (порог p80 = ${(w.slice().sort((x, y) => x - y)[Math.floor(0.8 * w.length)] * 100).toFixed(1)}%)`);
