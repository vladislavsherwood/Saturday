/* c18, круг 9: проверка точки, записанной до проверки: C = «BTC ниже максимума > 50% и резерв стратегии < 5% стоимости → начать вносить D равными частями 12 мес через стратегию» (uni365);
   соседи −40% / −60%; справочно C2 = «резерв < 5%» uni365 и разовый взнос res при C. Плюс программы по эпизоду: первый день → 12 мес; каждый день условия разово.
   node app/c18_r9.js; лог scratchpad/c18/r9.txt */
const L = require('./c18_lib.js'); L.tee('r9'); const K = require('./c18_chk.js');
const { T, pct, day, btcDD, reserve, SETS } = L;
const Cx = (x) => (t, set) => btcDD(t) > x && reserve(SETS[set], t).share < 0.05;
let nv = 0;
K.chk('C: BTC −50% и резерв < 5% → 12 мес равными частями', Cx(50), 'uni365'); nv++;
K.chk('C−: BTC −40% и резерв < 5% → 12 мес', Cx(40), 'uni365', { lag1: false }); nv++;
K.chk('C+: BTC −60% и резерв < 5% → 12 мес', Cx(60), 'uni365', { lag1: false }); nv++;
K.chk('C2: резерв < 5% → 12 мес (справочно)', (t, set) => reserve(SETS[set], t).share < 0.05, 'uni365', { lag1: false }); nv++;
// программы по эпизодам (портфель): первый день эпизода C (пауза > 60 дн) → 12 мес равными частями; значение к 2 г после первого дня; и «разово в первый день»
for (const set of ['user', 'ex', 'rnd', 'n100']) { const U = L.allEv(set, 'uni365'), R = L.allEv(set, 'res'); const ts = [...U.values()].filter((e) => Cx(50)(e.t, set)).map((e) => e.t); const eps = L.episodes(ts, 60);
  const rows = eps.map((ep) => { const t = ep[0], u = U.get(t), r = R.get(t); return { t, iu: isFinite(u.hv[1]) ? L.irrOf(u.hv[1], 730, 365) : NaN, ir: isFinite(r.hv[1]) ? L.irrOf(r.hv[1], 730) : NaN, b: u.btc[1] }; });
  console.log(`эпизоды C (${set}): ${rows.map((x) => `${day(x.t)}: 12 мес ${pct(x.iu)} / разово ${pct(x.ir)} / BTC ${isFinite(x.b) ? pct(Math.pow(x.b, 0.5) - 1) : '—'}`).join('; ')}`); }
console.log(`вариантов: ${nv}`);
