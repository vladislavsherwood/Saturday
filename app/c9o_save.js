/* c9o: записать кандидата found/c9o-best.json (combo8 + два упрощения: hv2 одним уровнем, К-D ×2) из scratchpad/c9o (cand.json, A_r10.json, margin.txt, r10n.txt, now.txt).
   Список правил — переоценка списка combo8 (reprice): те же копии, доли из новой таблицы, копии hvv > 130 у вершины/эйфории убраны. Запуск: node c9o_save.js */
const fs = require('fs');
const Q = require('./c9o_lib.js');
const LOG = Q.LOG, rd = (f) => (fs.existsSync(LOG + f) ? fs.readFileSync(LOG + f, 'utf8').trim().split('\n') : []);
const P = JSON.parse(fs.readFileSync(LOG + 'cand.json', 'utf8')).A;
const R = JSON.parse(fs.readFileSync(LOG + 'A_r10.json', 'utf8'));
const LA = Q.reprice(P), mx = Q.eqList(P, LA);
if (mx !== 0) throw new Error('список ≠ мини + политика: ' + mx);
const D = JSON.parse(fs.readFileSync(__dirname + '/found/combo8-draft.json', 'utf8'));
const key = (r) => JSON.stringify(r.conds); const g = new Map(D.rules.filter((r) => r.grp).map((r) => [key(r), r.grp]));
const rules = LA.rules.map((r) => (g.has(key(r)) ? { act: r.act, conds: r.conds, grp: g.get(key(r)) } : { act: r.act, conds: r.conds }));
// таблица «было → стало» по каждому параметру
const fmt = (v) => (Array.isArray(v) ? JSON.stringify(v) : String(v));
const table = Q.PARAMS.map((p) => ({ param: Q.pname(p.path), path: p.path, was: fmt(Q.getp(Q.P0, p.path)), now: fmt(Q.getp(P, p.path)), changed: fmt(Q.getp(Q.P0, p.path)) !== fmt(Q.getp(P, p.path)) }));
table.push({ param: 'hv2: число уровней', path: 'hv (структура)', was: '2 (hvv > 110 → ×1,5; hvv > 130 → ×2)', now: '1 (hvv > 110 → ×2)', changed: true });
table.push({ param: 'К-D и К-D на эйфорию: число множителей', path: 'kd.m, kde.m', was: '2 (×1,5 вершина/памп; ×2 эйфория)', now: '1 (×2 для всех трёх семей)', changed: true });
table.push({ param: 'правил в списке', path: 'rules', was: String(D.rules.length), now: String(rules.length), changed: true });
const human = D.rules_human.map((h) => {
  if (h.startsWith('ВОЛАТИЛЬНЫЕ МОНЕТЫ')) return 'ВОЛАТИЛЬНЫЕ МОНЕТЫ (combo6, hv2; c9o 01.12.2026 — одним уровнем): у монеты, которая не крупная (isbig) и у которой волатильность за 180 дней (hvv; пока нет — за 90 дней) выше 110%, продажи широкой тихой вершины, пампа в медвежьем рынке и эйфории в стейблах ×2 (не больше 100%) — было ×1,5 при 110–130% и ×2 выше 130%; порог пампа — +275% (hvv > 110) / +250% (hvv > 130) вместо +300% (без изменений). Копии правил стоят прямо перед исходными; копий «hvv > 130» у вершины и эйфории больше нет (их заменяет копия «hvv > 110» с той же долей).';
  if (h.startsWith('ОПЦИОНЫ')) return 'ОПЦИОНЫ (combo7, op; c9o 01.12.2026 — К-D ×2): К-V — перед правилами фандинга копия: VVIX > 120 → не продавать, копить взнос. К-D — перед продажами широкой тихой вершины и пампа копия: перцентиль DVOL (BTC; для монет — DVOL BTC) за год < 0,3 → продажа ×2 (было ×1,5; теперь тот же множитель, что у К-D на эйфорию). Индикаторы — op_lib.js / op_data.py (VVIX — Yahoo ^VVIX, DVOL — Deribit get_volatility_index_data).';
  return h;
});
human.push('C9O — ПОДБОР БЕЗ НОВЫХ ПРИЗНАКОВ (01.12.2026, research/c9o_journal.md): 10 кругов подбора порогов, долей, множителей, порядка правил, отложенной паники и фитилей по первой половине истории отбора; ни один подобранный сдвиг не перенёсся на экзамен / 50 случайных / 100 новых. Приняты только два упрощения (меньше чисел, 169 → 157 правил): hv2 одним уровнем (hvv > 110 → ×2) и К-D ×2 на вершине, пампе и эйфории. Прибавка мала (+0,003 / 100 новых +0,007, 29/12) и статистически не доказана (ниже p95 «нуля»), смысл — проще при том же результате.');
const out = { ...D };
out.name = 'c9o-best: combo8 (черновик, 169) с двумя упрощениями — hv2 одним уровнем (hvv > 110 → ×2) и К-D ×2 на вершине, пампе и эйфории (157 правил)';
out.status = 'кандидат c9o (research/c9o_journal.md) — в приложение не добавлен; основа — found/combo8-draft.json';
out.base = 'found/combo8-draft.json (169 правил) + отложенная паника Boost(2, { k: 0, A: 0 }) + фитили −25/−40/−60% → 15/25/35% раз в 3 дня (без изменений)';
out.rules = rules; out.rules_count = rules.length; out.rules_human = human;
out.c9o = {
  what: 'Подбор параметров combo8 без новых признаков (пороги, доли, множители семей, порядок правил, отложенная паника, фитили, удаление/слияние правил). Подбор — только отбор (17 монет), первая половина истории; проверка — экзамен, 50 случайных, 100 новых, вторая половина истории, 81.',
  accepted: ['hv2 одним уровнем: у некрупной монеты с hvv > 110 продажи вершины, пампа и эйфории ×2 (было ×1,5 при 110–130 и ×2 выше 130)', 'К-D ×2: перцентиль DVOL BTC за год < 0,3 → продажи широкой вершины и пампа ×2 (было ×1,5), как у эйфории'],
  why_only_simplifications: 'Круг 5: по 173 одиночным сдвигам подбор почти не предсказывает проверку (Спирмен 0,15–0,28; при плюсе на подборе знак на проверке совпадает 17 : 14). Подобранные наборы (круги 3, 6, 9: J подбора +0,19…+0,43) поднимают медианы (альты экзамена/50 сл до +1,06), но проваливают строгую и 100 новых (−0,04…−0,17): тратят резерв быстрее, продают на страхе больше и ловят фитили крупнее — медиана растёт, хвосты (умирающие монеты) хуже.',
  table, results: R.hold, medians: R.med, episodes: R.eps, efficiency: R.eff, user_coins: R.mine, now: rd('now.txt'),
  null_same_scale: rd('r10n.txt'), margin_145: rd('margin.txt').filter((l) => / \| /.test(l)),
  list_equality: `список ${rules.length} правил = мини 23 + таблица множителей c9o: наибольшее расхождение итога монеты ${mx} (отбор, экзамен, 50 случ., 100 новых, монеты пользователя; сдвиги 0/1)`,
  rejected: ['спуск по 88 параметрам с регуляризацией (λ 0,005 / 0,01 / 0,02), с двумя окнами подбора, «без пострадавших» — строгая ✗ и 100 новых < 0', 'все 64 перестановки соседних правил — ни одна не улучшила оба окна подбора', 'удаление любого из 23 правил (кроме нейтрального «паника + страх» — оно нужно марже)', 'слияние двух правил страха, трёх пампов, вариантов паники в стейблах', 'фитили мельче/крупнее, отложенная паника (t, rv, su, m, k, окно пика) — одиночные шаги внутри «нуля» или строгая ✗'],
};
out.files = ['c9o_lib.js', 'c9o_r0.js … c9o_r10.js', 'c9o_r10n.js', 'c9o_now.js', 'c9o_save.js', 'c7_margin.py (C7_RULES)', 'research/c9o_journal.md'];
delete out.pending;
fs.writeFileSync(__dirname + '/found/c9o-best.json', JSON.stringify(out, null, 1));
console.log('found/c9o-best.json:', rules.length, 'правил; расхождение', mx);
