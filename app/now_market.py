"""Что сейчас по combo7/combo8 у монет пользователя: решение на сегодня (по вчерашнему закрытому дню), какое правило, как часто оно срабатывало на истории монеты
и что было потом (эпизоды: дни срабатывания, разделённые паузой > 10 дней). Запуск: python3 now_market.py (после build_snap.py — данные в кэше)."""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import app_combo4 as C4  # noqa: E402
import build_app_artifact as BA  # noqa: E402

USER = ["BTC-USD", "ETH-USD", "SOL-USD", "DOGE-USD", "PEPE24478-USD", "ENA-USD", "ZEC-USD", "PENGU34466-USD", "HYPE32196-USD", "PUMP36507-USD", "XMR-USD",
        "FARTCOIN-USD", "USELESS36828-USD", "LIT39125-USD"]
kinds = {s: k for s, _, k in BA.COINS}
lst = [(s, kinds[s]) for s in USER]
R = C4.compute(lst, "combo7")
rules = C4.SPECS["combo7"]["rules"]
FN = {0: "дно по страху", 1: "дно по просадке", 2: "паника OI", 3: "паника в стейблах", 4: "только взнос", 5: "разворот", 9: "QT-продажа", 11: "QT-покупка",
      13: "страх у альтов", 14: "бета-продажа", 15: "MVRV-копить", -1: "нет сигнала"}
B = next(iter(R.values()))["B"]
idx = R["BTC-USD"]["idx"]
out = {}


def desc(r):
    return " и ".join(f"{c['ind']} {c['op']} {c['v']}" for c in r["conds"])


for s in USER:
    if s not in R: print(s, "нет данных"); continue
    x = R[s]; k = x["k"]; C = B.C[:, k]; ok = np.where(np.isfinite(C))[0]; last = ok[-1]; first = ok[0]
    RI = B.plan({"base": 1, "rules": [dict(r, grp=0) for r in rules]})[2][:, k]
    a, ri = x["plan"][last], RI[last]
    rr = rules[ri] if ri >= 0 else None
    # история того же правила (или той же семьи) на этой монете
    days = np.where(RI[first:last] == ri)[0] + first if ri >= 0 else np.array([], int)
    eps = []
    for d in days:
        if not eps or d - eps[-1][-1] > 10: eps.append([d])
        else: eps[-1].append(d)
    res = []
    for e in eps:
        d0 = e[0]; p0 = C[d0]
        f90 = C[d0:min(last + 1, d0 + 91)]; f180 = C[d0:min(last + 1, d0 + 181)]
        res.append({"d": str(idx[d0].date()), "n": len(e), "min90": float(np.nanmin(f90) / p0 - 1) if len(f90) > 30 else None,
                    "r90": float(C[d0 + 90] / p0 - 1) if d0 + 90 <= last else None, "r180": float(C[d0 + 180] / p0 - 1) if d0 + 180 <= last else None})
    out[s] = {"day": str(idx[last].date()), "price": float(C[last]), "act": float(a), "rule": ri, "fam": FN.get(int(x["fam"][last]), str(x["fam"][last])),
              "cond": desc(rr) if rr else "", "days": len(days), "eps": res, "hist_days": int(last - first + 1),
              "dd": float(C[last] / np.nanmax(C[first:last + 1]) - 1), "r30": float(C[last] / C[last - 30] - 1)}
mk = {}
for nm in ["usdt", "othd", "fng", "btcath", "btcr30", "dvol", "op_dvp"]:
    try: mk[nm] = float(B.series(nm)[ok[-1], R["BTC-USD"]["k"]])
    except Exception: pass
out["_market"] = mk
p = "/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/now_market.json"
json.dump(out, open(p, "w"), ensure_ascii=False, indent=1, default=float)
for s, v in out.items():
    if s == "_market": print("рынок:", {k: round(x, 3) for k, x in v.items()}); continue
    e = v["eps"]; m90 = [q["min90"] for q in e if q["min90"] is not None]; r90 = [q["r90"] for q in e if q["r90"] is not None]
    print(f"{s:18s} {v['day']} цена {v['price']:.6g} от макс {v['dd']:+.0%} 30д {v['r30']:+.0%} | {v['fam']} act {v['act']:.3g} | правило #{v['rule']}: {v['cond'][:90]}")
    if e: print(f"{'':18s} на истории: {v['days']} дн из {v['hist_days']}, эпизодов {len(e)}; дальше падало ещё (мин 90д): медиана {np.median(m90) if m90 else float('nan'):+.0%}, "
                f">10% ниже в {sum(q < -0.1 for q in m90)}/{len(m90)}; через 90д медиана {np.median(r90) if r90 else float('nan'):+.0%} (в плюсе {sum(q > 0 for q in r90)}/{len(r90)})")
