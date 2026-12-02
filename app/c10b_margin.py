"""c10b круг 9: маржа ×1,45 для combo8 с ловушкой для фитилей и с долями ловушки ×1,25 / ×1,5 / ×1,75 / ×2 (research/c10b_journal.md, круг 9).
c7_margin.py не моделирует ловушку, поэтому: индикаторы — началом c7_margin.py (исполняется до списка правил, как c9n_margin.py: mvrv, h2fd15, au_r30, agau30, op_vvix, op_dvp,
k4_mvmin180, c8_nbuy, age), симулятор и прогоны — wk_r4.runs / wk_msim.sim6w (копия bybit_msim.sim6 + лимитные заявки ловушки из своего резерва монеты без плеча,
исполнение по настоящему минимуму, проверка маржи «в худший момент» WST 2: все заявки окна, до которых достал бы минимум со стрессом, считаются исполненными перед проверкой).
Стандарт: плечо ×1,45 (scheme6), 5 портфелей спот-маржи (P9, B, M, P2+BTC, P3+BTC) и 4 перпа на одном счёте (USELESS, XMR, ZEC, FARTCOIN), сдвиги −1/0/+1, стресс −20/−30%.
Правила — combo8 (169, файл C10B_RULES, ключ combo8: копия scratchpad/c9o/margin_rules.json, совпадает с found/combo8-draft.json).
Проверка: «без ловушки» должен повторять c7_margin.py для combo8 (спот-маржа сдвиг 0 и перпы) — печатается первой строкой.
Запуск: python3 app/c10b_margin.py [имена вариантов через ;] > scratchpad/c10b/r9m.txt"""
import os, sys, json, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
src = open(os.path.join(HERE, 'c7_margin.py')).read(); head = src[:src.index('ld = lambda f')]
NS = {'__file__': os.path.join(HERE, 'c7_margin.py'), '__name__': 'c7m'}; exec(compile(head, 'c7_margin_head', 'exec'), NS)
import combo3_margin as C3M, imp6_common as I6  # noqa: E402
import wk_r4 as WK  # noqa: E402  (__main__ не исполняется; берём runs, wick, NONE, fill)
from combo_margin import SETS  # noqa: E402
SC = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10b/"
RULES = json.load(open(os.environ.get("C10B_RULES", SC + "margin_rules.json")))["combo8"]
LV = [(0.25, 0.15), (0.40, 0.25), (0.60, 0.35)]
sc = lambda m, lv=LV: [(k, f * m) for k, f in lv]  # noqa: E731
VARS = {
    "без ловушки": WK.NONE,
    "combo8: ловушка 15/25/35": WK.wick(lv=LV),
    "доли ×1,25": WK.wick(lv=sc(1.25)),
    "W15: доли ×1,5": WK.wick(lv=sc(1.5)),
    "доли ×1,75": WK.wick(lv=sc(1.75)),
    "доли ×2": WK.wick(lv=sc(2.0)),
    "×1,5, уровни −20/−35/−50": WK.wick(lv=sc(1.5, [(0.20, 0.15), (0.35, 0.25), (0.50, 0.35)])),
}
want = sys.argv[1].split(";") if len(sys.argv) > 1 else list(VARS)
S, L = C3M.scheme6({"base": 1, "rules": RULES}, sr=1.0, t1grp="off", lp=1.45, lr=1.45)
PS = {pn: I6.LP(SETS[pn]) for pn in SETS}
PP = I6.LP([("USELESS36828-USD", "alt"), ("XMR-USD", "alt"), ("ZEC-USD", "alt"), ("FARTCOIN-USD", "alt")]); WK.fill(PP)
# проверка равенства: без ловушки = c7_margin.py (C3M.full6, сдвиг 0)
for pn, P in list(PS.items())[:1]:
    o0 = C3M.full6(P, S, L, 0.2, 0.11 / 365, (0.5, 0.5), 0.0); o1 = WK.runs(P, S, L, WK.NONE, lags=(0,))[0]
    print(f"проверка {pn}: c7_margin сдвиг 0 {o0['m0']:+.2f}% | c10b без ловушки {o1['med']:+.2f}% (запас {o1['lvl']:.3f})", flush=True)
t0 = time.time(); RES = {}
for nm in want:
    w = VARS[nm]; row = {}; bad, lv, lv30, ms = [], 99.0, 99.0, []
    for pn, P in PS.items():
        o = WK.runs(P, S, L, w); row[pn] = o
        for lag, q in o.items():
            lv = min(lv, q["lvl"]); lv30 = min(lv30, q["lvl30"])
            if q["liq"] or q["l20"] or q["l30"]: bad.append(f"{pn} сдвиг {lag}: {q['liq']}/{q['l20']}/{q['l30']}")
        ms.append(f"{pn} {o[-1]['med']:+.0f}/{o[0]['med']:+.0f}/{o[1]['med']:+.0f} (лов. {o[0]['wsp']:.1f}%)")
    print(f"[{nm}] спот-маржа ×1,45: {'0 ликв.' if not bad else 'ЛИКВ ' + '; '.join(bad)} | запас {lv:.2f} (при −30%: {lv30:.2f}) | " + " | ".join(ms), flush=True)
    o = WK.runs(PP, S, L, w, perps=True); row["perps"] = o
    print(f"[{nm}] перпы 4 монеты ×1,45: " + " | ".join(f"сдвиг {lag:+d}: медиана {q['med']:+.0f}% худший {q['worst']:+.0f}% ликв {q['liq']}/−20% {q['l20']}/−30% {q['l30']} запас {q['lvl']:.2f} (−30%: {q['lvl30']:.2f}) лов. {q['wsp']:.1f}%" for lag, q in o.items()) + f" [{time.time() - t0:.0f} с]", flush=True)
    RES[nm] = row
json.dump(RES, open(SC + "r9m.json", "w"), ensure_ascii=False, default=float)
