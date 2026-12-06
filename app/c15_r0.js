/* c15 круг 0: эталон (полная combo8), разложение отставания, базы. */
const L = require('./c15_lib.js'); L.tee('r0');
const { POL, nosell, nowick, shadow, etf, evalRun, line, dcaCfg, btcCfg, trackCfg, STARTS } = L;
const t0 = Date.now();
for (const y of [0, 0.04]) {
  console.log(`\n=== доход на кэш ${y * 100}% ===`);
  const ref = evalRun((s) => shadow(POL.full, s, { y, key: 'full' }));
  console.log('тень: прогон', ((Date.now() - t0) / 1000).toFixed(1), 'с');
  line('combo8 полная (F75p)', ref, ref);
  line('combo8 без доп. лесенок (POLU)', evalRun((s) => shadow(POL.base, s, { y, key: 'base' })), ref);
  line('combo8 без ловушек', evalRun((s) => shadow(nowick(POL.full), s, { y, key: 'nw' })), ref);
  line('combo8 налог 25% на продажи', evalRun((s) => shadow(POL.full, s, { y, tax: 0.25, key: 'full' })), ref);
  const ns = nosell(POL.full);
  line('combo8 без продаж', evalRun((s) => shadow(ns, s, { y, key: 'ns' })), ref);
  line('combo8 без продаж и ловушек', evalRun((s) => shadow(nowick(ns), s, { y, key: 'nsnw' })), ref);
  // слежение без лимита (каждый торговый день, все разрывы), без комиссии фонда
  for (const [nm, pol, key] of [['полная', POL.full, 'full'], ['без продаж', ns, 'ns']]) {
    line(`ETF-слежение за «${nm}» без лимита, ter 0`, evalRun((s) => etf(trackCfg(99, shadow(pol, s, { y, key }), { th: 0 }), s, { y, ter: 0 })), ref);
    line(`ETF-слежение за «${nm}» без лимита`, evalRun((s) => etf(trackCfg(99, shadow(pol, s, { y, key }), { th: 0 }), s, { y })), ref);
    for (const Bm of [15, 10]) line(`ETF-слежение «${nm}» лимит ${Bm}, порог 0,5M`, evalRun((s) => etf(trackCfg(Bm, shadow(pol, s, { y, key }), { th: 0.5 }), s, { y })), ref);
  }
  line('DCA-10 (3 даты × 3 ETF)', evalRun((s) => etf(dcaCfg(10, [0, 7, 14]), s, { y })), ref);
  line('DCA-15 (5 дат × 3 ETF)', evalRun((s) => etf(dcaCfg(15, [0, 4, 8, 12, 16]), s, { y })), ref);
  line('сразу при взносе (1 дата)', evalRun((s) => etf(dcaCfg(10, [0]), s, { y })), ref);
  line('всё в BTC (3 даты)', evalRun((s) => etf(btcCfg(10, [0, 7, 14]), s, { y })), ref);
}
console.log('время', ((Date.now() - t0) / 1000).toFixed(1), 'с');
