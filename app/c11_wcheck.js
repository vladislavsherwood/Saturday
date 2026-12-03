/* Проверка цен в дни срабатывания фитилей (c11 F75p): все кандидаты срабатываний трёх лесенок (фазы 0/1/2, −25/−40/−60% от закрытия дня обновления,
   раз в окно, возраст ≥ 60 дн) по монетам стенда (чистые группы + монеты пользователя), без учёта резерва. Пишет scratchpad/c11/wcheck_events.json */
const fs = require('fs');
const N = require('./c9n_lib.js'), { L, C } = N;
const CL = require('./c10b_clean.js'); CL.apply(L.G, { mode: 'drop' });
const seen = new Set(), ev = [];
const all = [...Object.values(L.G).flat(), ...C.MINE.map((m) => C.BY[m]).filter(Boolean)];
for (const X of all) {
  if (seen.has(X.name)) continue; seen.add(X.name);
  const t = X.ind.t, c = X.c, l = X.l, n = X.n; const done = new Set();
  for (let j = 61; j < n; j++) {
    if (t[j] - t[j - 1] !== 1) continue;
    for (const f of [0, 1, 2]) {
      const back = ((t[j] - 1 + f) % 3 + 3) % 3, jd = j - 1 - back; if (jd < 0 || t[jd] !== t[j] - 1 - back) continue;
      const ref = c[jd];
      for (const k of [0.25, 0.4, 0.6]) {
        const key = `${f}|${t[jd]}|${k}`; if (done.has(key)) continue;
        if (l[j] <= ref * (1 - k)) { done.add(key); ev.push({ nm: X.name, grp: X.grp || '', day: t[j], f, k, ref, lv: ref * (1 - k), low: l[j], cprev: c[j - 1], close: c[j] }); }
      }
    }
  }
}
const out = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c11/wcheck_events.json';
fs.writeFileSync(out, JSON.stringify(ev));
console.log('монет', seen.size, 'срабатываний', ev.length, 'дней (монета×день)', new Set(ev.map((e) => e.nm + e.day)).size);
