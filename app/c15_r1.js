/* c15 круг 1: ETF-слежение за полной combo8 С продажами (налог 25%), разложение отставания; сетка порогов (подбор/проверка). */
const L = require('./c15_lib.js'); L.tee('r1');
const { POL, shadow, etf, evalRun, line, trackCfg } = L;
const y = 0;
const ref = evalRun((s) => shadow(POL.full, s, { y, key: 'full' }));
const sh = (s) => shadow(POL.full, s, { y, key: 'full' });
const shT = (s) => shadow(POL.full, s, { y, tax: 0.25, key: 'full' });
console.log('— разложение (слежение каждый день за долями полной combo8, порог 0) —');
line('календарные дни, ter 0, налог 0', evalRun((s) => etf(trackCfg(999, sh(s), { th: 0, sell: 0, tax: 0 }), s, { y, ter: 0, tdOnly: false })), ref);
line('дни торгов США, ter 0, налог 0', evalRun((s) => etf(trackCfg(999, sh(s), { th: 0, sell: 0, tax: 0 }), s, { y, ter: 0 })), ref);
line('+ ter 0,25%', evalRun((s) => etf(trackCfg(999, sh(s), { th: 0, sell: 0, tax: 0 }), s, { y })), ref);
line('+ налог 25%', evalRun((s) => etf(trackCfg(999, sh(s), { th: 0, sell: 0 }), s, { y })), ref);
line('+ налог, цель — тень с налогом', evalRun((s) => etf(trackCfg(999, shT(s), { th: 0, sell: 0 }), s, { y })), ref);
let nv = 0;
console.log('— сетка: лимит × порог покупки (×M) × порог продажи (доля счёта) —');
for (const Bm of [10, 15]) for (const th of [0.25, 0.5, 1]) for (const sl of [0.01, 0.03, 0.06]) {
  nv++; line(`B${Bm} th${th} sell${sl}`, evalRun((s) => etf(trackCfg(Bm, sh(s), { th, sell: sl }), s, { y })), ref);
}
console.log('вариантов', nv + 5);
